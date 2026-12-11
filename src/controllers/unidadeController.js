import * as unidadeService from '../services/unidadeService.js';
 
function obterIdEmpresa(req) {
  const usuario = req.usuario || req.user || req.auth || {};
  return (
    usuario.id_empresa ??
    usuario.idEmpresa ??
    usuario.empresa_id ??
    usuario.empresa?.id_empresa ??
    null
  );
}
 
function responderErro(res, erro) {
  const status = erro.status || 500;
  const codigo = erro.codigo || 'ERRO_INTERNO';
 
  if (status >= 500) console.error('[unidade] erro:', erro);
 
  return res.status(status).json({
    mensagem: status >= 500 ? 'Erro interno ao processar a requisição.' : erro.message,
    codigo,
  });
}
 
export async function listar(req, res) {
  try {
    const unidades = await unidadeService.listar(obterIdEmpresa(req));
    return res.status(200).json(unidades);
  } catch (erro) {
    return responderErro(res, erro);
  }
}
 
export async function buscarPorId(req, res) {
  try {
    const unidade = await unidadeService.buscarPorId(req.params.id, obterIdEmpresa(req));
    return res.status(200).json(unidade);
  } catch (erro) {
    return responderErro(res, erro);
  }
}
 
export async function criar(req, res) {
  try {
    const unidade = await unidadeService.criar(req.body, obterIdEmpresa(req));
    return res.status(201).json(unidade);
  } catch (erro) {
    return responderErro(res, erro);
  }
}
 
export async function editar(req, res) {
  try {
    const unidade = await unidadeService.editar(req.params.id, req.body, obterIdEmpresa(req));
    return res.status(200).json(unidade);
  } catch (erro) {
    return responderErro(res, erro);
  }
}
 
export async function remover(req, res) {
  try {
    const removida = await unidadeService.remover(req.params.id, obterIdEmpresa(req));
    return res.status(200).json({ mensagem: 'Unidade removida com sucesso.', unidade: removida });
  } catch (erro) {
    return responderErro(res, erro);
  }
}