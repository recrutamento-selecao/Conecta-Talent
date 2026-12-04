const UFS = new Set(['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO']);
const digitos = (valor) => String(valor ?? '').replace(/\D/g, '');

export function lerCorpo(corpo = {}) {
  const t = (valor) => String(valor ?? '').trim();
  const dados = { nome_fantasia: t(corpo.nomeFantasia ?? corpo.nome_fantasia), cnpj: digitos(corpo.cnpj), cep: digitos(corpo.cep), logradouro: t(corpo.logradouro), numero: t(corpo.numero), complemento: t(corpo.complemento) || null, bairro: t(corpo.bairro), cidade: t(corpo.cidade), uf: t(corpo.uf ?? corpo.estado).toUpperCase() };
  const campos = {};
  if (dados.nome_fantasia.length < 2) campos.nomeFantasia = 'Informe o nome fantasia.';
  if (dados.cnpj.length !== 14) campos.cnpj = 'Informe um CNPJ com 14 dígitos.';
  if (dados.cep.length !== 8) campos.cep = 'Informe um CEP com 8 dígitos.';
  for (const campo of ['logradouro','numero','bairro','cidade']) if (!dados[campo]) campos[campo] = `Informe ${campo}.`;
  if (!UFS.has(dados.uf)) campos.uf = 'Informe uma UF válida.';
  return { dados, campos };
}
