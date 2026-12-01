/*
 * Conecta Talent - modulo de candidato
 * Banco: PostgreSQL / Supabase
 *
 * Execute depois da estrutura base do grupo. Esta migracao nao apaga tabelas
 * nem dados existentes.
 *
 * Dependencias esperadas:
 *   public.usuario(id_usuario)
 *   public.endereco(id_endereco)
 *   public.vaga(id_vaga)
 */

BEGIN;

DO $$
DECLARE
    tabela TEXT;
BEGIN
    FOREACH tabela IN ARRAY ARRAY['usuario', 'endereco', 'vaga']
    LOOP
        IF to_regclass('public.' || tabela) IS NULL THEN
            RAISE EXCEPTION
                'Tabela obrigatoria public.% nao encontrada. Execute primeiro a estrutura base do grupo.',
                tabela;
        END IF;
    END LOOP;
END;
$$;

/* =====================================================
   PERFIL DO CANDIDATO
   ===================================================== */

CREATE TABLE IF NOT EXISTS public.candidato (
    id_candidato INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    cpf VARCHAR(14) NOT NULL UNIQUE,
    rg VARCHAR(20),
    data_nascimento DATE NOT NULL,
    genero VARCHAR(30),
    estado_civil VARCHAR(30),
    linkedin VARCHAR(255),
    url_portfolio VARCHAR(255),
    url_foto VARCHAR(500),
    id_usuario UUID NOT NULL UNIQUE
        REFERENCES public.usuario(id_usuario) ON DELETE CASCADE,
    id_endereco INT
        REFERENCES public.endereco(id_endereco) ON DELETE SET NULL,
    data_registro TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    data_atualizacao TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT candidato_cpf_formato_ck
        CHECK (cpf ~ '^[0-9]{3}\.[0-9]{3}\.[0-9]{3}-[0-9]{2}$'),
    CONSTRAINT candidato_genero_ck
        CHECK (
            genero IS NULL OR genero IN (
                'Feminino',
                'Masculino',
                'Outro',
                'Prefiro nao informar'
            )
        ),
    CONSTRAINT candidato_estado_civil_ck
        CHECK (
            estado_civil IS NULL OR estado_civil IN (
                'Solteiro(a)',
                'Casado(a)',
                'Divorciado(a)',
                'Viuvo(a)'
            )
        )
);

ALTER TABLE public.candidato
    ADD COLUMN IF NOT EXISTS rg VARCHAR(20),
    ADD COLUMN IF NOT EXISTS genero VARCHAR(30),
    ADD COLUMN IF NOT EXISTS estado_civil VARCHAR(30),
    ADD COLUMN IF NOT EXISTS url_foto VARCHAR(500),
    ADD COLUMN IF NOT EXISTS data_registro TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ADD COLUMN IF NOT EXISTS data_atualizacao TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS candidato_id_endereco_idx
    ON public.candidato(id_endereco);

/* =====================================================
   TELEFONES DO USUARIO
   ===================================================== */

CREATE TABLE IF NOT EXISTS public.telefone (
    id_telefone INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ddi VARCHAR(3) NOT NULL DEFAULT '55',
    ddd VARCHAR(2) NOT NULL,
    numero VARCHAR(9) NOT NULL,
    criado_por UUID DEFAULT auth.uid()
        REFERENCES public.usuario(id_usuario) ON DELETE CASCADE,
    CONSTRAINT telefone_ddi_formato_ck CHECK (ddi ~ '^[0-9]{1,3}$'),
    CONSTRAINT telefone_ddd_formato_ck CHECK (ddd ~ '^[0-9]{2}$'),
    CONSTRAINT telefone_numero_formato_ck CHECK (numero ~ '^[0-9]{8,9}$')
);

ALTER TABLE public.telefone
    ADD COLUMN IF NOT EXISTS criado_por UUID DEFAULT auth.uid()
        REFERENCES public.usuario(id_usuario) ON DELETE CASCADE;

CREATE TABLE IF NOT EXISTS public.usuario_telefone (
    id_usuario UUID NOT NULL
        REFERENCES public.usuario(id_usuario) ON DELETE CASCADE,
    id_telefone INT NOT NULL
        REFERENCES public.telefone(id_telefone) ON DELETE CASCADE,
    tipo_telefone VARCHAR(20) NOT NULL,
    principal BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (id_usuario, id_telefone),
    CONSTRAINT usuario_telefone_tipo_ck
        CHECK (tipo_telefone IN ('Celular', 'Residencial', 'Comercial', 'Outro'))
);

