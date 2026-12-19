-- Executar após as migrações v5.4. Preserva candidaturas e favoritos.
BEGIN;
-- Retira apenas checks de status antigos (o tipo utilizado na base é varchar).
DO $$
DECLARE r record;
BEGIN
 FOR r IN SELECT conname FROM pg_constraint WHERE conrelid='public.candidatura'::regclass AND contype='c' AND pg_get_constraintdef(oid) ILIKE '%status_candidatura%' LOOP
  EXECUTE format('ALTER TABLE public.candidatura DROP CONSTRAINT %I',r.conname);
 END LOOP;
END $$;
UPDATE public.candidatura SET status_candidatura='Em processo' WHERE status_candidatura IN ('Recebida','Em triagem','Em analise','Em análise','Entrevista');
UPDATE public.candidatura SET status_candidatura='Desistência' WHERE status_candidatura='Cancelada';
ALTER TABLE public.candidatura ALTER COLUMN status_candidatura SET DEFAULT 'Em processo';
ALTER TABLE public.candidatura ADD CONSTRAINT candidatura_status_ck CHECK(status_candidatura IN ('Em processo','Aprovada','Reprovada','Contratada','Desistência'));
CREATE TABLE IF NOT EXISTS public.vaga_favorita(
 id_favorito integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 data_salvamento timestamptz NOT NULL DEFAULT now(),
 id_candidato integer NOT NULL REFERENCES public.candidato(id_candidato) ON DELETE CASCADE,
 id_vaga integer NOT NULL REFERENCES public.vaga(id_vaga) ON DELETE CASCADE,
 UNIQUE(id_candidato,id_vaga)
);
ALTER TABLE public.vaga_favorita ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.vaga_favorita TO service_role;
DO $$ DECLARE seq text; BEGIN
 seq:=pg_get_serial_sequence('public.vaga_favorita','id_favorito');
 IF seq IS NOT NULL THEN EXECUTE format('GRANT USAGE,SELECT ON SEQUENCE %s TO service_role',seq); END IF;
END $$;
CREATE OR REPLACE FUNCTION public.desistir_candidatura_v55(p_candidato integer,p_id integer) RETURNS boolean LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
BEGIN
 UPDATE public.candidatura SET status_candidatura='Desistência' WHERE id_candidatura=p_id AND id_candidato=p_candidato AND status_candidatura IN ('Em processo','Aprovada');
 IF NOT FOUND THEN RAISE EXCEPTION 'Candidatura não localizada ou já encerrada'; END IF;
 UPDATE public.entrevista SET status='Cancelada' WHERE id_candidatura=p_id AND status='Agendada';
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.desistir_candidatura_v55(integer,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.desistir_candidatura_v55(integer,integer) TO service_role;

CREATE OR REPLACE FUNCTION public.alterar_candidatura_v4(p_empresa integer,p_recrutador integer,p_id integer,p_dados jsonb) RETURNS boolean LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE vaga_id integer; etapa_id integer;
BEGIN
 SELECT c.id_vaga INTO vaga_id FROM public.candidatura c JOIN public.vaga v ON v.id_vaga=c.id_vaga JOIN public.recrutador r ON r.id_recrutador=v.id_recrutador WHERE c.id_candidatura=p_id AND c.status_candidatura<>'Desistência' AND r.id_empresa=p_empresa AND (p_recrutador IS NULL OR r.id_recrutador=p_recrutador) FOR UPDATE OF c;
 IF NOT FOUND THEN RAISE EXCEPTION 'Candidatura não localizada'; END IF;
 etapa_id := (p_dados->>'id_etapa')::integer;
 IF etapa_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.etapa_processo WHERE id_etapa=etapa_id AND id_vaga=vaga_id) THEN RAISE EXCEPTION 'Etapa não pertence à vaga'; END IF;
 UPDATE public.candidatura SET status_candidatura=p_dados->>'status_candidatura',id_etapa=etapa_id WHERE id_candidatura=p_id;
 RETURN true;
END; $$;

