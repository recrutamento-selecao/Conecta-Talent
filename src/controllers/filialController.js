
import { lerCorpo } from '../validators/filialValidator.js';

import {
    listarFiliais,
    cadastrarFilial,
    editarFilial,
    removerFilial
} from '../services/filialService.js';

// Formato do banco (snake_case) -> formato da tela (camelCase)
const paraApi = (linha) => ({
    id: linha.id_unidade,
    nomeFantasia: linha.nome_fantasia,
    cnpj: linha.cnpj,
    cep: linha.endereco?.cep ?? '',
    logradouro: linha.endereco?.logradouro ?? '',
    numero: linha.endereco?.numero ?? '',
    complemento: linha.endereco?.complemento ?? '',
    bairro: linha.endereco?.bairro ?? '',
    cidade: linha.endereco?.cidade ?? '',
    uf: linha.endereco?.estado ?? ''
});

// Tratamento de erros
function responderFalha(res, erro) {
    // 23505 = CNPJ já cadastrado
    if (erro?.code === '23505') {
        return res.status(409).json({
            error: 'Já existe uma filial cadastrada com este CNPJ.'
        });
    }

    console.error('Erro ao processar filial:', erro);

    return res.status(500).json({
        error: 'Erro interno ao processar a filial.'
    });
}

// Validar identificador
const lerId = (req) => {
    const id = Number(req.params.id);
    return Number.isInteger(id) && id > 0 ? id : null;
};

// GET - Listar filiais
export async function listar(req, res) {
    try {
        const dados = await listarFiliais(req.idEmpresa);

        return res.status(200).json(dados.map(paraApi));
    } catch (erro) {
        return responderFalha(res, erro);
    }
}

// POST - Criar filial
export async function criar(req, res) {
    const { dados, campos } = lerCorpo(req.body);

    if (Object.keys(campos).length) {
        return res.status(400).json({
            error: 'Dados inválidos.',
            campos
        });
    }

    try {
        const filial = await cadastrarFilial(dados, req.idEmpresa);

        return res.status(201).json(paraApi(filial));
    } catch (erro) {
        return responderFalha(res, erro);
    }
}

// PUT - Atualizar filial
export async function atualizar(req, res) {
    const id = lerId(req);

    if (!id) {
        return res.status(400).json({
            error: 'Identificador inválido.'
        });
    }

    const { dados, campos } = lerCorpo(req.body);

    if (Object.keys(campos).length) {
        return res.status(400).json({
            error: 'Dados inválidos.',
            campos
        });
    }

    try {
        const filial = await editarFilial(
            id,
            req.idEmpresa,
            dados
        );

        if (!filial) {
            return res.status(404).json({
                error: 'Filial não encontrada.'
            });
        }

        return res.status(200).json(paraApi(filial));
    } catch (erro) {
        return responderFalha(res, erro);
    }
}

// DELETE - Excluir filial
export async function excluir(req, res) {
    const id = lerId(req);

    if (!id) {
        return res.status(400).json({
            error: 'Identificador inválido.'
        });
    }

    try {
        const resultado = await removerFilial(id, req.idEmpresa);

        if (!resultado || resultado.length === 0) {
            return res.status(404).json({
                error: 'Filial não encontrada.'
            });
        }

        return res.status(204).end();
    } catch (erro) {
        return responderFalha(res, erro);
    }
}
