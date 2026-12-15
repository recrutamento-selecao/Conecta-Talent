-- Executar após migracao-v4.sql. Não remove registros.
BEGIN;
ALTER TABLE public.recrutador ADD COLUMN IF NOT EXISTS permissoes jsonb NOT NULL DEFAULT '{"gerenciar_vagas":true,"gerenciar_candidatos":true,"processos_seletivos":true,"agenda":true,"relatorios":false,"banco_talentos":false}'::jsonb;
CREATE TABLE IF NOT EXISTS public.candidato_favorito (
 id_recrutador integer NOT NULL REFERENCES public.recrutador(id_recrutador) ON DELETE CASCADE,
 id_candidato integer NOT NULL REFERENCES public.candidato(id_candidato) ON DELETE CASCADE,
 data_salvamento timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(id_recrutador,id_candidato)
);
ALTER TABLE public.candidato_favorito ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.candidato_favorito FROM anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.candidato_favorito TO service_role;
ALTER TABLE public.candidatura ADD COLUMN IF NOT EXISTS data_contratacao timestamptz;
CREATE OR REPLACE FUNCTION public.registrar_data_contratacao_v5() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
BEGIN
 IF NEW.status_candidatura='Contratada' AND (TG_OP='INSERT' OR OLD.status_candidatura IS DISTINCT FROM NEW.status_candidatura) THEN NEW.data_contratacao=now();
 ELSIF NEW.status_candidatura<>'Contratada' THEN NEW.data_contratacao=NULL; END IF;
 RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS registrar_data_contratacao_v5 ON public.candidatura;
CREATE TRIGGER registrar_data_contratacao_v5 BEFORE INSERT OR UPDATE OF status_candidatura ON public.candidatura FOR EACH ROW EXECUTE FUNCTION public.registrar_data_contratacao_v5();
-- Permissões são gerenciadas exclusivamente pelo backend; bloqueia escrita direta por clientes.
REVOKE INSERT,UPDATE,DELETE ON public.recrutador,public.usuario FROM anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.recrutador,public.usuario TO service_role;
-- A candidatura é vinculada ao candidato autenticado, currículo próprio e vaga aberta.
CREATE OR REPLACE FUNCTION public.enviar_candidatura_v5(p_candidato integer,p_dados jsonb) RETURNS integer LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE v integer := (p_dados->>'id_vaga')::integer; cv integer := (p_dados->>'id_curriculo')::integer; novo integer; primeira integer;
BEGIN
 PERFORM 1 FROM public.vaga WHERE id_vaga=v AND status_vaga IN ('Ativa','Aberta') AND (now() AT TIME ZONE 'America/Sao_Paulo')::date BETWEEN data_abertura AND data_encerramento FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Vaga indisponível para candidatura'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.curriculo WHERE id_curriculo=cv AND id_candidato=p_candidato) THEN RAISE EXCEPTION 'Currículo inválido'; END IF;
 IF EXISTS(SELECT 1 FROM public.candidatura WHERE id_candidato=p_candidato AND id_vaga=v) THEN RAISE EXCEPTION 'Você já se candidatou a esta vaga'; END IF;
 SELECT id_etapa INTO primeira FROM public.etapa_processo WHERE id_vaga=v ORDER BY ordem_etapa LIMIT 1;
 INSERT INTO public.candidatura(id_candidato,id_vaga,id_curriculo,status_candidatura,disponibilidade,pretensao_salarial,id_etapa) VALUES(p_candidato,v,cv,'Recebida',p_dados->>'disponibilidade',(p_dados->>'pretensao_salarial')::numeric,primeira) RETURNING id_candidatura INTO novo;
 RETURN novo;
