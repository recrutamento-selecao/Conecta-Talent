
import conn from '../config/database.js';

const TABELA = 'filial';

const COLUNAS = `
    id_filial,
    id_empresa,
    nome_fantasia,
    cnpj,
    cep,
    logradouro,
    numero,
    complemento,
    bairro,
    cidade,
    uf
`;

// Listar filiais de uma empresa
export async function listarPorEmpresa(id_empresa) {
    const { data, error } = await conn
        .from(TABELA)
        .select(COLUNAS)
        .eq('id_empresa', Number(id_empresa))
        .order('nome_fantasia', { ascending: true });

    if (error) throw error;
    return data;
}

// Buscar filial por ID e empresa
export async function buscarPorId(id_filial, id_empresa) {
    const { data, error } = await conn
        .from(TABELA)
        .select(COLUNAS)
        .eq('id_filial', Number(id_filial))
        .eq('id_empresa', Number(id_empresa))
        .maybeSingle();

    if (error) throw error;
    return data;
}

// Criar filial
export async function criarFilial(dados) {
    const { data, error } = await conn
        .from(TABELA)
        .insert(dados)
        .select(COLUNAS)
        .single();

    if (error) throw error;
    return data;
}

// Atualizar filial
export async function atualizarFilial(id_filial, id_empresa, dados) {
    const { data, error } = await conn
        .from(TABELA)
        .update(dados)
        .eq('id_filial', Number(id_filial))
        .eq('id_empresa', Number(id_empresa))
        .select(COLUNAS)
        .maybeSingle();

    if (error) throw error;
    return data;
}

// Excluir filial
export async function excluirFilial(id_filial, id_empresa) {
    const { data, error } = await conn
        .from(TABELA)
        .delete()
        .eq('id_filial', Number(id_filial))
        .eq('id_empresa', Number(id_empresa))
        .select('id_filial');

    if (error) throw error;
    return data;
}
