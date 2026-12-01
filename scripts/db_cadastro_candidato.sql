/*
 * Cadastro publico do candidato.
 *
 * Cria o perfil, endereco e telefone a partir dos metadados enviados ao
 * Supabase Auth no signUp. Execute depois de db_candidato.sql.
 */

BEGIN;

DO $$
DECLARE
    tabela TEXT;
BEGIN
    FOREACH tabela IN ARRAY ARRAY['usuario', 'endereco', 'candidato', 'telefone', 'usuario_telefone']
    LOOP
        IF to_regclass('public.' || tabela) IS NULL THEN
            RAISE EXCEPTION 'Tabela obrigatoria public.% nao encontrada.', tabela;
        END IF;
    END LOOP;
END;
$$;

/* O primeiro cadastro nao pede nascimento; esse dado sera concluido em Meus dados. */
ALTER TABLE public.candidato
    ALTER COLUMN data_nascimento DROP NOT NULL;

CREATE OR REPLACE FUNCTION public.criar_candidato_apos_cadastro()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    metadados JSONB := COALESCE(NEW.raw_user_meta_data, '{}'::JSONB);
    dados_endereco JSONB := COALESCE(NEW.raw_user_meta_data -> 'endereco', '{}'::JSONB);
    nome_candidato TEXT;
    cpf_candidato TEXT;
    telefone_candidato TEXT;
    id_endereco_novo INT;
    id_telefone_novo INT;
BEGIN
    IF metadados ->> 'perfil_usuario' IS DISTINCT FROM 'Candidato' THEN
        RETURN NEW;
    END IF;

    nome_candidato := NULLIF(BTRIM(metadados ->> 'nome'), '');
    cpf_candidato := NULLIF(BTRIM(metadados ->> 'cpf'), '');
    telefone_candidato := REGEXP_REPLACE(COALESCE(metadados ->> 'telefone', ''), '[^0-9]', '', 'g');

    IF telefone_candidato LIKE '55%' AND LENGTH(telefone_candidato) IN (12, 13) THEN
        telefone_candidato := SUBSTRING(telefone_candidato FROM 3);
    END IF;

    IF nome_candidato IS NULL OR cpf_candidato IS NULL THEN
        RAISE EXCEPTION 'Nome e CPF sao obrigatorios para o candidato.';
    END IF;

    IF cpf_candidato !~ '^[0-9]{3}\.[0-9]{3}\.[0-9]{3}-[0-9]{2}$' THEN
        RAISE EXCEPTION 'CPF do candidato possui formato invalido.';
    END IF;

    IF LENGTH(telefone_candidato) NOT IN (10, 11) THEN
        RAISE EXCEPTION 'Telefone do candidato possui formato invalido.';
    END IF;

    IF COALESCE((metadados ->> 'aceitou_termos')::BOOLEAN, FALSE) IS NOT TRUE THEN
        RAISE EXCEPTION 'O aceite dos termos e obrigatorio.';
    END IF;

    IF jsonb_typeof(dados_endereco) <> 'object'
       OR NULLIF(BTRIM(dados_endereco ->> 'cep'), '') IS NULL
       OR NULLIF(BTRIM(dados_endereco ->> 'logradouro'), '') IS NULL
       OR NULLIF(BTRIM(dados_endereco ->> 'numero'), '') IS NULL
       OR NULLIF(BTRIM(dados_endereco ->> 'bairro'), '') IS NULL
       OR NULLIF(BTRIM(dados_endereco ->> 'cidade'), '') IS NULL
       OR NULLIF(BTRIM(dados_endereco ->> 'estado'), '') IS NULL THEN
        RAISE EXCEPTION 'Endereco do candidato esta incompleto.';
    END IF;

    INSERT INTO public.usuario (id_usuario, perfil_usuario, ativo)
    VALUES (NEW.id, 'Candidato', TRUE)
    ON CONFLICT (id_usuario)
    DO UPDATE SET perfil_usuario = 'Candidato', ativo = TRUE;

    INSERT INTO public.endereco (
        logradouro,
        numero,
        complemento,
        bairro,
        cidade,
        estado,
        cep
    )
    VALUES (
        BTRIM(dados_endereco ->> 'logradouro'),
        BTRIM(dados_endereco ->> 'numero'),
        NULLIF(BTRIM(dados_endereco ->> 'complemento'), ''),
        BTRIM(dados_endereco ->> 'bairro'),
        BTRIM(dados_endereco ->> 'cidade'),
        UPPER(BTRIM(dados_endereco ->> 'estado')),
        BTRIM(dados_endereco ->> 'cep')
    )
    RETURNING id_endereco INTO id_endereco_novo;

    INSERT INTO public.candidato (
        nome,
        cpf,
        data_nascimento,
        id_usuario,
        id_endereco
    )
    VALUES (
        nome_candidato,
        cpf_candidato,
        NULL,
        NEW.id,
        id_endereco_novo
    )
    ON CONFLICT (id_usuario)
    DO UPDATE SET
        nome = EXCLUDED.nome,
        cpf = EXCLUDED.cpf,
        id_endereco = EXCLUDED.id_endereco;

    INSERT INTO public.telefone (ddi, ddd, numero, criado_por)
    VALUES (
        '55',
        LEFT(telefone_candidato, 2),
        SUBSTRING(telefone_candidato FROM 3),
        NEW.id
    )
    RETURNING id_telefone INTO id_telefone_novo;

    INSERT INTO public.usuario_telefone (
        id_usuario,
        id_telefone,
        tipo_telefone,
        principal
    )
    VALUES (
        NEW.id,
        id_telefone_novo,
        'Celular',
        TRUE
    );

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_criar_candidato_apos_cadastro ON auth.users;
CREATE TRIGGER trigger_criar_candidato_apos_cadastro
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.criar_candidato_apos_cadastro();

REVOKE ALL ON FUNCTION public.criar_candidato_apos_cadastro() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.criar_candidato_apos_cadastro() FROM anon;
REVOKE ALL ON FUNCTION public.criar_candidato_apos_cadastro() FROM authenticated;

COMMIT;