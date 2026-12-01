import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migration = await readFile(
  new URL('./db_cadastro_candidato.sql', import.meta.url),
  'utf8',
);
const routes = await readFile(
  new URL('../src/routes/candidatoRoutes.js', import.meta.url),
  'utf8',
);

const requiredStatements = [
  'CREATE OR REPLACE FUNCTION public.criar_candidato_apos_cadastro()',
  'AFTER INSERT ON auth.users',
  'INSERT INTO public.endereco',
  'INSERT INTO public.candidato',
  'INSERT INTO public.telefone',
  'INSERT INTO public.usuario_telefone',
  'ALTER COLUMN data_nascimento DROP NOT NULL',
];

for (const statement of requiredStatements) {
  assert.ok(
    migration.includes(statement),
    `A migração precisa conter: ${statement}`,
  );
}

const cadastroPublico = routes.indexOf("router.post('/cadastro'");
const autenticacaoObrigatoria = routes.indexOf('router.use(exigirAutenticacao)');
assert.ok(cadastroPublico >= 0, 'A rota publica de cadastro precisa existir.');
assert.ok(
  cadastroPublico < autenticacaoObrigatoria,
  'O cadastro deve acontecer antes da autenticacao obrigatoria.'
);
console.log('Backend de cadastro validado: rota, candidato, endereço e telefone.');
