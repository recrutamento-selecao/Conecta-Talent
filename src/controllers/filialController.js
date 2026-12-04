import conn from '../config/database.js';
import { lerCorpo } from '../validators/filialValidator.js';

const TABELA = 'filial';
const COLUNAS = 'id_filial, nome_fantasia, cnpj, cep, logradouro, numero, complemento, bairro, cidade, uf';

// Formato do banco (snake_case) -> formato da tela (camelCase)
const paraApi = (linha) => ({
    id: linha.id_filial,
    nomeFantasia: linha.nome_fantasia,
    cnpj: linha.cnpj,
    cep: linha.cep,
    logradouro: linha.logradouro,
    numero: linha.numero,
    complemento: linha.complemento ?? '',
    bairro: linha.bairro,
    cidade: linha.cidade,
    uf: linha.uf
});

function responderFalha(res, erro) {
    // 23505 = violação de unicidade (CNPJ já cadastrado)
    if (erro?.code === '23505') {
        return res.status(409).json({ error: 'Já existe uma filial cadastrada com este CNPJ.' });
    }
    console.error('Erro ao processar filial:', erro);
    return res.status(500).json({ error: 'Erro interno ao processar a filial.' });
}

const lerId = (req) => {
    const id = Number(req.params.id);
    return Number.isInteger(id) && id > 0 ? id : null;
};

// GET /filiais
export async function listar(req, res) {
    try {
        const { data, error } = await conn
            .from(TABELA)
            .select(COLUNAS)
            .eq('id_empresa', req.idEmpresa)
            .order('nome_fantasia', { ascending: true });

        if (error) return responderFalha(res, error);
        return res.status(200).json(data.map(paraApi));
    } catch (erro) {
        return responderFalha(res, erro);
    }
}

// POST /filiais
export async function criar(req, res) {
    const { dados, campos } = lerCorpo(req.body);
    if (Object.keys(campos).length) {
        return res.status(400).json({ error: 'Dados inválidos.', campos });
    }

    try {
        const { data, error } = await conn
            .from(TABELA)
            .insert({ ...dados, id_empresa: req.idEmpresa })
            .select(COLUNAS)
            .single();

        if (error) return responderFalha(res, error);
        return res.status(201).json(paraApi(data));
    } catch (erro) {
        return responderFalha(res, erro);
    }
}

// PUT /filiais/:id
export async function atualizar(req, res) {
    const id = lerId(req);
    if (!id) return res.status(400).json({ error: 'Identificador inválido.' });

    const { dados, campos } = lerCorpo(req.body);
    if (Object.keys(campos).length) {
        return res.status(400).json({ error: 'Dados inválidos.', campos });
    }

    try {
        // O filtro por id_empresa impede alterar filial de outra empresa
        const { data, error } = await conn
            .from(TABELA)
            .update(dados)
            .eq('id_filial', id)
            .eq('id_empresa', req.idEmpresa)
            .select(COLUNAS)
            .maybeSingle();

        if (error) return responderFalha(res, error);
        if (!data) return res.status(404).json({ error: 'Filial não encontrada.' });
        return res.status(200).json(paraApi(data));
    } catch (erro) {
        return responderFalha(res, erro);
    }
}

// DELETE /filiais/:id
export async function excluir(req, res) {
    const id = lerId(req);
    if (!id) return res.status(400).json({ error: 'Identificador inválido.' });

    try {
        const { data, error } = await conn
            .from(TABELA)
            .delete()
            .eq('id_filial', id)
            .eq('id_empresa', req.idEmpresa)
            .select('id_filial');

        if (error) return responderFalha(res, error);
        if (!data || data.length === 0) return res.status(404).json({ error: 'Filial não encontrada.' });
        return res.status(204).end();
    } catch (erro) {
        return responderFalha(res, erro);
    }
}