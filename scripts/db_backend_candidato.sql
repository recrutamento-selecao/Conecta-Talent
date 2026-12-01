/*
 * Backend do perfil do candidato.
 *
 * Execute depois de scripts/db_base_segura.sql e scripts/db_candidato.sql.
 * As funcoes usam auth.uid() e somente o papel authenticated pode executa-las.
 */

BEGIN;

CREATE OR REPLACE FUNCTION public.obter_perfil_candidato()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    id_usuario_atual UUID := auth.uid();
    resultado JSONB;
BEGIN
    IF id_usuario_atual IS NULL THEN
        RAISE EXCEPTION 'Usuario nao autenticado'
            USING ERRCODE = '42501';
    END IF;

    SELECT jsonb_build_object(
        'id_candidato', candidato.id_candidato,
        'nome', candidato.nome,
        'cpf', candidato.cpf,
        'rg', candidato.rg,
        'data_nascimento', candidato.data_nascimento,
        'genero', candidato.genero,
        'estado_civil', candidato.estado_civil,
        'linkedin', candidato.linkedin,
        'url_portfolio', candidato.url_portfolio,
        'url_foto', candidato.url_foto,
        'endereco', CASE
            WHEN endereco.id_endereco IS NULL THEN NULL
            ELSE jsonb_build_object(
                'id_endereco', endereco.id_endereco,
                'logradouro', endereco.logradouro,
                'numero', endereco.numero,
                'complemento', endereco.complemento,
                'bairro', endereco.bairro,
                'cidade', endereco.cidade,
                'estado', endereco.estado,
                'cep', endereco.cep
            )
        END,
        'telefones', COALESCE(
            (
                SELECT jsonb_agg(
                    jsonb_build_object(
                        'id_telefone', telefone.id_telefone,
                        'tipo', vinculo.tipo_telefone,
                        'principal', vinculo.principal,
                        'ddi', telefone.ddi,
                        'ddd', telefone.ddd,
                        'numero', telefone.numero
                    )
                    ORDER BY vinculo.principal DESC, telefone.id_telefone
                )
                FROM public.usuario_telefone AS vinculo
                INNER JOIN public.telefone AS telefone
                    ON telefone.id_telefone = vinculo.id_telefone
                WHERE vinculo.id_usuario = id_usuario_atual
            ),
            '[]'::JSONB
        )
    )
    INTO resultado
    FROM public.candidato AS candidato
    LEFT JOIN public.endereco AS endereco
        ON endereco.id_endereco = candidato.id_endereco
    WHERE candidato.id_usuario = id_usuario_atual;

    RETURN resultado;
END;
$$;

