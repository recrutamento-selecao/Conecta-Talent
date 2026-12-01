import assert from 'node:assert/strict';
import {
  normalizarCadastroCandidato,
  normalizarPerfilCandidato
} from '../src/services/candidatoPayload.js';

const payload = {
  nome: '  Thiago Aquino  ',
  cpf: '12345678901',
  rg: '12.345.678-9',
  dataNascimento: '2000-01-20',
  genero: 'Masculino',
  estadoCivil: 'Solteiro(a)',
  email: 'thiago@example.com',
  celular: '(15) 98123-4567',
  telefone: '(15) 3234-5678',
  linkedin: 'https://linkedin.com/in/thiago',
  portfolio: '',
  endereco: {
    cep: '18000-000',
    logradouro: 'Rua das Flores',
    numero: '10',
    complemento: '',
    bairro: 'Centro',
    cidade: 'Sorocaba',
    estado: 'sp'
  }
};

const perfil = normalizarPerfilCandidato(payload, 'thiago@example.com');

assert.equal(perfil.nome, 'Thiago Aquino');
assert.equal(perfil.cpf, '123.456.789-01');
assert.equal(perfil.celular, '15981234567');
assert.equal(perfil.telefone, '1532345678');
assert.equal(perfil.endereco.cep, '18000-000');
assert.equal(perfil.endereco.estado, 'SP');
assert.equal(perfil.endereco.complemento, null);

assert.throws(
  () => normalizarPerfilCandidato({ ...payload, cpf: '123' }, payload.email),
  /CPF/
);
assert.throws(
  () => normalizarPerfilCandidato({ ...payload, celular: '1234' }, payload.email),
  /telefone/
);
assert.throws(
  () => normalizarPerfilCandidato(payload, 'outra-conta@example.com'),
  /mesmo da conta/
);

const cadastro = normalizarCadastroCandidato({
  nomeCompleto: 'Joao da Silva',
  email: 'joaosilva125@gmail.com',
  cpf: '122.344.578-56',
  telefone: '+55 17 99875-7521',
  senha: 'jo125@758157',
  confirmarSenha: 'jo125@758157',
  aceitouTermos: true,
  endereco: {
    cep: '18000-001',
    logradouro: 'Rua das Flores',
    numero: '123',
    complemento: 'Apt. 101, bloco A',
    bairro: 'Centro',
    cidade: 'Sorocaba',
    estado: 'Sao Paulo'
  }
});

assert.equal(cadastro.email, 'joaosilva125@gmail.com');
assert.equal(cadastro.metadados.nome, 'Joao da Silva');
assert.equal(cadastro.metadados.telefone, '17998757521');
assert.equal(cadastro.metadados.endereco.estado, 'SP');
assert.equal(cadastro.metadados.endereco.cep, '18000-001');
assert.equal(cadastro.metadados.aceitou_termos, true);
assert.equal(cadastro.metadados.perfil_usuario, 'Candidato');
assert.equal('senha' in cadastro.metadados, false);

assert.throws(
  () => normalizarCadastroCandidato({ ...cadastro, senha: '123' }),
  /senha/
);
assert.throws(
  () => normalizarCadastroCandidato({
    nome: 'Joao da Silva',
    email: 'joao@example.com',
    cpf: '12234457856',
    telefone: '17998757521',
    senha: 'senha-segura',
    confirmarSenha: 'senha-diferente',
    aceitouTermos: true,
    endereco: cadastro.metadados.endereco
  }),
  /nao confere/
);

console.log('Validacao do backend concluida: cadastro, perfil, CPF, CEP, telefone e e-mail.');
