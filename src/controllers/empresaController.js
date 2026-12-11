import * as empresaService from '../services/empresaService.js';

function obterIdUsuario(req) {
    return (
        req.usuario?.id_usuario ??
        req.empresa?.id_usuario ??
        req.user?.id_usuario ??
        req.user?.id ??
        req.body?.id_usuario ??
        null
    );
}

function responderErro(res, next, err) {
    if (err?.status) {
        return res.status(err.status).json({ mensagem: err.message });
    }
    if (err?.code === '23505') {
        return res.status(409).json({ mensagem: 'Já existe uma empresa cadastrada para este usuário.' });
    }
    if (err?.code === '22P02') {
        return res.status(400).json({ mensagem: 'Formato de identificador ou enum inválido.' });
    }
    return next(err);
}

export async function minhaEmpresa(req, res, next) {
    try {
        const idUsuario = obterIdUsuario(req);
        const empresa = await empresaService.obterEmpresaDoUsuario(idUsuario);
        if (!empresa) {
            return res.status(404).json({ mensagem: 'Empresa ainda não cadastrada para este usuário.' });
        }
        return res.status(200).json(empresa);
    } catch (err) {
        return responderErro(res, next, err);
    }
}

export async function criar(req, res, next) {
    try {
        const idUsuario = obterIdUsuario(req);
        const empresa = await empresaService.criarEmpresa(idUsuario, req.body);
        return res.status(201).json(empresa);
    } catch (err) {
        return responderErro(res, next, err);
    }
}

export async function atualizar(req, res, next) {
    try {
        const idUsuario = obterIdUsuario(req);
        const idEmpresa = req.params.id ?? req.empresa?.id_empresa;
        const empresa = await empresaService.atualizarEmpresa(idEmpresa, idUsuario, req.body);
        return res.status(200).json(empresa);
    } catch (err) {
        return responderErro(res, next, err);
    }
}