ALTER TABLE public.usuario_telefone
    ADD COLUMN IF NOT EXISTS principal BOOLEAN NOT NULL DEFAULT FALSE;

CREATE UNIQUE INDEX IF NOT EXISTS usuario_telefone_principal_uidx
    ON public.usuario_telefone(id_usuario)
    WHERE principal;

/* =====================================================
   CURRICULO E DADOS PROFISSIONAIS
   ===================================================== */

CREATE TABLE IF NOT EXISTS public.curriculo (
    id_curriculo INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome_curriculo VARCHAR(150) NOT NULL,
    caminho_arquivo VARCHAR(500) NOT NULL,
    resumo_profissional TEXT,
    principal BOOLEAN NOT NULL DEFAULT FALSE,
    data_criacao TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    data_atualizacao TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    id_candidato INT NOT NULL
        REFERENCES public.candidato(id_candidato) ON DELETE CASCADE
);

ALTER TABLE public.curriculo
    ADD COLUMN IF NOT EXISTS principal BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS curriculo_id_candidato_idx
    ON public.curriculo(id_candidato);

CREATE UNIQUE INDEX IF NOT EXISTS curriculo_principal_candidato_uidx
    ON public.curriculo(id_candidato)
    WHERE principal;

CREATE TABLE IF NOT EXISTS public.formacao (
    id_formacao INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    descricao_formacao VARCHAR(150),
    data_inicio DATE NOT NULL,
    data_fim DATE,
    curso VARCHAR(150) NOT NULL,
    nivel VARCHAR(50) NOT NULL,
    instituicao VARCHAR(150) NOT NULL,
    status_formacao VARCHAR(20) NOT NULL,
    id_candidato INT NOT NULL
        REFERENCES public.candidato(id_candidato) ON DELETE CASCADE,
    CONSTRAINT formacao_status_ck
        CHECK (status_formacao IN ('Em andamento', 'Concluido', 'Trancado')),
    CONSTRAINT formacao_periodo_ck
        CHECK (data_fim IS NULL OR data_fim >= data_inicio)
);

CREATE INDEX IF NOT EXISTS formacao_id_candidato_idx
    ON public.formacao(id_candidato);

CREATE TABLE IF NOT EXISTS public.experiencia_profissional (
    id_experiencia INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    descricao_experiencia TEXT,
    data_inicio DATE NOT NULL,
    data_fim DATE,
    cargo VARCHAR(100) NOT NULL,
    empresa VARCHAR(150) NOT NULL,
    emprego_atual BOOLEAN NOT NULL DEFAULT FALSE,
    id_candidato INT NOT NULL
        REFERENCES public.candidato(id_candidato) ON DELETE CASCADE,
    CONSTRAINT experiencia_periodo_ck
        CHECK (data_fim IS NULL OR data_fim >= data_inicio),
    CONSTRAINT experiencia_emprego_atual_ck
        CHECK (NOT emprego_atual OR data_fim IS NULL)
);

CREATE INDEX IF NOT EXISTS experiencia_id_candidato_idx
    ON public.experiencia_profissional(id_candidato);

CREATE TABLE IF NOT EXISTS public.habilidade (
    id_habilidade INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome_habilidade VARCHAR(100) NOT NULL,
    nivel VARCHAR(20) NOT NULL,
    id_candidato INT NOT NULL
        REFERENCES public.candidato(id_candidato) ON DELETE CASCADE,
    CONSTRAINT habilidade_nivel_ck
        CHECK (nivel IN ('Basico', 'Intermediario', 'Avancado', 'Especialista'))
);

CREATE INDEX IF NOT EXISTS habilidade_id_candidato_idx
    ON public.habilidade(id_candidato);

CREATE UNIQUE INDEX IF NOT EXISTS habilidade_candidato_nome_uidx
    ON public.habilidade(id_candidato, LOWER(nome_habilidade));

