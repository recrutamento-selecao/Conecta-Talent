import { lerCorpo } from '../testes/filialValidator.test.js';
import {
    listarFiliais,
    cadastrarFilial,
    editarFilial,
    removerFilial
} from '../services/unidadeService.js'; // ajuste aqui se o nome do arquivo for outro

const resolverIdEmpresa = (req) => {
    const bruto =
        req.idEmpresa ??
        req.empresa?.id_empresa ??
        req.empresa?.id ??
        req.usuario?.id_empresa ??
        null;

    const id = Number(bruto);
    return Number.isInteger(id) && id > 0 ? id : null;
};

// Formatar dados para a resposta da API
const paraApi = (linha) => {
    const endereco = Array.isArray(linha.endereco)
        ? linha.endereco[0]
        : linha.endereco;

    return {
        id: linha.id_unidade ?? linha.id,
        id_unidade: linha.id_unidade ?? linha.id,
        id_empresa: linha.id_empresa,
        id_endereco: linha.id_endereco ?? endereco?.id_endereco ?? null,
        nomeFantasia: linha.nome_fantasia ?? linha.nomeFantasia ?? '',
        cnpj: linha.cnpj ?? '',
        tipoEstabelecimento:
            linha.tipo_estabelecimento ?? linha.tipoEstabelecimento ?? 'Filial',
        cep: linha.cep ?? endereco?.cep ?? '',
        logradouro: linha.logradouro ?? endereco?.logradouro ?? '',
        numero: linha.numero ?? endereco?.numero ?? '',
        complemento: linha.complemento ?? endereco?.complemento ?? '',
        bairro: linha.bairro ?? endereco?.bairro ?? '',
        cidade: linha.cidade ?? endereco?.cidade ?? '',
        uf: linha.uf ?? linha.estado ?? endereco?.estado ?? ''
    };
};

// Tratar erros
function responderFalha(res, erro) {
    if (erro?.status) {
        return res.status(erro.status).json({
            error: erro.message
        });
    }

    if (erro?.code === '23505') {
        return res.status(409).json({
            error: 'Já existe uma filial cadastrada com este CNPJ.'
        });
    }

    if (erro?.code === '23503') {
        return res.status(400).json({
            error: 'Empresa ou endereço inválido.'
        });
    }

    if (erro?.code === '22P02' || erro?.code === '23514') {
        return res.status(400).json({
            error: 'Dados em formato inválido.'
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
        const idEmpresa = resolverIdEmpresa(req);

        if (!idEmpresa) {
            return res.status(400).json({
                error: 'Empresa não identificada na requisição.'
            });
        }

        const filiais = await listarUnidades(idEmpresa);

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
        const idEmpresa = resolverIdEmpresa(req);

        if (!idEmpresa) {
            return res.status(400).json({
                error: 'Empresa não identificada na requisição.'
            });
        }

        const { dados, campos } = lerCorpo(req.body);

        if (Object.keys(campos).length > 0) {
            return res.status(400).json({
                error: 'Dados inválidos.',
                campos
            });
        }

        const filial = await criarUnidade(idEmpresa, dados);

        return res.status(201).json(paraApi(filial));
    } catch (erro) {
        return responderFalha(res, erro);
    }
}

// Atualizar filial
export async function atualizar(req, res) {
    try {
        const idEmpresa = resolverIdEmpresa(req);

        if (!idEmpresa) {
            return res.status(400).json({
                error: 'Empresa não identificada na requisição.'
            });
        }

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

        const filial = await atualizarUnidade(id, idEmpresa, dados);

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
        const idEmpresa = resolverIdEmpresa(req);

        if (!idEmpresa) {
            return res.status(400).json({
                error: 'Empresa não identificada na requisição.'
            });
        }

        const id = lerId(req);

        if (!id) {
            return res.status(400).json({
                error: 'ID da filial inválido.'
            });
        }

        const resultado = await excluirUnidade(id, idEmpresa);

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