import conn from '../config/database.js';
 
const TABELA_UNIDADE = 'unidade';
const TABELA_ENDERECO = 'endereco';
 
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
 
const SELECT_UNIDADE_COM_ENDERECO = `
  ${COLUNAS_UNIDADE},
  endereco:${TABELA_ENDERECO}(${COLUNAS_ENDERECO})
`;
 
// ---------- Helpers ----------
 
function normalizarId(valor) {
  const n = Number(valor);
  return Number.isInteger(n) && n > 0 ? n : null;
}
 
function apenasDigitos(valor) {
  return String(valor ?? '').replace(/\D/g, '');
}
 
function formatarCnpj(valor) {
  const d = apenasDigitos(valor);
  if (d.length !== 14) return valor ?? null;
  return d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
}
 
function normalizarCep(valor) {
  const d = apenasDigitos(valor);
  if (d.length !== 8) return valor ?? null;
  return d.replace(/^(\d{5})(\d{3})$/, '$1-$2');
}
 
function limparObjeto(obj) {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined)
  );
}
 
// ---------- Leitura ----------
 
export async function listarPorEmpresa(id_empresa) {
  const idEmpresa = normalizarId(id_empresa);
  if (!idEmpresa) return [];
 
  const { data, error } = await conn
    .from(TABELA_UNIDADE)
    .select(SELECT_UNIDADE_COM_ENDERECO)
    .eq('id_empresa', idEmpresa)
    .eq('tipo_estabelecimento', 'Filial')
    .order('nome_fantasia', { ascending: true });
 
  if (error) throw error;
  return data ?? [];
}
 
export async function buscarPorId(id_unidade, id_empresa) {
  const idUnidade = normalizarId(id_unidade);
  const idEmpresa = normalizarId(id_empresa);
  if (!idUnidade || !idEmpresa) return null;
 
  const { data, error } = await conn
    .from(TABELA_UNIDADE)
    .select(SELECT_UNIDADE_COM_ENDERECO)
    .eq('id_unidade', idUnidade)
    .eq('id_empresa', idEmpresa)
    .eq('tipo_estabelecimento', 'Filial')
    .maybeSingle();
 
  if (error) throw error;
  return data ?? null;
}
 
// ---------- Endereço ----------
 
export async function criarEndereco(dados) {
  const payload = limparObjeto({
    logradouro: dados.logradouro,
    numero: dados.numero,
    complemento: dados.complemento ?? null,
    bairro: dados.bairro,
    cidade: dados.cidade,
    estado: dados.estado,
    cep: normalizarCep(dados.cep),
  });
 
  const { data, error } = await conn
    .from(TABELA_ENDERECO)
    .insert(payload)
    .select(COLUNAS_ENDERECO)
    .single();
 
  if (error) throw error;
  return data;
}
 
export async function atualizarEndereco(id_endereco, dados) {
  const idEndereco = normalizarId(id_endereco);
  if (!idEndereco) return null;
 
  const payload = limparObjeto({
    logradouro: dados.logradouro,
    numero: dados.numero,
    complemento: dados.complemento,
    bairro: dados.bairro,
    cidade: dados.cidade,
    estado: dados.estado,
    cep: dados.cep !== undefined ? normalizarCep(dados.cep) : undefined,
  });
 
  if (Object.keys(payload).length === 0) return null;
 
  const { data, error } = await conn
    .from(TABELA_ENDERECO)
    .update(payload)
    .eq('id_endereco', idEndereco)
    .select(COLUNAS_ENDERECO)
    .maybeSingle();
 
  if (error) throw error;
  return data ?? null;
}
 
export async function excluirEndereco(id_endereco) {
  const idEndereco = normalizarId(id_endereco);
  if (!idEndereco) return null;
 
  const { data, error } = await conn
    .from(TABELA_ENDERECO)
    .delete()
    .eq('id_endereco', idEndereco)
    .select('id_endereco');
 
  if (error) throw error;
  return data?.[0] ?? null;
}
 
export async function enderecoEmUso(id_endereco) {
  const idEndereco = normalizarId(id_endereco);
  if (!idEndereco) return false;
 
  const { data, error } = await conn
    .from(TABELA_UNIDADE)
    .select('id_unidade')
    .eq('id_endereco', idEndereco);
 
  if (error) throw error;
  return Array.isArray(data) && data.length > 0;
}
 
