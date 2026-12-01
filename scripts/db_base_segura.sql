/*
 * Conecta Talent - estrutura base segura
 * Banco: PostgreSQL / Supabase
 *
 * Cria somente as tabelas das quais o modulo de candidato depende.
 * Nao remove tabelas nem dados existentes.
 */

BEGIN;

DO $$
BEGIN
    CREATE TYPE public.tipo_usuario AS ENUM (
        'Candidato',
        'Recrutador',
        'Administrador',
        'Empresa'
    );
EXCEPTION
    WHEN duplicate_object THEN NULL;
END;
$$;

DO $$
BEGIN
    CREATE TYPE public.porte_empresa AS ENUM (
        'MEI',
        'ME',
        'EPP',
        'Médio Porte',
        'Grande Porte'
    );
EXCEPTION
    WHEN duplicate_object THEN NULL;
END;
$$;

CREATE TABLE IF NOT EXISTS public.usuario (
    id_usuario UUID PRIMARY KEY
        REFERENCES auth.users(id) ON DELETE CASCADE,
    perfil_usuario public.tipo_usuario NOT NULL,
    data_registro TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ativo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS public.empresa (
    id_empresa INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_usuario UUID NOT NULL UNIQUE
        REFERENCES public.usuario(id_usuario) ON DELETE CASCADE,
    razao_social VARCHAR(255) NOT NULL,
    tipo_empresa VARCHAR(100) NOT NULL,
    porte public.porte_empresa NOT NULL
);

CREATE TABLE IF NOT EXISTS public.endereco (
    id_endereco INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    logradouro VARCHAR(150) NOT NULL,
    numero VARCHAR(10) NOT NULL,
    complemento VARCHAR(100),
    bairro VARCHAR(100) NOT NULL,
    cidade VARCHAR(100) NOT NULL,
    estado CHAR(2) NOT NULL,
    cep CHAR(9) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.recrutador (
    id_recrutador INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    cargo VARCHAR(100) NOT NULL,
    id_usuario UUID NOT NULL UNIQUE
        REFERENCES public.usuario(id_usuario) ON DELETE CASCADE,
    id_empresa INT NOT NULL
        REFERENCES public.empresa(id_empresa)
);

CREATE TABLE IF NOT EXISTS public.unidade (
    id_unidade INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    cnpj VARCHAR(18) NOT NULL UNIQUE,
    nome_fantasia VARCHAR(150) NOT NULL,
    tipo_estabelecimento VARCHAR(10) NOT NULL
        CHECK (tipo_estabelecimento IN ('Matriz', 'Filial')),
    id_empresa INT NOT NULL
        REFERENCES public.empresa(id_empresa),
    id_endereco INT NOT NULL
        REFERENCES public.endereco(id_endereco)
);

CREATE TABLE IF NOT EXISTS public.administrador (
    id_administrador INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    id_usuario UUID NOT NULL UNIQUE
        REFERENCES public.usuario(id_usuario) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.vaga (
    id_vaga INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    titulo_vaga VARCHAR(150) NOT NULL,
    descricao TEXT NOT NULL,
    tipo_contrato VARCHAR(50) NOT NULL,
    modalidade VARCHAR(30) NOT NULL
        CHECK (
            modalidade IN (
                'Presencial',
                'Hibrido',
                'Remoto',
                'Trabalho externo'
            )
        ),
    carga_horaria INT,
    requisito TEXT NOT NULL,
    data_abertura DATE NOT NULL,
    data_encerramento DATE NOT NULL,
    quantidade_vagas INT NOT NULL CHECK (quantidade_vagas > 0),
    remuneracao DECIMAL(10,2) NOT NULL,
    status_vaga VARCHAR(20) NOT NULL,
    data_atualizacao TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    data_registro TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    id_unidade INT NOT NULL
        REFERENCES public.unidade(id_unidade),
    id_recrutador INT NOT NULL
        REFERENCES public.recrutador(id_recrutador),
    CHECK (data_encerramento >= data_abertura)
);

CREATE OR REPLACE FUNCTION public.atualizar_data_modificacao()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.data_atualizacao = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_atualizar_vaga ON public.vaga;

CREATE TRIGGER trigger_atualizar_vaga
BEFORE UPDATE ON public.vaga
FOR EACH ROW
EXECUTE FUNCTION public.atualizar_data_modificacao();

COMMIT;