CREATE TABLE IF NOT EXISTS public.certificado (
    id_certificado INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    carga_horaria INT NOT NULL CHECK (carga_horaria > 0),
    nome_certificado VARCHAR(150) NOT NULL,
    instituicao VARCHAR(150) NOT NULL,
    data_emissao DATE NOT NULL,
    codigo_validacao VARCHAR(100),
    url_validacao VARCHAR(255),
    id_candidato INT NOT NULL
        REFERENCES public.candidato(id_candidato) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS certificado_id_candidato_idx
    ON public.certificado(id_candidato);

CREATE TABLE IF NOT EXISTS public.idioma (
    id_idioma INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    proficiencia VARCHAR(20) NOT NULL,
    id_candidato INT NOT NULL
        REFERENCES public.candidato(id_candidato) ON DELETE CASCADE,
    CONSTRAINT idioma_proficiencia_ck
        CHECK (proficiencia IN ('Basico', 'Intermediario', 'Avancado', 'Fluente', 'Nativo'))
);

CREATE INDEX IF NOT EXISTS idioma_id_candidato_idx
    ON public.idioma(id_candidato);

CREATE UNIQUE INDEX IF NOT EXISTS idioma_candidato_nome_uidx
    ON public.idioma(id_candidato, LOWER(nome));

/* =====================================================
   CANDIDATURAS E VAGAS FAVORITAS
   ===================================================== */

CREATE TABLE IF NOT EXISTS public.candidatura (
    id_candidatura INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    data_candidatura TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    data_atualizacao TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status_candidatura VARCHAR(30) NOT NULL DEFAULT 'Recebida',
    pretensao_salarial NUMERIC(10,2),
    disponibilidade VARCHAR(50) NOT NULL,
    mensagem_apresentacao TEXT,
    id_candidato INT NOT NULL
        REFERENCES public.candidato(id_candidato) ON DELETE CASCADE,
    id_vaga INT NOT NULL
        REFERENCES public.vaga(id_vaga) ON DELETE CASCADE,
    id_curriculo INT NOT NULL
        REFERENCES public.curriculo(id_curriculo),
    CONSTRAINT candidatura_status_ck
        CHECK (
            status_candidatura IN (
                'Recebida',
                'Em analise',
                'Entrevista',
                'Aprovada',
                'Reprovada',
                'Cancelada'
            )
        ),
    CONSTRAINT candidatura_pretensao_ck
        CHECK (pretensao_salarial IS NULL OR pretensao_salarial >= 0),
    CONSTRAINT candidatura_candidato_vaga_uk UNIQUE (id_candidato, id_vaga)
);

ALTER TABLE public.candidatura
    ADD COLUMN IF NOT EXISTS data_atualizacao TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ADD COLUMN IF NOT EXISTS mensagem_apresentacao TEXT;

CREATE INDEX IF NOT EXISTS candidatura_id_candidato_idx
    ON public.candidatura(id_candidato);

CREATE INDEX IF NOT EXISTS candidatura_id_vaga_idx
    ON public.candidatura(id_vaga);

CREATE INDEX IF NOT EXISTS candidatura_status_idx
    ON public.candidatura(status_candidatura);

CREATE TABLE IF NOT EXISTS public.vaga_favorita (
    id_favorito INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    data_salvamento TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    id_candidato INT NOT NULL
        REFERENCES public.candidato(id_candidato) ON DELETE CASCADE,
    id_vaga INT NOT NULL
        REFERENCES public.vaga(id_vaga) ON DELETE CASCADE,
    CONSTRAINT vaga_favorita_candidato_vaga_uk UNIQUE (id_candidato, id_vaga)
);

CREATE INDEX IF NOT EXISTS vaga_favorita_id_candidato_idx
    ON public.vaga_favorita(id_candidato);

/* =====================================================
   FUNCOES E TRIGGERS DE INTEGRIDADE
   ===================================================== */

CREATE OR REPLACE FUNCTION public.atualizar_data_modificacao()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
    NEW.data_atualizacao = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_atualizar_candidato ON public.candidato;
CREATE TRIGGER trigger_atualizar_candidato
BEFORE UPDATE ON public.candidato
FOR EACH ROW
EXECUTE FUNCTION public.atualizar_data_modificacao();

DROP TRIGGER IF EXISTS trigger_atualizar_curriculo ON public.curriculo;
CREATE TRIGGER trigger_atualizar_curriculo
BEFORE UPDATE ON public.curriculo
FOR EACH ROW
EXECUTE FUNCTION public.atualizar_data_modificacao();

DROP TRIGGER IF EXISTS trigger_atualizar_candidatura ON public.candidatura;
CREATE TRIGGER trigger_atualizar_candidatura
BEFORE UPDATE ON public.candidatura
FOR EACH ROW
EXECUTE FUNCTION public.atualizar_data_modificacao();

CREATE OR REPLACE FUNCTION public.validar_curriculo_da_candidatura()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM public.curriculo AS curriculo
        WHERE curriculo.id_curriculo = NEW.id_curriculo
          AND curriculo.id_candidato = NEW.id_candidato
    ) THEN
        RAISE EXCEPTION 'O curriculo informado nao pertence ao candidato.';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_validar_curriculo_candidatura ON public.candidatura;
