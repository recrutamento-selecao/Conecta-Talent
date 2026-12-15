-- Conecta-Talent V5: migração cumulativa revisada para o schema informado.
-- Execute o arquivo inteiro no SQL Editor do Supabase após backup.
-- Preserva tabelas e registros. Sincroniza os dois campos de tipo de unidade,
-- modifica privilégios de acesso (API Express com service_role) e configura bucket privado.
-- Se houver CNPJs duplicados após normalização, o índice único ficará pendente.
-- Uma única transação: se ocorrer erro antes do COMMIT, nenhuma alteração desta execução é confirmada.
BEGIN;
CREATE TABLE IF NOT EXISTS public.telefone (
 id_telefone integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 ddi varchar(3) NOT NULL CHECK (ddi ~ '^[1-9][0-9]{0,2}$'),
 ddd varchar(2) NOT NULL CHECK (ddd ~ '^[1-9][0-9]$'),
 numero varchar(9) NOT NULL CHECK (numero ~ '^[1-9][0-9]{7,8}$')
);
CREATE TABLE IF NOT EXISTS public.usuario_telefone (
 id_usuario uuid NOT NULL REFERENCES public.usuario(id_usuario) ON DELETE CASCADE,
 id_telefone integer NOT NULL REFERENCES public.telefone(id_telefone) ON DELETE CASCADE,
 tipo_telefone varchar(20) NOT NULL,
 PRIMARY KEY(id_usuario,id_telefone)
);
ALTER TABLE public.telefone ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usuario_telefone ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.telefone,public.usuario_telefone FROM anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.telefone,public.usuario_telefone TO service_role;
DO $seq$
DECLARE seq text := pg_get_serial_sequence('public.telefone', 'id_telefone');
BEGIN
 IF seq IS NOT NULL THEN EXECUTE format('GRANT USAGE, SELECT ON SEQUENCE %s TO service_role', seq); END IF;
END;
$seq$;
ALTER TABLE public.vaga ADD COLUMN IF NOT EXISTS area varchar(100), ADD COLUMN IF NOT EXISTS localizacao varchar(150), ADD COLUMN IF NOT EXISTS responsabilidades text, ADD COLUMN IF NOT EXISTS diferenciais text;
ALTER TABLE public.etapa_processo ADD COLUMN IF NOT EXISTS perguntas jsonb NOT NULL DEFAULT '[]'::jsonb;
-- Considera tipo_estabelecimento a fonte oficial se preenchida.
UPDATE public.unidade SET tipo_unidade=tipo_estabelecimento WHERE tipo_estabelecimento IN ('Matriz','Filial') AND tipo_unidade IS DISTINCT FROM tipo_estabelecimento;
UPDATE public.unidade SET tipo_estabelecimento=tipo_unidade WHERE tipo_estabelecimento IS NULL AND tipo_unidade IN ('Matriz','Filial');
-- Não elimina nem altera CNPJs existentes. Caso haja colisões, a criação
-- do índice fica pendente; consulte o diagnóstico ao final.
DO $cnpj$
BEGIN
 IF EXISTS (SELECT 1 FROM public.unidade GROUP BY upper(regexp_replace(cnpj,'[./-]','','g')) HAVING count(*) > 1) THEN
  RAISE WARNING 'CNPJs normalizados duplicados: índice único pendente de saneamento manual.';
 ELSE
  CREATE UNIQUE INDEX IF NOT EXISTS unidade_cnpj_normalizado_v4 ON public.unidade ((upper(regexp_replace(cnpj,'[./-]','','g'))));
 END IF;
END;
$cnpj$;
CREATE OR REPLACE FUNCTION public.substituir_telefones_v4(p_usuario uuid,p_telefones jsonb) RETURNS void LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE antigos integer[]; tel jsonb; novo integer;
BEGIN
 PERFORM 1 FROM public.usuario WHERE id_usuario=p_usuario FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Usuário inexistente'; END IF;
 IF jsonb_typeof(p_telefones) <> 'array' OR jsonb_array_length(p_telefones)>20 THEN RAISE EXCEPTION 'Telefones inválidos'; END IF;
 SELECT array_agg(id_telefone) INTO antigos FROM public.usuario_telefone WHERE id_usuario=p_usuario;
 DELETE FROM public.usuario_telefone WHERE id_usuario=p_usuario;
 FOR tel IN SELECT value FROM jsonb_array_elements(p_telefones) LOOP
  INSERT INTO public.telefone(ddi,ddd,numero) VALUES(tel->>'ddi',tel->>'ddd',tel->>'numero') RETURNING id_telefone INTO novo;
  INSERT INTO public.usuario_telefone(id_usuario,id_telefone,tipo_telefone) VALUES(p_usuario,novo,tel->>'tipo_telefone');
 END LOOP;
 DELETE FROM public.telefone t WHERE t.id_telefone=ANY(antigos) AND NOT EXISTS(SELECT 1 FROM public.usuario_telefone u WHERE u.id_telefone=t.id_telefone);
