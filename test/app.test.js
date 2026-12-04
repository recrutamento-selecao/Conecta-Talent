import test from 'node:test';
import assert from 'node:assert/strict';
import { criarApp } from '../server.js';
import { lerCorpo } from '../src/validators/filialValidator.js';
import { normalizarCadastroCandidato } from '../src/services/candidatoPayload.js';

async function comServidor(callback) {
  const server = criarApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  try {
    const { port } = server.address();
    await callback(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test('health check informa o estado da aplicação', () => comServidor(async (base) => {
  const response = await fetch(`${base}/api/health`);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).status, 'ok');
}));

test('SPA responde com index para uma rota de navegação', () => comServidor(async (base) => {
  const response = await fetch(`${base}/qualquer-rota`);
  assert.equal(response.status, 200);
  assert.match(await response.text(), /<div id="app"><\/div>/);
}));

test('API desconhecida retorna JSON 404', () => comServidor(async (base) => {
  const response = await fetch(`${base}/api/inexistente`);
  assert.equal(response.status, 404);
  assert.equal((await response.json()).erro, 'Rota não encontrada.');
}));

test('valida filial e cadastro sem serviço externo', () => {
  const { campos } = lerCorpo({ nomeFantasia: 'Centro', cnpj: '11222333000181', cep: '18010000', logradouro: 'Rua A', numero: '1', bairro: 'Centro', cidade: 'Sorocaba', uf: 'SP' });
  assert.deepEqual(campos, {});
  const cadastro = normalizarCadastroCandidato({ nome: 'Pessoa Teste', email: 'pessoa@example.com', cpf: '12345678901', telefone: '15999999999', senha: 'senha-segura', confirmarSenha: 'senha-segura', aceitouTermos: true, endereco: { cep: '18010000', logradouro: 'Rua A', numero: '1', bairro: 'Centro', cidade: 'Sorocaba', estado: 'SP' } });
  assert.equal(cadastro.email, 'pessoa@example.com');
  assert.equal(cadastro.metadados.perfil_usuario, 'Candidato');
});
