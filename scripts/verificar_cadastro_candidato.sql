SELECT
    to_regprocedure('public.criar_candidato_apos_cadastro()') IS NOT NULL AS funcao_criada,
    EXISTS (
        SELECT 1
        FROM pg_trigger
        WHERE tgname = 'trigger_criar_candidato_apos_cadastro'
          AND NOT tgisinternal
    ) AS trigger_criado,
    (
        SELECT is_nullable = 'YES'
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'candidato'
          AND column_name = 'data_nascimento'
    ) AS nascimento_pode_ser_completado_depois;