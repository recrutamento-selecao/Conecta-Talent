
import {
    listarPorEmpresa,
    buscarPorId,
    criarEndereco,
    criarFilial,
    atualizarEndereco,
    atualizarFilial,
    excluirFilial,
    excluirEndereco
} from '../models/filialModel.js';

// Listar filiais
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

    const filial = await criarFilial({
        nome_fantasia: dados.nome_fantasia,
        cnpj: dados.cnpj,
        tipo_estabelecimento: 'Filial',
        id_empresa: Number(id_empresa),
        id_endereco: endereco.id_endereco
    });

    return { ...filial, endereco };
}

// Atualizar filial
export async function editarFilial(id_unidade, id_empresa, dados) {
    const filial = await buscarPorId(id_unidade, id_empresa);

    if (!filial) return null;

    const endereco = await atualizarEndereco(filial.id_endereco, {
        logradouro: dados.logradouro,
        numero: dados.numero,
        complemento: dados.complemento,
        bairro: dados.bairro,
        cidade: dados.cidade,
        estado: dados.uf,
        cep: dados.cep
    });

    const filialAtualizada = await atualizarFilial(id_unidade, id_empresa, {
        nome_fantasia: dados.nome_fantasia,
        cnpj: dados.cnpj
    });

    if (!filialAtualizada) return null;

    return { ...filialAtualizada, endereco };
}

// Excluir filial
export async function removerFilial(id_unidade, id_empresa) {
    const filial = await buscarPorId(id_unidade, id_empresa);

    if (!filial) return null;

    const resultado = await excluirFilial(id_unidade, id_empresa);

    if (!resultado || resultado.length === 0) return null;

    await excluirEndereco(filial.id_endereco);

    return resultado;
}