CREATE TRIGGER trigger_validar_curriculo_candidatura
BEFORE INSERT OR UPDATE OF id_candidato, id_curriculo ON public.candidatura
FOR EACH ROW
EXECUTE FUNCTION public.validar_curriculo_da_candidatura();

CREATE OR REPLACE FUNCTION public.id_candidato_atual()
RETURNS INT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT candidato.id_candidato
    FROM public.candidato AS candidato
    WHERE candidato.id_usuario = auth.uid()
    LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.id_candidato_atual() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.id_candidato_atual() TO authenticated;

/* =====================================================
   ROW LEVEL SECURITY - CANDIDATO ACESSA OS PROPRIOS DADOS
   ===================================================== */

ALTER TABLE public.candidato ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.telefone ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usuario_telefone ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.curriculo ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.formacao ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experiencia_profissional ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habilidade ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificado ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.idioma ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidatura ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vaga_favorita ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS candidato_proprio_select ON public.candidato;
CREATE POLICY candidato_proprio_select
ON public.candidato FOR SELECT TO authenticated
USING (id_usuario = auth.uid());

DROP POLICY IF EXISTS candidato_proprio_insert ON public.candidato;
CREATE POLICY candidato_proprio_insert
ON public.candidato FOR INSERT TO authenticated
WITH CHECK (id_usuario = auth.uid());

DROP POLICY IF EXISTS candidato_proprio_update ON public.candidato;
CREATE POLICY candidato_proprio_update
ON public.candidato FOR UPDATE TO authenticated
USING (id_usuario = auth.uid())
WITH CHECK (id_usuario = auth.uid());

DROP POLICY IF EXISTS candidato_proprio_delete ON public.candidato;
CREATE POLICY candidato_proprio_delete
ON public.candidato FOR DELETE TO authenticated
USING (id_usuario = auth.uid());

DROP POLICY IF EXISTS telefone_proprio_select ON public.telefone;
CREATE POLICY telefone_proprio_select
ON public.telefone FOR SELECT TO authenticated
USING (
    criado_por = auth.uid()
    OR EXISTS (
        SELECT 1
        FROM public.usuario_telefone AS vinculo
        WHERE vinculo.id_telefone = telefone.id_telefone
          AND vinculo.id_usuario = auth.uid()
    )
);

DROP POLICY IF EXISTS telefone_proprio_insert ON public.telefone;
CREATE POLICY telefone_proprio_insert
ON public.telefone FOR INSERT TO authenticated
WITH CHECK (criado_por = auth.uid());

DROP POLICY IF EXISTS telefone_proprio_update ON public.telefone;
CREATE POLICY telefone_proprio_update
ON public.telefone FOR UPDATE TO authenticated
USING (criado_por = auth.uid())
WITH CHECK (criado_por = auth.uid());

DROP POLICY IF EXISTS telefone_proprio_delete ON public.telefone;
CREATE POLICY telefone_proprio_delete
ON public.telefone FOR DELETE TO authenticated
USING (criado_por = auth.uid());

DROP POLICY IF EXISTS usuario_telefone_proprio_select ON public.usuario_telefone;
CREATE POLICY usuario_telefone_proprio_select
ON public.usuario_telefone FOR SELECT TO authenticated
USING (id_usuario = auth.uid());

DROP POLICY IF EXISTS usuario_telefone_proprio_insert ON public.usuario_telefone;
CREATE POLICY usuario_telefone_proprio_insert
ON public.usuario_telefone FOR INSERT TO authenticated
WITH CHECK (id_usuario = auth.uid());

DROP POLICY IF EXISTS usuario_telefone_proprio_update ON public.usuario_telefone;
CREATE POLICY usuario_telefone_proprio_update
ON public.usuario_telefone FOR UPDATE TO authenticated
USING (id_usuario = auth.uid())
WITH CHECK (id_usuario = auth.uid());

