import * as empresaModel from '../models/empresaModel.js';

const PORTES_VALIDOS = new Set([
    'MEI',
    'ME',
    'EPP',
    'Médio Porte',
    'Grande Porte'
]);

function erroHttp(mensagem, status = 400) {
    const err = new Error(mensagem);
    err.status = status;
    return err;
}

function normalizarPorte(valor) {
    const limpo = String(valor ?? '').trim();
    if (PORTES_VALIDOS.has(limpo)) {
        return limpo;
    }

    const mapa = {
        mei: 'MEI',
        me: 'ME',
        epp: 'EPP',
        'medio porte': 'Médio Porte',
        'médio porte': 'Médio Porte',
        medio: 'Médio Porte',
        'grande porte': 'Grande Porte',
        grande: 'Grande Porte'
    };

    const encontrado = mapa[limpo.toLowerCase()];
    if (!encontrado) {
        throw erroHttp(
            "Porte inválido. Use: 'MEI', 'ME', 'EPP', 'Médio Porte' ou 'Grande Porte'."
        );
    }
    return encontrado;
}

function normalizarPayloadEmpresa(payload) {
    const razaoSocial = String(
        payload?.razao_social ?? payload?.razaoSocial ?? ''
    ).trim();
    const tipoEmpresa = String(
        payload?.tipo_empresa ?? payload?.tipoEmpresa ?? ''
    ).trim();
    const porte = normalizarPorte(payload?.porte);

    if (razaoSocial.length < 2 || razaoSocial.length > 255) {
        throw erroHttp('Informe uma razão social válida (entre 2 e 255 caracteres).');
    }
    if (tipoEmpresa.length < 2 || tipoEmpresa.length > 100) {
        throw erroHttp('Informe o tipo/setor da empresa (até 100 caracteres).');
    }

    return {
        razaoSocial,
        tipoEmpresa,
        porte
    };
}

export async function obterEmpresaDoUsuario(idUsuario) {
    if (!idUsuario) {
        throw erroHttp('Usuário não identificado.', 401);
    }
    return empresaModel.buscarPorUsuarioId(idUsuario);
}

export async function criarEmpresa(idUsuario, payload) {
    if (!idUsuario) {
        throw erroHttp('Usuário não identificado para cadastrar a empresa.', 401);
    }

    const usuario = await empresaModel.buscarUsuarioPorId(idUsuario);
    if (!usuario) {
        throw erroHttp('Usuário não encontrado na base.', 404);
    }
    if (usuario.ativo === false) {
        throw erroHttp('Usuário inativo não pode cadastrar empresa.', 403);
    }

    const existente = await empresaModel.buscarPorUsuarioId(idUsuario);
    if (existente) {
        throw erroHttp('Este usuário já possui uma empresa cadastrada.', 409);
    }

    const dados = normalizarPayloadEmpresa(payload);

    return empresaModel.criar({
        ...dados,
        idUsuario,
        garantirPerfilEmpresa: usuario.perfil_usuario !== 'Empresa'
    });
}

export async function atualizarEmpresa(idEmpresa, idUsuario, payload) {
    const idNum = Number(idEmpresa);
    if (!Number.isInteger(idNum) || idNum <= 0) {
        throw erroHttp('ID de empresa inválido.');
    }

    const atual = await empresaModel.buscarPorId(idNum);
    if (!atual) {
        throw erroHttp('Empresa não encontrada.', 404);
    }
    if (idUsuario && String(atual.id_usuario) !== String(idUsuario)) {
        throw erroHttp('Você não tem permissão para alterar esta empresa.', 403);
    }

    const dados = normalizarPayloadEmpresa(payload);
    return empresaModel.atualizar(idNum, dados);
}