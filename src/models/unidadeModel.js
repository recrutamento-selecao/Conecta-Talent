
import conn from '../config/database.js';

const TABELA_UNIDADE = 'unidade';
const TABELA_ENDERECO = 'endereco';

// Colunas utilizadas na consulta
const COLUNAS_UNIDADE = `
    id_unidade,
    id_empresa,
    nome_fantasia,
    cnpj,
    tipo_estabelecimento,
    id_endereco
`;

const COLUNAS_ENDERECO = `
    id_endereco,
    logradouro,
    numero,
    complemento,
    bairro,
    cidade,
    estado,
    cep
`;

// Listar filiais de uma empresa
export async function listarPorEmpresa(id_empresa) {
    const { data, error } = await conn
        .from(TABELA_UNIDADE)
        .select(`
            ${COLUNAS_UNIDADE},
            endereco:${TABELA_ENDERECO}(${COLUNAS_ENDERECO})
        `)
        .eq('id_empresa', Number(id_empresa))
        .eq('tipo_estabelecimento', 'Filial')
        .order('nome_fantasia', { ascending: true });

    if (error) throw error;
    return data;
}

// Buscar filial por ID e empresa
export async function buscarPorId(id_unidade, id_empresa) {
    const { data, error } = await conn
        .from(TABELA_UNIDADE)
        .select(`
            ${COLUNAS_UNIDADE},
            endereco:${TABELA_ENDERECO}(${COLUNAS_ENDERECO})
        `)
        .eq('id_unidade', Number(id_unidade))
        .eq('id_empresa', Number(id_empresa))
        .eq('tipo_estabelecimento', 'Filial')
        .maybeSingle();

    if (error) throw error;
    return data;
}

// Criar endereço
export async function criarEndereco(dados) {
    const { data, error } = await conn
        .from(TABELA_ENDERECO)
        .insert(dados)
        .select(COLUNAS_ENDERECO)
        .single();

    if (error) throw error;
    return data;
}

// Criar filial
export async function criarFilial(dados) {
    const { data, error } = await conn
        .from(TABELA_UNIDADE)
        .insert(dados)
        .select(COLUNAS_UNIDADE)
        .single();

    if (error) throw error;
    return data;
}

// Atualizar endereço
export async function atualizarEndereco(id_endereco, dados) {
    const { data, error } = await conn
        .from(TABELA_ENDERECO)
        .update(dados)
        .eq('id_endereco', Number(id_endereco))
        .select(COLUNAS_ENDERECO)
        .maybeSingle();

    if (error) throw error;
    return data;
}

// Atualizar filial
export async function atualizarFilial(id_unidade, id_empresa, dados) {
    const { data, error } = await conn
        .from(TABELA_UNIDADE)
        .update(dados)
        .eq('id_unidade', Number(id_unidade))
        .eq('id_empresa', Number(id_empresa))
        .eq('tipo_estabelecimento', 'Filial')
        .select(COLUNAS_UNIDADE)
        .maybeSingle();

    if (error) throw error;
    return data;
}

// Excluir filial
export async function excluirFilial(id_unidade, id_empresa) {
    const { data, error } = await conn
        .from(TABELA_UNIDADE)
        .delete()
        .eq('id_unidade', Number(id_unidade))
        .eq('id_empresa', Number(id_empresa))
        .eq('tipo_estabelecimento', 'Filial')
        .select('id_unidade, id_endereco');

    if (error) throw error;
    return data;
}

// Excluir endereço
export async function excluirEndereco(id_endereco) {
    const { data, error } = await conn
        .from(TABELA_ENDERECO)
        .delete()
        .eq('id_endereco', Number(id_endereco))
        .select('id_endereco');

    if (error) throw error;
    return data;
}

export async function enderecoEmUso(id_endereco) {
    const { data, error } = await conn
        .from(TABELA_UNIDADE)
        .select('id_unidade')
        .eq('id_endereco', Number(id_endereco));

    if (error) throw error;

    return data.length > 0;
}