
import {
    listarPorEmpresa,
    buscarPorId,
    criarEndereco,
    criarFilial,
    atualizarFilial,
    excluirFilial,
    excluirEndereco,
    enderecoEmUso
} from '../models/unidadeModel.js';

// Listar filiais de uma empresa
export async function listarFiliais(id_empresa) {
    return await listarPorEmpresa(id_empresa);
}

// Cadastrar filial
export async function cadastrarFilial(dados, id_empresa) {
    const endereco = await criarEndereco({
        logradouro: dados.logradouro,
        numero: dados.numero,
        complemento: dados.complemento,
        bairro: dados.bairro,
        cidade: dados.cidade,
        estado: dados.uf,
        cep: dados.cep
    });

    try {
        const novaFilial = await criarFilial({
            nome_fantasia: dados.nome_fantasia,
            cnpj: dados.cnpj,
            tipo_estabelecimento: 'Filial',
            id_empresa: Number(id_empresa),
            id_endereco: endereco.id_endereco
        });

        return await buscarPorId(
            novaFilial.id_unidade,
            id_empresa
        );
    } catch (erro) {
        await excluirEndereco(endereco.id_endereco);
        throw erro;
    }
}

// Atualizar filial
export async function editarFilial(id_unidade, id_empresa, dados) {
    const filial = await buscarPorId(id_unidade, id_empresa);

    if (!filial) return null;

    const enderecoAntigo = filial.id_endereco;

    const novoEndereco = await criarEndereco({
        logradouro: dados.logradouro,
        numero: dados.numero,
        complemento: dados.complemento,
        bairro: dados.bairro,
        cidade: dados.cidade,
        estado: dados.uf,
        cep: dados.cep
    });

    try {
        const atualizada = await atualizarFilial(
            id_unidade,
            id_empresa,
            {
                nome_fantasia: dados.nome_fantasia,
                cnpj: dados.cnpj,
                id_endereco: novoEndereco.id_endereco
            }
        );

        if (!atualizada) {
            throw new Error('Não foi possível atualizar a filial.');
        }
    } catch (erro) {
        await excluirEndereco(novoEndereco.id_endereco);
        throw erro;
    }

    const enderecoUtilizado = await enderecoEmUso(enderecoAntigo);

    if (!enderecoUtilizado) {
        await excluirEndereco(enderecoAntigo);
    }

    return await buscarPorId(id_unidade, id_empresa);
}

// Excluir filial
export async function removerFilial(id_unidade, id_empresa) {
    const filial = await buscarPorId(id_unidade, id_empresa);

    if (!filial) return null;

    const resultado = await excluirFilial(id_unidade, id_empresa);

    if (!resultado || resultado.length === 0) {
        return null;
    }

    const enderecoUtilizado = await enderecoEmUso(filial.id_endereco);

    if (!enderecoUtilizado) {
        await excluirEndereco(filial.id_endereco);
    }

    return resultado;
}
