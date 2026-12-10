
import { lerCorpo } from '../validators/filialValidator.js';

import {
    listarFiliais,
    cadastrarFilial,
    editarFilial,
    removerFilial
} from '../services/unidadeService.js';

// Formatar dados para a resposta da API
const paraApi = (linha) => {
    const endereco = Array.isArray(linha.endereco)
        ? linha.endereco[0]
        : linha.endereco;

    return {
        id: linha.id_unidade,
        nomeFantasia: linha.nome_fantasia,
        cnpj: linha.cnpj,
        cep: endereco?.cep ?? '',
        logradouro: endereco?.logradouro ?? '',
        numero: endereco?.numero ?? '',
        complemento: endereco?.complemento ?? '',
        bairro: endereco?.bairro ?? '',
        cidade: endereco?.cidade ?? '',
        uf: endereco?.estado ?? ''
    };
};

// Tratar erros
function responderFalha(res, erro) {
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

// Validar ID recebido pela rota
const lerId = (req) => {
    const id = Number(req.params.id);

    return Number.isInteger(id) && id > 0 ? id : null;
};

// Listar filiais
export async function listar(req, res) {
    try {
        const filiais = await listarFiliais(req.idEmpresa);

        return res.status(200).json(
            filiais.map(paraApi)
        );
    } catch (erro) {
        return responderFalha(res, erro);
    }
}

// Cadastrar filial
export async function criar(req, res) {
    try {
        const { dados, campos } = lerCorpo(req.body);

        if (Object.keys(campos).length > 0) {
            return res.status(400).json({
                error: 'Dados inválidos.',
                campos
            });
        }

        const filial = await cadastrarFilial(
            dados,
            req.idEmpresa
        );

        return res.status(201).json(paraApi(filial));
    } catch (erro) {
        return responderFalha(res, erro);
    }
}

// Atualizar filial
export async function atualizar(req, res) {
    try {
        const id = lerId(req);

        if (!id) {
            return res.status(400).json({
                error: 'ID da filial inválido.'
            });
        }

        const { dados, campos } = lerCorpo(req.body);

        if (Object.keys(campos).length > 0) {
            return res.status(400).json({
                error: 'Dados inválidos.',
                campos
            });
        }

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

// Excluir filial
export async function excluir(req, res) {
    try {
        const id = lerId(req);

        if (!id) {
            return res.status(400).json({
                error: 'ID da filial inválido.'
            });
        }

        const resultado = await removerFilial(
            id,
            req.idEmpresa
        );

        if (!resultado) {
            return res.status(404).json({
                error: 'Filial não encontrada.'
            });
        }

        return res.status(204).send();
    } catch (erro) {
        return responderFalha(res, erro);
    }
}
