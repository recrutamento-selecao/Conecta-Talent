import * as unidadeModel from '../models/unidadeModel.js';
 
function criarErroHttp(status, mensagem, codigo) {
  const erro = new Error(mensagem);
  erro.status = status;
  erro.codigo = codigo;
  return erro;
}
 
function validarCamposObrigatorios(dados = {}) {
  const nomeFantasia = String(dados.nome_fantasia ?? dados.nomeFantasia ?? '').trim();
  if (!nomeFantasia) {
    throw criarErroHttp(400, 'Informe o nome fantasia da unidade.', 'DADOS_INVALIDOS');
  }
}
 
export async function listar(idEmpresa) {
  if (!idEmpresa) {
    throw criarErroHttp(400, 'Empresa não identificada.', 'EMPRESA_NAO_IDENTIFICADA');
  }
  return unidadeModel.listarPorEmpresa(idEmpresa);
}
 
export async function buscarPorId(id, idEmpresa) {
  const unidade = await unidadeModel.buscarPorId(id, idEmpresa);
  if (!unidade) {
    throw criarErroHttp(404, 'Unidade não encontrada.', 'UNIDADE_NAO_ENCONTRADA');
  }
  return unidade;
}
 
export async function criar(dados, idEmpresa) {
  validarCamposObrigatorios(dados);
  if (!idEmpresa) {
    throw criarErroHttp(400, 'Empresa não identificada.', 'EMPRESA_NAO_IDENTIFICADA');
  }
  return unidadeModel.criar(dados, idEmpresa);
}
 
export async function editar(id, dados, idEmpresa) {
  validarCamposObrigatorios(dados);
  const unidade = await unidadeModel.editar(id, dados, idEmpresa);
  if (!unidade) {
    throw criarErroHttp(404, 'Unidade não encontrada.', 'UNIDADE_NAO_ENCONTRADA');
  }
  return unidade;
}
 
export async function remover(id, idEmpresa) {
  const removida = await unidadeModel.remover(id, idEmpresa);
  if (!removida) {
    throw criarErroHttp(404, 'Unidade não encontrada.', 'UNIDADE_NAO_ENCONTRADA');
  }
  return removida;
}