CREATE OR REPLACE FUNCTION public.avaliar_candidatura_v4(p_recrutador integer,p_id integer,p_dados jsonb) RETURNS boolean LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.candidatura c JOIN public.vaga v ON v.id_vaga=c.id_vaga WHERE c.id_candidatura=p_id AND c.status_candidatura<>'Desistência' AND v.id_recrutador=p_recrutador) THEN RAISE EXCEPTION 'Candidatura não localizada'; END IF;
 INSERT INTO public.avaliacao_candidatura(id_candidatura,id_recrutador,nota,comentario) VALUES(p_id,p_recrutador,(p_dados->>'nota')::numeric,p_dados->>'comentario');
 RETURN true;
END; $$;

CREATE OR REPLACE FUNCTION public.salvar_entrevista_v4(p_empresa integer,p_recrutador integer,p_id integer,p_dados jsonb) RETURNS boolean LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE entrevista_id integer;
BEGIN
 PERFORM 1 FROM public.candidatura c JOIN public.vaga v ON v.id_vaga=c.id_vaga JOIN public.recrutador r ON r.id_recrutador=v.id_recrutador WHERE c.id_candidatura=p_id AND c.status_candidatura<>'Desistência' AND r.id_empresa=p_empresa AND (p_recrutador IS NULL OR r.id_recrutador=p_recrutador) FOR UPDATE OF c;
 IF NOT FOUND THEN RAISE EXCEPTION 'Candidatura não localizada'; END IF;
 IF NOT COALESCE((p_dados->>'cancelar')::boolean,false) AND (p_dados->>'inicio')::timestamptz<=now() THEN RAISE EXCEPTION 'A entrevista deve ser futura'; END IF;
 entrevista_id := (p_dados->>'id_entrevista')::integer;
 IF COALESCE((p_dados->>'cancelar')::boolean,false) THEN
  UPDATE public.entrevista SET status='Cancelada' WHERE id_entrevista=entrevista_id AND id_candidatura=p_id;
 ELSIF entrevista_id IS NULL THEN
  INSERT INTO public.entrevista(id_candidatura,inicio,duracao,tipo,local,observacoes) VALUES(p_id,(p_dados->>'inicio')::timestamptz,(p_dados->>'duracao')::integer,p_dados->>'tipo',p_dados->>'local',p_dados->>'observacoes');
 ELSE
  UPDATE public.entrevista SET inicio=(p_dados->>'inicio')::timestamptz,duracao=(p_dados->>'duracao')::integer,tipo=p_dados->>'tipo',local=p_dados->>'local',observacoes=p_dados->>'observacoes',status='Agendada' WHERE id_entrevista=entrevista_id AND id_candidatura=p_id;
 END IF;
 IF NOT FOUND THEN RAISE EXCEPTION 'Entrevista não localizada'; END IF;
 RETURN true;
END; $$;

CREATE OR REPLACE FUNCTION public.enviar_candidatura_v5(p_candidato integer,p_dados jsonb) RETURNS integer LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE v integer := (p_dados->>'id_vaga')::integer; cv integer := (p_dados->>'id_curriculo')::integer; novo integer; primeira integer;
BEGIN
 PERFORM 1 FROM public.vaga WHERE id_vaga=v AND status_vaga IN ('Ativa','Aberta') AND (now() AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN data_abertura AND data_encerramento FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Vaga indisponível para candidatura'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.curriculo WHERE id_curriculo=cv AND id_candidato=p_candidato) THEN RAISE EXCEPTION 'Currículo inválido'; END IF;
 IF EXISTS(SELECT 1 FROM public.candidatura WHERE id_candidato=p_candidato AND id_vaga=v) THEN RAISE EXCEPTION 'Você já se candidatou a esta vaga'; END IF;
 SELECT id_etapa INTO primeira FROM public.etapa_processo WHERE id_vaga=v ORDER BY ordem_etapa LIMIT 1;
 INSERT INTO public.candidatura(id_candidato,id_vaga,id_curriculo,status_candidatura,disponibilidade,pretensao_salarial,id_etapa) VALUES(p_candidato,v,cv,'Em processo',p_dados->>'disponibilidade',(p_dados->>'pretensao_salarial')::numeric,primeira) RETURNING id_candidatura INTO novo;
 RETURN novo;
END; $$;

COMMIT;
