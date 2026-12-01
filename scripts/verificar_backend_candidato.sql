/* Execute depois de scripts/db_backend_candidato.sql. */

SELECT
    to_regprocedure('public.obter_perfil_candidato()') AS consulta_perfil,
    to_regprocedure('public.salvar_perfil_candidato(jsonb)') AS salva_perfil;

SELECT
    routine_name,
    security_type
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name IN (
      'obter_perfil_candidato',
      'salvar_perfil_candidato'
  )
ORDER BY routine_name;

SELECT
    routine_name,
    grantee,
    privilege_type
FROM information_schema.routine_privileges
WHERE specific_schema = 'public'
  AND routine_name IN (
      'obter_perfil_candidato',
      'salvar_perfil_candidato'
  )
ORDER BY routine_name, grantee;
