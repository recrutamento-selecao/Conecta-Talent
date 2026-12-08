
import {
    listarPorEmpresa,
    buscarPorId,
    criarFilial,
    atualizarFilial,
    excluirFilial
} from '../models/filialModel.js';

// Listar filiais
export async function listarFiliais(id_empresa) {
    return await listarPorEmpresa(id_empresa);
}

// Cadastrar filial
export async function cadastrarFilial(dados, id_empresa) {
    return await criarFilial({
        ...dados,
        id_empresa: Number(id_empresa)
    });
}

// Atualizar filial
export async function editarFilial(id_filial, id_empresa, dados) {
    const filial = await buscarPorId(id_filial, id_empresa);

    if (!filial) return null;

    return await atualizarFilial(id_filial, id_empresa, dados);
}

// Excluir filial
export async function removerFilial(id_filial, id_empresa) {
    const filial = await buscarPorId(id_filial, id_empresa);

    if (!filial) return null;

    return await excluirFilial(id_filial, id_empresa);
}