END; $$;
REVOKE ALL ON FUNCTION public.enviar_candidatura_v5(integer,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.enviar_candidatura_v5(integer,jsonb) TO service_role;
-- Toda escrita destes módulos passa pela API Express. Não mexe nas RPCs de perfil do candidato.
REVOKE ALL ON public.vaga,public.etapa_processo,public.candidatura,public.avaliacao_candidatura,public.entrevista FROM anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.vaga,public.etapa_processo,public.candidatura,public.avaliacao_candidatura,public.entrevista TO service_role;
-- Metadados do currículo e bucket privado. Arquivos não são públicos.
ALTER TABLE public.curriculo ADD COLUMN IF NOT EXISTS tipo varchar(100), ADD COLUMN IF NOT EXISTS nome_arquivo varchar(255), ADD COLUMN IF NOT EXISTS tamanho_bytes integer, ADD COLUMN IF NOT EXISTS padrao boolean NOT NULL DEFAULT false;
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types) VALUES('curriculos-privados','curriculos-privados',false,5242880,ARRAY['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document']) ON CONFLICT(id) DO UPDATE SET public=false,file_size_limit=5242880,allowed_mime_types=EXCLUDED.allowed_mime_types;
CREATE OR REPLACE FUNCTION public.salvar_curriculo_v5(p_candidato integer,p_dados jsonb) RETURNS integer LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE novo integer; marcar boolean; total integer;
BEGIN
 PERFORM 1 FROM public.candidato WHERE id_candidato=p_candidato FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Candidato não localizado'; END IF;
 SELECT count(*) INTO total FROM public.curriculo WHERE id_candidato=p_candidato;
 IF total>=3 THEN RAISE EXCEPTION 'Limite de três currículos atingido'; END IF;
 marcar := total=0 OR coalesce((p_dados->>'padrao')::boolean,false);
 IF marcar THEN UPDATE public.curriculo SET padrao=false WHERE id_candidato=p_candidato; END IF;
 INSERT INTO public.curriculo(id_candidato,nome_curriculo,caminho_arquivo,tipo,nome_arquivo,tamanho_bytes,padrao) VALUES(p_candidato,p_dados->>'titulo',p_dados->>'caminho_arquivo',p_dados->>'tipo',p_dados->>'nome_arquivo',(p_dados->>'tamanho_bytes')::integer,marcar) RETURNING id_curriculo INTO novo;
 RETURN novo;
END; $$;
CREATE OR REPLACE FUNCTION public.padrao_curriculo_v5(p_id integer,p_candidato integer) RETURNS boolean LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
BEGIN
 PERFORM 1 FROM public.candidato WHERE id_candidato=p_candidato FOR UPDATE;
 IF NOT EXISTS(SELECT 1 FROM public.curriculo WHERE id_curriculo=p_id AND id_candidato=p_candidato) THEN RAISE EXCEPTION 'Currículo não localizado'; END IF;
 UPDATE public.curriculo SET padrao=(id_curriculo=p_id) WHERE id_candidato=p_candidato;
 RETURN true;
END; $$;
CREATE OR REPLACE FUNCTION public.excluir_curriculo_v5(p_id integer,p_candidato integer) RETURNS text LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE caminho text; era_padrao boolean;
BEGIN
 PERFORM 1 FROM public.candidato WHERE id_candidato=p_candidato FOR UPDATE;
 IF EXISTS(SELECT 1 FROM public.candidatura WHERE id_curriculo=p_id AND id_candidato=p_candidato) THEN RAISE EXCEPTION 'Currículo utilizado em candidatura; preserve o histórico'; END IF;
 DELETE FROM public.curriculo WHERE id_curriculo=p_id AND id_candidato=p_candidato RETURNING caminho_arquivo,padrao INTO caminho,era_padrao;
 IF NOT FOUND THEN RAISE EXCEPTION 'Currículo não localizado'; END IF;
 IF era_padrao THEN UPDATE public.curriculo SET padrao=true WHERE id_curriculo=(SELECT id_curriculo FROM public.curriculo WHERE id_candidato=p_candidato ORDER BY id_curriculo LIMIT 1); END IF;
 RETURN caminho;
END; $$;
REVOKE ALL ON FUNCTION public.salvar_curriculo_v5(integer,jsonb),public.padrao_curriculo_v5(integer,integer),public.excluir_curriculo_v5(integer,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.salvar_curriculo_v5(integer,jsonb),public.padrao_curriculo_v5(integer,integer),public.excluir_curriculo_v5(integer,integer) TO service_role;
REVOKE INSERT,UPDATE,DELETE ON public.curriculo FROM anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.curriculo TO service_role;
COMMIT;