DROP POLICY IF EXISTS usuario_telefone_proprio_delete ON public.usuario_telefone;
CREATE POLICY usuario_telefone_proprio_delete
ON public.usuario_telefone FOR DELETE TO authenticated
USING (id_usuario = auth.uid());

DO $$
DECLARE
    tabela TEXT;
BEGIN
    FOREACH tabela IN ARRAY ARRAY[
        'curriculo',
        'formacao',
        'experiencia_profissional',
        'habilidade',
        'certificado',
        'idioma',
        'vaga_favorita'
    ]
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS candidato_dono_select ON public.%I', tabela);
        EXECUTE format(
            'CREATE POLICY candidato_dono_select ON public.%I FOR SELECT TO authenticated USING (id_candidato = public.id_candidato_atual())',
            tabela
        );

        EXECUTE format('DROP POLICY IF EXISTS candidato_dono_insert ON public.%I', tabela);
        EXECUTE format(
            'CREATE POLICY candidato_dono_insert ON public.%I FOR INSERT TO authenticated WITH CHECK (id_candidato = public.id_candidato_atual())',
            tabela
        );

        EXECUTE format('DROP POLICY IF EXISTS candidato_dono_update ON public.%I', tabela);
        EXECUTE format(
            'CREATE POLICY candidato_dono_update ON public.%I FOR UPDATE TO authenticated USING (id_candidato = public.id_candidato_atual()) WITH CHECK (id_candidato = public.id_candidato_atual())',
            tabela
        );

        EXECUTE format('DROP POLICY IF EXISTS candidato_dono_delete ON public.%I', tabela);
        EXECUTE format(
            'CREATE POLICY candidato_dono_delete ON public.%I FOR DELETE TO authenticated USING (id_candidato = public.id_candidato_atual())',
            tabela
        );
    END LOOP;
END;
$$;

DROP POLICY IF EXISTS candidato_dono_select ON public.candidatura;
CREATE POLICY candidato_dono_select
ON public.candidatura FOR SELECT TO authenticated
USING (id_candidato = public.id_candidato_atual());

DROP POLICY IF EXISTS candidato_dono_insert ON public.candidatura;
CREATE POLICY candidato_dono_insert
ON public.candidatura FOR INSERT TO authenticated
WITH CHECK (
    id_candidato = public.id_candidato_atual()
    AND status_candidatura = 'Recebida'
);

DROP POLICY IF EXISTS candidato_dono_update ON public.candidatura;
CREATE POLICY candidato_dono_update
ON public.candidatura FOR UPDATE TO authenticated
USING (
    id_candidato = public.id_candidato_atual()
    AND status_candidatura IN ('Recebida', 'Em analise', 'Entrevista')
)
WITH CHECK (
    id_candidato = public.id_candidato_atual()
    AND status_candidatura = 'Cancelada'
);

DROP POLICY IF EXISTS candidato_dono_delete ON public.candidatura;
/* =====================================================
   STORAGE PRIVADO PARA CURRICULOS
   Caminho esperado: <id-do-usuario>/<nome-do-arquivo>.pdf
   ===================================================== */

INSERT INTO storage.buckets (
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
)
VALUES (
    'curriculos',
    'curriculos',
    FALSE,
    5242880,
    ARRAY['application/pdf']
)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS curriculo_arquivo_proprio_select ON storage.objects;
CREATE POLICY curriculo_arquivo_proprio_select
ON storage.objects FOR SELECT TO authenticated
USING (
    bucket_id = 'curriculos'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
);

DROP POLICY IF EXISTS curriculo_arquivo_proprio_insert ON storage.objects;
CREATE POLICY curriculo_arquivo_proprio_insert
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'curriculos'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
);

DROP POLICY IF EXISTS curriculo_arquivo_proprio_update ON storage.objects;
CREATE POLICY curriculo_arquivo_proprio_update
ON storage.objects FOR UPDATE TO authenticated
USING (
    bucket_id = 'curriculos'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
)
WITH CHECK (
    bucket_id = 'curriculos'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
);

DROP POLICY IF EXISTS curriculo_arquivo_proprio_delete ON storage.objects;
CREATE POLICY curriculo_arquivo_proprio_delete
ON storage.objects FOR DELETE TO authenticated
USING (
    bucket_id = 'curriculos'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
);

COMMIT;