CREATE OR REPLACE FUNCTION public.salvar_perfil_candidato(dados JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    id_usuario_atual UUID := auth.uid();
    id_endereco_atual INT;
    id_candidato_atual INT;
    id_telefone_novo INT;
    celular TEXT := NULLIF(dados ->> 'celular', '');
    telefone_secundario TEXT := NULLIF(dados ->> 'telefone', '');
    endereco JSONB := dados -> 'endereco';
BEGIN
    IF id_usuario_atual IS NULL THEN
        RAISE EXCEPTION 'Usuario nao autenticado'
            USING ERRCODE = '42501';
    END IF;

    IF jsonb_typeof(dados) <> 'object' OR jsonb_typeof(endereco) <> 'object' THEN
        RAISE EXCEPTION 'Payload do perfil invalido'
            USING ERRCODE = '22023';
    END IF;

    IF NULLIF(BTRIM(dados ->> 'nome'), '') IS NULL
       OR NULLIF(BTRIM(dados ->> 'cpf'), '') IS NULL
       OR NULLIF(BTRIM(dados ->> 'data_nascimento'), '') IS NULL THEN
        RAISE EXCEPTION 'Nome, CPF e data de nascimento sao obrigatorios'
            USING ERRCODE = '23502';
    END IF;

    IF NULLIF(BTRIM(endereco ->> 'logradouro'), '') IS NULL
       OR NULLIF(BTRIM(endereco ->> 'numero'), '') IS NULL
       OR NULLIF(BTRIM(endereco ->> 'bairro'), '') IS NULL
       OR NULLIF(BTRIM(endereco ->> 'cidade'), '') IS NULL
       OR NULLIF(BTRIM(endereco ->> 'estado'), '') IS NULL
       OR NULLIF(BTRIM(endereco ->> 'cep'), '') IS NULL THEN
        RAISE EXCEPTION 'Endereco incompleto'
            USING ERRCODE = '23502';
    END IF;

    IF celular !~ '^[0-9]{10,11}$'
       OR (telefone_secundario IS NOT NULL AND telefone_secundario !~ '^[0-9]{10,11}$') THEN
        RAISE EXCEPTION 'Telefone invalido'
            USING ERRCODE = '22023';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.usuario
        WHERE id_usuario = id_usuario_atual
          AND perfil_usuario <> 'Candidato'
    ) THEN
        RAISE EXCEPTION 'A conta autenticada nao pertence a um candidato'
            USING ERRCODE = '42501';
    END IF;

    INSERT INTO public.usuario (id_usuario, perfil_usuario, ativo)
    VALUES (id_usuario_atual, 'Candidato', TRUE)
    ON CONFLICT (id_usuario)
    DO UPDATE SET ativo = TRUE;

    SELECT candidato.id_candidato, candidato.id_endereco
    INTO id_candidato_atual, id_endereco_atual
    FROM public.candidato AS candidato
    WHERE candidato.id_usuario = id_usuario_atual
    FOR UPDATE;

    IF id_endereco_atual IS NULL THEN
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
            BTRIM(endereco ->> 'logradouro'),
            BTRIM(endereco ->> 'numero'),
            NULLIF(BTRIM(endereco ->> 'complemento'), ''),
            BTRIM(endereco ->> 'bairro'),
            BTRIM(endereco ->> 'cidade'),
            UPPER(BTRIM(endereco ->> 'estado')),
            BTRIM(endereco ->> 'cep')
        )
        RETURNING id_endereco INTO id_endereco_atual;
    ELSE
        UPDATE public.endereco
        SET logradouro = BTRIM(endereco ->> 'logradouro'),
            numero = BTRIM(endereco ->> 'numero'),
            complemento = NULLIF(BTRIM(endereco ->> 'complemento'), ''),
            bairro = BTRIM(endereco ->> 'bairro'),
            cidade = BTRIM(endereco ->> 'cidade'),
            estado = UPPER(BTRIM(endereco ->> 'estado')),
            cep = BTRIM(endereco ->> 'cep')
        WHERE id_endereco = id_endereco_atual;
    END IF;

    INSERT INTO public.candidato (
        nome,
        cpf,
        rg,
        data_nascimento,
        genero,
        estado_civil,
        linkedin,
        url_portfolio,
        id_usuario,
        id_endereco
    )
    VALUES (
        BTRIM(dados ->> 'nome'),
        BTRIM(dados ->> 'cpf'),
        NULLIF(BTRIM(dados ->> 'rg'), ''),
        (dados ->> 'data_nascimento')::DATE,
        NULLIF(BTRIM(dados ->> 'genero'), ''),
        NULLIF(BTRIM(dados ->> 'estado_civil'), ''),
        NULLIF(BTRIM(dados ->> 'linkedin'), ''),
        NULLIF(BTRIM(dados ->> 'url_portfolio'), ''),
        id_usuario_atual,
        id_endereco_atual
    )
    ON CONFLICT (id_usuario)
    DO UPDATE SET
        nome = EXCLUDED.nome,
        cpf = EXCLUDED.cpf,
        rg = EXCLUDED.rg,
        data_nascimento = EXCLUDED.data_nascimento,
        genero = EXCLUDED.genero,
        estado_civil = EXCLUDED.estado_civil,
        linkedin = EXCLUDED.linkedin,
        url_portfolio = EXCLUDED.url_portfolio,
        id_endereco = EXCLUDED.id_endereco
    RETURNING id_candidato INTO id_candidato_atual;

    DELETE FROM public.telefone AS telefone
    USING public.usuario_telefone AS vinculo
    WHERE vinculo.id_telefone = telefone.id_telefone
      AND vinculo.id_usuario = id_usuario_atual;

    INSERT INTO public.telefone (ddi, ddd, numero, criado_por)
    VALUES ('55', LEFT(celular, 2), SUBSTRING(celular FROM 3), id_usuario_atual)
    RETURNING id_telefone INTO id_telefone_novo;

    INSERT INTO public.usuario_telefone (
        id_usuario,
        id_telefone,
        tipo_telefone,
        principal
    )
    VALUES (
        id_usuario_atual,
        id_telefone_novo,
        'Celular',
        TRUE
    );

    IF telefone_secundario IS NOT NULL THEN
        INSERT INTO public.telefone (ddi, ddd, numero, criado_por)
        VALUES (
            '55',
            LEFT(telefone_secundario, 2),
            SUBSTRING(telefone_secundario FROM 3),
            id_usuario_atual
        )
        RETURNING id_telefone INTO id_telefone_novo;

        INSERT INTO public.usuario_telefone (
            id_usuario,
            id_telefone,
            tipo_telefone,
            principal
        )
        VALUES (
            id_usuario_atual,
            id_telefone_novo,
            'Residencial',
            FALSE
        );
    END IF;

    RETURN public.obter_perfil_candidato();
END;
$$;

REVOKE ALL ON FUNCTION public.obter_perfil_candidato() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.salvar_perfil_candidato(JSONB) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.obter_perfil_candidato() FROM anon;
REVOKE ALL ON FUNCTION public.salvar_perfil_candidato(JSONB) FROM anon;

GRANT EXECUTE ON FUNCTION public.obter_perfil_candidato() TO authenticated;
GRANT EXECUTE ON FUNCTION public.salvar_perfil_candidato(JSONB) TO authenticated;

COMMIT;