END; $$;
REVOKE ALL ON FUNCTION public.substituir_telefones_v4(uuid,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.substituir_telefones_v4(uuid,jsonb) TO service_role;
-- Vaga e etapas gravadas na mesma transação. O servidor autentica e valida o perfil.
CREATE OR REPLACE FUNCTION public.salvar_vaga_v4(p_id integer,p_empresa integer,p_recrutador integer,p_vaga jsonb,p_etapas jsonb) RETURNS jsonb LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE v public.vaga%ROWTYPE; e jsonb; pos integer:=0; r integer; unidade_id integer;
BEGIN
 unidade_id := (p_vaga->>'id_unidade')::integer;
 IF NOT EXISTS(SELECT 1 FROM public.unidade WHERE id_unidade=unidade_id AND id_empresa=p_empresa) THEN RAISE EXCEPTION 'Unidade não pertence à empresa'; END IF;
 IF p_id IS NULL THEN
  IF p_recrutador IS NULL OR NOT EXISTS(SELECT 1 FROM public.recrutador WHERE id_recrutador=p_recrutador AND id_empresa=p_empresa) THEN RAISE EXCEPTION 'Recrutador inválido'; END IF;
  INSERT INTO public.vaga(titulo_vaga,descricao,tipo_contrato,modalidade,carga_horaria,requisito,data_abertura,data_encerramento,quantidade_vagas,remuneracao,status_vaga,id_unidade,id_recrutador,area,localizacao,responsabilidades,diferenciais)
  VALUES(p_vaga->>'titulo_vaga',p_vaga->>'descricao',p_vaga->>'tipo_contrato',p_vaga->>'modalidade',(p_vaga->>'carga_horaria')::integer,p_vaga->>'requisito',(p_vaga->>'data_abertura')::date,(p_vaga->>'data_encerramento')::date,(p_vaga->>'quantidade_vagas')::integer,(p_vaga->>'remuneracao')::numeric,p_vaga->>'status_vaga',unidade_id,p_recrutador,p_vaga->>'area',p_vaga->>'localizacao',p_vaga->>'responsabilidades',p_vaga->>'diferenciais') RETURNING * INTO v;
 ELSE
  SELECT a.* INTO v FROM public.vaga a JOIN public.recrutador b ON b.id_recrutador=a.id_recrutador WHERE a.id_vaga=p_id AND b.id_empresa=p_empresa AND (p_recrutador IS NULL OR a.id_recrutador=p_recrutador) FOR UPDATE OF a;
  IF NOT FOUND THEN RAISE EXCEPTION 'Vaga não encontrada'; END IF;
  UPDATE public.vaga SET titulo_vaga=p_vaga->>'titulo_vaga',descricao=p_vaga->>'descricao',tipo_contrato=p_vaga->>'tipo_contrato',modalidade=p_vaga->>'modalidade',carga_horaria=(p_vaga->>'carga_horaria')::integer,requisito=p_vaga->>'requisito',data_abertura=(p_vaga->>'data_abertura')::date,data_encerramento=(p_vaga->>'data_encerramento')::date,quantidade_vagas=(p_vaga->>'quantidade_vagas')::integer,remuneracao=(p_vaga->>'remuneracao')::numeric,status_vaga=p_vaga->>'status_vaga',id_unidade=unidade_id,area=p_vaga->>'area',localizacao=p_vaga->>'localizacao',responsabilidades=p_vaga->>'responsabilidades',diferenciais=p_vaga->>'diferenciais',data_atualizacao=now() WHERE id_vaga=p_id RETURNING * INTO v;
 END IF;
 IF p_etapas IS NOT NULL THEN
  IF EXISTS(SELECT 1 FROM public.candidatura WHERE id_vaga=v.id_vaga) THEN RAISE EXCEPTION 'Não altere etapas de uma vaga com candidaturas'; END IF;
  DELETE FROM public.etapa_processo WHERE id_vaga=v.id_vaga;
  FOR e IN SELECT value FROM jsonb_array_elements(p_etapas) LOOP
   pos:=pos+1;
   INSERT INTO public.etapa_processo(id_vaga,nome_etapa,ordem_etapa,perguntas) VALUES(v.id_vaga,e->>'nome',pos,COALESCE(e->'perguntas','[]'::jsonb));
  END LOOP;
 END IF;
 RETURN to_jsonb(v);
END; $$;
REVOKE ALL ON FUNCTION public.salvar_vaga_v4(integer,integer,integer,jsonb,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.salvar_vaga_v4(integer,integer,integer,jsonb,jsonb) TO service_role;
CREATE OR REPLACE FUNCTION public.excluir_vaga_v4(p_id integer,p_empresa integer,p_recrutador integer) RETURNS boolean LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
BEGIN
 PERFORM 1 FROM public.vaga v JOIN public.recrutador r ON r.id_recrutador=v.id_recrutador WHERE v.id_vaga=p_id AND r.id_empresa=p_empresa AND (p_recrutador IS NULL OR v.id_recrutador=p_recrutador) FOR UPDATE OF v;
 IF NOT FOUND THEN RETURN false; END IF;
 IF EXISTS(SELECT 1 FROM public.candidatura WHERE id_vaga=p_id) THEN RAISE EXCEPTION 'Vaga possui candidaturas; encerre a vaga para preservar o histórico'; END IF;
 DELETE FROM public.vaga_favorita WHERE id_vaga=p_id;
 DELETE FROM public.etapa_processo WHERE id_vaga=p_id;
 DELETE FROM public.vaga WHERE id_vaga=p_id;
 RETURN true;
END; $$;
REVOKE ALL ON FUNCTION public.excluir_vaga_v4(integer,integer,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.excluir_vaga_v4(integer,integer,integer) TO service_role;
-- Operações de empresa/matriz/filial: uma única transação por chamada.
CREATE OR REPLACE FUNCTION public.salvar_unidade_v4(p_empresa integer,p_id integer,p_tipo text,p_unidade jsonb,p_endereco jsonb) RETURNS jsonb LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE u public.unidade%ROWTYPE; e public.endereco%ROWTYPE; endereco_id integer;
BEGIN
 PERFORM 1 FROM public.empresa WHERE id_empresa=p_empresa FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Empresa inexistente'; END IF;
 IF p_id IS NOT NULL THEN
  SELECT * INTO u FROM public.unidade WHERE id_unidade=p_id AND id_empresa=p_empresa FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Unidade inexistente'; END IF;
  p_tipo:=COALESCE(u.tipo_estabelecimento,u.tipo_unidade);
 END IF;
 IF p_tipo NOT IN ('Matriz','Filial') THEN RAISE EXCEPTION 'Tipo de unidade inválido'; END IF;
 IF p_id IS NULL AND p_tipo='Matriz' AND EXISTS(SELECT 1 FROM public.unidade WHERE id_empresa=p_empresa AND tipo_estabelecimento='Matriz') THEN RAISE EXCEPTION 'Empresa já possui matriz'; END IF;
 IF p_id IS NULL THEN
  INSERT INTO public.endereco(logradouro,numero,complemento,bairro,cidade,estado,cep)
  VALUES(p_endereco->>'logradouro',p_endereco->>'numero',p_endereco->>'complemento',p_endereco->>'bairro',p_endereco->>'cidade',p_endereco->>'estado',p_endereco->>'cep') RETURNING * INTO e;
  INSERT INTO public.unidade(cnpj,nome_fantasia,tipo_estabelecimento,tipo_unidade,id_empresa,id_endereco)
  VALUES(p_unidade->>'cnpj',p_unidade->>'nome_fantasia',p_tipo,p_tipo,p_empresa,e.id_endereco) RETURNING * INTO u;
 ELSE
  endereco_id:=u.id_endereco;
  -- Se houver endereço compartilhado, crie uma cópia para não alterar outra entidade.
  IF EXISTS(SELECT 1 FROM public.unidade WHERE id_endereco=endereco_id AND id_unidade<>p_id) OR EXISTS(SELECT 1 FROM public.candidato WHERE id_endereco=endereco_id) THEN
   INSERT INTO public.endereco(logradouro,numero,complemento,bairro,cidade,estado,cep)
   VALUES(p_endereco->>'logradouro',p_endereco->>'numero',p_endereco->>'complemento',p_endereco->>'bairro',p_endereco->>'cidade',p_endereco->>'estado',p_endereco->>'cep') RETURNING * INTO e;
  ELSE
   UPDATE public.endereco SET logradouro=p_endereco->>'logradouro',numero=p_endereco->>'numero',complemento=p_endereco->>'complemento',bairro=p_endereco->>'bairro',cidade=p_endereco->>'cidade',estado=p_endereco->>'estado',cep=p_endereco->>'cep' WHERE id_endereco=endereco_id RETURNING * INTO e;
  END IF;
  UPDATE public.unidade SET cnpj=p_unidade->>'cnpj',nome_fantasia=p_unidade->>'nome_fantasia',tipo_estabelecimento=p_tipo,tipo_unidade=p_tipo,id_endereco=e.id_endereco WHERE id_unidade=p_id RETURNING * INTO u;
 END IF;
 RETURN to_jsonb(u)||jsonb_build_object('endereco',to_jsonb(e));
END; $$;
REVOKE ALL ON FUNCTION public.salvar_unidade_v4(integer,integer,text,jsonb,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.salvar_unidade_v4(integer,integer,text,jsonb,jsonb) TO service_role;
CREATE OR REPLACE FUNCTION public.salvar_empresa_v4(p_usuario uuid,p_empresa jsonb,p_unidade jsonb,p_endereco jsonb,p_telefones jsonb) RETURNS integer LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE empresa_id integer; unidade_id integer;
BEGIN
 PERFORM 1 FROM public.usuario WHERE id_usuario=p_usuario AND perfil_usuario='Empresa' AND ativo FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Perfil empresarial inválido'; END IF;
 INSERT INTO public.empresa(id_usuario,razao_social,tipo_empresa,porte) VALUES(p_usuario,p_empresa->>'razao_social',p_empresa->>'tipo_empresa',(jsonb_populate_record(NULL::public.empresa, jsonb_build_object('porte', p_empresa->>'porte'))).porte)
 ON CONFLICT(id_usuario) DO UPDATE SET razao_social=EXCLUDED.razao_social,tipo_empresa=EXCLUDED.tipo_empresa,porte=EXCLUDED.porte RETURNING id_empresa INTO empresa_id;
 SELECT id_unidade INTO unidade_id FROM public.unidade WHERE id_empresa=empresa_id AND tipo_estabelecimento='Matriz' ORDER BY id_unidade LIMIT 1;
 PERFORM public.salvar_unidade_v4(empresa_id,unidade_id,'Matriz',p_unidade,p_endereco);
 IF p_telefones IS NOT NULL THEN PERFORM public.substituir_telefones_v4(p_usuario,p_telefones); END IF;
 RETURN empresa_id;
END; $$;
REVOKE ALL ON FUNCTION public.salvar_empresa_v4(uuid,jsonb,jsonb,jsonb,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.salvar_empresa_v4(uuid,jsonb,jsonb,jsonb,jsonb) TO service_role;
CREATE OR REPLACE FUNCTION public.excluir_filial_v4(p_empresa integer,p_id integer) RETURNS boolean LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE endereco_id integer;
BEGIN
 DELETE FROM public.unidade WHERE id_empresa=p_empresa AND id_unidade=p_id AND tipo_estabelecimento='Filial' RETURNING id_endereco INTO endereco_id;
 IF NOT FOUND THEN RETURN false; END IF;
 DELETE FROM public.endereco e WHERE e.id_endereco=endereco_id AND NOT EXISTS(SELECT 1 FROM public.unidade u WHERE u.id_endereco=e.id_endereco) AND NOT EXISTS(SELECT 1 FROM public.candidato c WHERE c.id_endereco=e.id_endereco);
 RETURN true;
END; $$;
REVOKE ALL ON FUNCTION public.excluir_filial_v4(integer,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.excluir_filial_v4(integer,integer) TO service_role;

-- Etapa atual e agenda de entrevistas; não altera candidaturas existentes.
ALTER TABLE public.candidatura ADD COLUMN IF NOT EXISTS id_etapa integer REFERENCES public.etapa_processo(id_etapa);
CREATE TABLE IF NOT EXISTS public.entrevista (
 id_entrevista integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 id_candidatura integer NOT NULL REFERENCES public.candidatura(id_candidatura) ON DELETE CASCADE,
 inicio timestamptz NOT NULL,
 duracao integer NOT NULL CHECK(duracao BETWEEN 15 AND 480),
 tipo varchar(15) NOT NULL CHECK(tipo IN ('online','presencial')),
 local varchar(500) NOT NULL,
 observacoes text,
 status varchar(15) NOT NULL DEFAULT 'Agendada' CHECK(status IN ('Agendada','Cancelada'))
);
ALTER TABLE public.entrevista ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.entrevista TO service_role;
DO $seq$
DECLARE seq text := pg_get_serial_sequence('public.entrevista', 'id_entrevista');
BEGIN
 IF seq IS NOT NULL THEN EXECUTE format('GRANT USAGE, SELECT ON SEQUENCE %s TO service_role', seq); END IF;
END;
$seq$;
CREATE OR REPLACE FUNCTION public.alterar_candidatura_v4(p_empresa integer,p_recrutador integer,p_id integer,p_dados jsonb) RETURNS boolean LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE vaga_id integer; etapa_id integer;
BEGIN
 SELECT c.id_vaga INTO vaga_id FROM public.candidatura c JOIN public.vaga v ON v.id_vaga=c.id_vaga JOIN public.recrutador r ON r.id_recrutador=v.id_recrutador WHERE c.id_candidatura=p_id AND r.id_empresa=p_empresa AND (p_recrutador IS NULL OR r.id_recrutador=p_recrutador) FOR UPDATE OF c;
 IF NOT FOUND THEN RAISE EXCEPTION 'Candidatura não localizada'; END IF;
 etapa_id := (p_dados->>'id_etapa')::integer;
 IF etapa_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.etapa_processo WHERE id_etapa=etapa_id AND id_vaga=vaga_id) THEN RAISE EXCEPTION 'Etapa não pertence à vaga'; END IF;
 UPDATE public.candidatura SET status_candidatura=p_dados->>'status_candidatura',id_etapa=etapa_id WHERE id_candidatura=p_id;
 RETURN true;
END; $$;
CREATE OR REPLACE FUNCTION public.avaliar_candidatura_v4(p_recrutador integer,p_id integer,p_dados jsonb) RETURNS boolean LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.candidatura c JOIN public.vaga v ON v.id_vaga=c.id_vaga WHERE c.id_candidatura=p_id AND v.id_recrutador=p_recrutador) THEN RAISE EXCEPTION 'Candidatura não localizada'; END IF;
 INSERT INTO public.avaliacao_candidatura(id_candidatura,id_recrutador,nota,comentario) VALUES(p_id,p_recrutador,(p_dados->>'nota')::numeric,p_dados->>'comentario');
 RETURN true;
END; $$;
CREATE OR REPLACE FUNCTION public.salvar_entrevista_v4(p_empresa integer,p_recrutador integer,p_id integer,p_dados jsonb) RETURNS boolean LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE entrevista_id integer;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.candidatura c JOIN public.vaga v ON v.id_vaga=c.id_vaga JOIN public.recrutador r ON r.id_recrutador=v.id_recrutador WHERE c.id_candidatura=p_id AND r.id_empresa=p_empresa AND (p_recrutador IS NULL OR r.id_recrutador=p_recrutador)) THEN RAISE EXCEPTION 'Candidatura não localizada'; END IF;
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
REVOKE ALL ON FUNCTION public.alterar_candidatura_v4(integer,integer,integer,jsonb),public.avaliar_candidatura_v4(integer,integer,jsonb),public.salvar_entrevista_v4(integer,integer,integer,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.alterar_candidatura_v4(integer,integer,integer,jsonb),public.avaliar_candidatura_v4(integer,integer,jsonb),public.salvar_entrevista_v4(integer,integer,integer,jsonb) TO service_role;

-- Executar após migracao-v4.sql. Não remove registros.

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

-- Diagnóstico após a migração: nenhuma linha significa ausência de colisões.
SELECT upper(regexp_replace(cnpj,'[./-]','','g')) AS cnpj_normalizado,
       array_agg(id_unidade ORDER BY id_unidade) AS unidades, count(*) AS quantidade
FROM public.unidade
GROUP BY 1 HAVING count(*) > 1;
SELECT to_regclass('public.unidade_cnpj_normalizado_v4') AS indice_cnpj;