// ---------- Filial ----------
 
export async function criarFilial(dados) {
  const payload = limparObjeto({
    id_empresa: normalizarId(dados.id_empresa),
    id_endereco: normalizarId(dados.id_endereco),
    nome_fantasia: String(dados.nome_fantasia ?? '').trim(),
    cnpj: formatarCnpj(dados.cnpj),
    tipo_estabelecimento: dados.tipo_estabelecimento ?? 'Filial',
  });
 
  const { data, error } = await conn
    .from(TABELA_UNIDADE)
    .insert(payload)
    .select(COLUNAS_UNIDADE)
    .single();
 
  if (error) throw error;
  return data;
}
 
export async function atualizarFilial(id_unidade, id_empresa, dados) {
  const idUnidade = normalizarId(id_unidade);
  const idEmpresa = normalizarId(id_empresa);
  if (!idUnidade || !idEmpresa) return null;
 
  const payload = limparObjeto({
    nome_fantasia:
      dados.nome_fantasia !== undefined
        ? String(dados.nome_fantasia).trim()
        : undefined,
    cnpj: dados.cnpj !== undefined ? formatarCnpj(dados.cnpj) : undefined,
    id_endereco:
      dados.id_endereco !== undefined ? normalizarId(dados.id_endereco) : undefined,
  });
 
  if (Object.keys(payload).length === 0) return null;
 
  const { data, error } = await conn
    .from(TABELA_UNIDADE)
    .update(payload)
    .eq('id_unidade', idUnidade)
    .eq('id_empresa', idEmpresa)
    .eq('tipo_estabelecimento', 'Filial')
    .select(COLUNAS_UNIDADE)
    .maybeSingle();
 
  if (error) throw error;
  return data ?? null;
}
 
export async function excluirFilial(id_unidade, id_empresa) {
  const idUnidade = normalizarId(id_unidade);
  const idEmpresa = normalizarId(id_empresa);
  if (!idUnidade || !idEmpresa) return null;
 
  const { data, error } = await conn
    .from(TABELA_UNIDADE)
    .delete()
    .eq('id_unidade', idUnidade)
    .eq('id_empresa', idEmpresa)
    .eq('tipo_estabelecimento', 'Filial')
    .select('id_unidade, id_endereco');
 
  if (error) throw error;
  return data?.[0] ?? null;
}
 
// ---------- Compostos (usados pelo service) ----------
 
export async function criar(dados, id_empresa) {
  const idEmpresa = normalizarId(id_empresa);
  if (!idEmpresa) throw new Error('id_empresa inválido');
 
  const endereco = await criarEndereco(dados.endereco ?? {});
 
  try {
    const filial = await criarFilial({
      ...dados,
      id_empresa: idEmpresa,
      id_endereco: endereco.id_endereco,
    });
    return { ...filial, endereco };
  } catch (erro) {
    // Compensação: desfaz o endereço órfão
    try {
      await excluirEndereco(endereco.id_endereco);
    } catch (erroLimpeza) {
      console.error('[unidadeModel.criar] falha ao limpar endereço órfão:', erroLimpeza);
    }
    throw erro;
  }
}
 
export async function editar(id_unidade, dados, id_empresa) {
  const atual = await buscarPorId(id_unidade, id_empresa);
  if (!atual) return null;
 
  let endereco = atual.endereco ?? null;
 
  if (dados.endereco && Object.keys(dados.endereco).length > 0) {
    endereco = atual.id_endereco
      ? await atualizarEndereco(atual.id_endereco, dados.endereco)
      : await criarEndereco(dados.endereco);
  }
 
  const filial = await atualizarFilial(id_unidade, id_empresa, {
    nome_fantasia: dados.nome_fantasia ?? dados.nomeFantasia,
    cnpj: dados.cnpj,
    id_endereco: endereco?.id_endereco,
  });
 
  if (!filial) return null;
  return { ...filial, endereco };
}
 
export async function remover(id_unidade, id_empresa) {
  const removida = await excluirFilial(id_unidade, id_empresa);
  if (!removida) return null;
 
  if (removida.id_endereco) {
    try {
      const emUso = await enderecoEmUso(removida.id_endereco);
      if (!emUso) await excluirEndereco(removida.id_endereco);
    } catch (erro) {
      console.error('[unidadeModel.remover] falha ao limpar endereço:', erro);
    }
  }
 
  return removida;
}