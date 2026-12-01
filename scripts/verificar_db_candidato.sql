/* Execute no SQL Editor depois de scripts/db_candidato.sql. */

DO $$
DECLARE
    tabelas_esperadas TEXT[] := ARRAY[
        'candidato',
        'telefone',
        'usuario_telefone',
        'curriculo',
        'formacao',
        'experiencia_profissional',
        'habilidade',
        'certificado',
        'idioma',
        'candidatura',
        'vaga_favorita'
    ];
    tabela TEXT;
BEGIN
    FOREACH tabela IN ARRAY tabelas_esperadas
    LOOP
        IF to_regclass('public.' || tabela) IS NULL THEN
            RAISE EXCEPTION 'Tabela ausente: public.%', tabela;
        END IF;
    END LOOP;

    IF NOT EXISTS (
        SELECT 1
        FROM storage.buckets
        WHERE id = 'curriculos'
          AND public = FALSE
    ) THEN
        RAISE EXCEPTION 'Bucket privado curriculos nao encontrado.';
    END IF;

    RAISE NOTICE 'Estrutura do candidato criada com sucesso.';
END;
$$;

SELECT
    tablename AS tabela,
    rowsecurity AS rls_ativo
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
      'candidato',
      'telefone',
      'usuario_telefone',
      'curriculo',
      'formacao',
      'experiencia_profissional',
      'habilidade',
      'certificado',
      'idioma',
      'candidatura',
      'vaga_favorita'
  )
ORDER BY tablename;

SELECT
    tablename AS tabela,
    policyname AS politica,
    cmd AS operacao
FROM pg_policies
WHERE schemaname IN ('public', 'storage')
  AND (
      tablename IN (
          'candidato',
          'telefone',
          'usuario_telefone',
          'curriculo',
          'formacao',
          'experiencia_profissional',
          'habilidade',
          'certificado',
          'idioma',
          'candidatura',
          'vaga_favorita'
      )
      OR (schemaname = 'storage' AND tablename = 'objects')
  )
ORDER BY schemaname, tablename, policyname;
