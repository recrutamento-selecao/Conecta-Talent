import conn from '../config/database.js';

const TABELA_UNIDADE = 'unidade';
const COLUNA_ID = 'id_unidade';

function criarErroHttp(status, message) {
    const erro = new Error(message);
    erro.status = status;
    return erro;
}

function normalizarIdPositivo(valor, mensagemErro) {
    const id = Number(valor);
    if (!Number.isInteger(id) || id <= 0) {
        throw criarErroHttp(400, mensagemErro);
    }
    return id;
}

function montarPayloadCriacao(idEmpresa, dados = {}) {
    const cnpjLimpo = String(dados.cnpj ?? '').replace(/\D/g, '');
    const cepLimpo = String(dados.cep ?? '').replace(/\D/g, '');
    const ufLimpa = String(dados.uf ?? dados.estado ?? '')
        .trim()
        .toUpperCase();

    return {
        id_empresa: idEmpresa,
        nome_fantasia: String(dados.nomeFantasia ?? dados.nome_fantasia ?? '').trim(),
        cnpj: cnpjLimpo || String(dados.cnpj ?? '').trim(),
        tipo_estabelecimento: String(
            dados.tipoEstabelecimento ?? dados.tipo_estabelecimento ?? 'Filial'
        ).trim(),
        cep: cepLimpo || String(dados.cep ?? '').trim(),
        logradouro: String(dados.logradouro ?? '').trim(),
        numero: String(dados.numero ?? '').trim(),
        complemento: String(dados.complemento ?? '').trim(),
        bairro: String(dados.bairro ?? '').trim(),
        cidade: String(dados.cidade ?? '').trim(),
        uf: ufLimpa
    };
}

function montarPayloadAtualizacao(dados = {}) {
    const payload = {};

    if (dados.nomeFantasia !== undefined || dados.nome_fantasia !== undefined) {
        payload.nome_fantasia = String(dados.nomeFantasia ?? dados.nome_fantasia).trim();
    }

    if (dados.cnpj !== undefined) {
        const cnpjLimpo = String(dados.cnpj).replace(/\D/g, '');
        payload.cnpj = cnpjLimpo || String(dados.cnpj).trim();
    }

    if (
        dados.tipoEstabelecimento !== undefined ||
        dados.tipo_estabelecimento !== undefined
    ) {
        payload.tipo_estabelecimento = String(
            dados.tipoEstabelecimento ?? dados.tipo_estabelecimento
        ).trim();
    }

    if (dados.cep !== undefined) {
        const cepLimpo = String(dados.cep).replace(/\D/g, '');
        payload.cep = cepLimpo || String(dados.cep).trim();
    }

    if (dados.logradouro !== undefined) {
        payload.logradouro = String(dados.logradouro).trim();
    }

    if (dados.numero !== undefined) {
        payload.numero = String(dados.numero).trim();
    }

    if (dados.complemento !== undefined) {
        payload.complemento = String(dados.complemento).trim();
    }

    if (dados.bairro !== undefined) {
        payload.bairro = String(dados.bairro).trim();
    }

    if (dados.cidade !== undefined) {
        payload.cidade = String(dados.cidade).trim();
    }

    if (dados.uf !== undefined || dados.estado !== undefined) {
        payload.uf = String(dados.uf ?? dados.estado).trim().toUpperCase();
    }

    return payload;
}

export async function listarFiliais(idEmpresa) {
    const empresaId = normalizarIdPositivo(idEmpresa, 'Empresa não identificada.');

    const { data, error } = await conn
        .from(TABELA_UNIDADE)
        .select('*')
        .eq('id_empresa', empresaId)
        .order(COLUNA_ID, { ascending: true });

    if (error) {
        throw error;
    }

    return data ?? [];
}

export async function cadastrarFilial(idEmpresa, dados) {
    const empresaId = normalizarIdPositivo(idEmpresa, 'Empresa não identificada.');
    const payload = montarPayloadCriacao(empresaId, dados);

    const { data, error } = await conn
        .from(TABELA_UNIDADE)
        .insert(payload)
        .select('*')
        .single();

    if (error) {
        throw error;
    }

    return data;
}

export async function editarFilial(id, idEmpresa, dados) {
    const filialId = normalizarIdPositivo(id, 'ID da filial inválido.');
    const empresaId = normalizarIdPositivo(idEmpresa, 'Empresa não identificada.');
    const payload = montarPayloadAtualizacao(dados);

    if (Object.keys(payload).length === 0) {
        throw criarErroHttp(400, 'Nenhum campo válido informado para atualização.');
    }

    const { data, error } = await conn
        .from(TABELA_UNIDADE)
        .update(payload)
        .eq(COLUNA_ID, filialId)
        .eq('id_empresa', empresaId)
        .select('*')
        .maybeSingle();

    if (error) {
        throw error;
    }

    return data ?? null;
}

export async function removerFilial(id, idEmpresa) {
    const filialId = normalizarIdPositivo(id, 'ID da filial inválido.');
    const empresaId = normalizarIdPositivo(idEmpresa, 'Empresa não identificada.');

    const { data, error } = await conn
        .from(TABELA_UNIDADE)
        .delete()
        .eq(COLUNA_ID, filialId)
        .eq('id_empresa', empresaId)
        .select(COLUNA_ID)
        .maybeSingle();

    if (error) {
        throw error;
    }

    return data ?? null;
}