import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

function soDigitos(valor) {
  return String(valor || '').replace(/\D/g, '');
}

function cnpjValido(cnpj) {
  const c = soDigitos(cnpj);
  if (c.length !== 14) return false;
  if (/^(\d)\1{13}$/.test(c)) return false;

  const calc = (base, pesos) => {
    const soma = base.split('').reduce((acc, d, i) => acc + Number(d) * pesos[i], 0);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };

  const d1 = calc(c.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = calc(c.slice(0, 13), [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);

  return c === c.slice(0, 12) + String(d1) + String(d2);
}

function normalizarTipo(tipo) {
  const t = String(tipo || 'Filial').trim().toLowerCase();
  if (t === 'matriz') return 'Matriz';
  if (t === 'unidade') return 'Unidade';
  return 'Filial';
}

/**
 * POST /adicionar/filial
 * Body: { nome_fantasia, cnpj, tipo_estabelecimento?, endereco: {...} }
 * O id_empresa vem da sessão (authMiddleware), não do body.
 */
async function adicionarUnidade(req, res) {
  try {
    const usuario = req.usuario;
    if (!usuario) {
      return res.status(401).json({ mensagem: 'Sessão não encontrada. Faça login novamente.' });
    }

    if (usuario.tipo !== 'empresa') {
      return res.status(403).json({
        mensagem: 'Apenas usuários do tipo empresa podem cadastrar unidades.'
      });
    }

    const { nome_fantasia, cnpj, tipo_estabelecimento, endereco = {} } = req.body || {};

    const nome = String(nome_fantasia || '').trim();
    const cnpjLimpo = soDigitos(cnpj);
    const empresaId = usuario.id_empresa || null;
    const tipo = normalizarTipo(tipo_estabelecimento);

    if (nome.length < 2) {
      return res.status(400).json({ mensagem: 'Informe o nome fantasia da unidade.' });
    }
    if (!cnpjValido(cnpjLimpo)) {
      return res.status(400).json({ mensagem: 'CNPJ inválido. Confira os 14 dígitos.' });
    }
    if (!empresaId) {
      return res.status(400).json({ mensagem: 'Empresa não identificada. Faça login novamente.' });
    }
    if (
      !endereco.cep ||
      !endereco.logradouro ||
      !endereco.numero ||
      !endereco.bairro ||
      !endereco.cidade ||
      !endereco.estado
    ) {
      return res.status(400).json({
        mensagem: 'Preencha CEP, logradouro, número, bairro, cidade e estado.'
      });
    }

    const { data: empresa, error: erroEmpresa } = await supabaseAdmin
      .from('empresa')
      .select('id_empresa')
      .eq('id_empresa', empresaId)
      .maybeSingle();

    if (erroEmpresa) {
      console.error('Erro ao consultar empresa:', erroEmpresa);
      return res.status(500).json({ mensagem: 'Erro ao consultar a empresa.' });
    }
    if (!empresa) {
      return res.status(404).json({ mensagem: 'Empresa não encontrada.' });
    }

    const { data: existente, error: erroCnpj } = await supabaseAdmin
      .from('unidade')
      .select('id_unidade')
      .eq('cnpj', cnpjLimpo)
      .maybeSingle();

    if (erroCnpj) {
      console.error('Erro ao verificar CNPJ:', erroCnpj);
      return res.status(500).json({ mensagem: 'Erro ao verificar o CNPJ.' });
    }
    if (existente) {
      return res.status(409).json({ mensagem: 'Já existe uma unidade cadastrada com este CNPJ.' });
    }

    // ---- 1) endereço ----
    const { data: enderecoCriado, error: erroEndereco } = await supabaseAdmin
      .from('endereco')
      .insert([{
        cep: soDigitos(endereco.cep),
        logradouro: String(endereco.logradouro).trim(),
        numero: String(endereco.numero).trim(),
        complemento: endereco.complemento ? String(endereco.complemento).trim() : null,
        bairro: String(endereco.bairro).trim(),
        cidade: String(endereco.cidade).trim(),
        estado: String(endereco.estado).trim().toUpperCase()
      }])
      .select('id_endereco')
      .single();

    if (erroEndereco) {
      console.error('Erro ao salvar endereço:', erroEndereco);
      return res.status(500).json({ mensagem: 'Erro ao salvar o endereço da unidade.' });
    }

    // ---- 2) unidade ----
    const { data: unidade, error: erroUnidade } = await supabaseAdmin
      .from('unidade')
      .insert([{
        nome_fantasia: nome,
        cnpj: cnpjLimpo,
        tipo_estabelecimento: tipo,
        id_empresa: empresaId,
        id_endereco: enderecoCriado.id_endereco
      }])
      .select('*')
      .single();

    if (erroUnidade) {
      console.error('Erro ao salvar unidade:', erroUnidade);
      await supabaseAdmin.from('endereco').delete().eq('id_endereco', enderecoCriado.id_endereco);
      return res.status(500).json({ mensagem: 'Não foi possível salvar a unidade. Tente novamente.' });
    }

    return res.status(201).json({
      mensagem: `${tipo} cadastrada com sucesso.`,
      unidade
    });
  } catch (err) {
    console.error('adicionarUnidade:', err);
    return res.status(500).json({ mensagem: 'Erro interno ao cadastrar a unidade.' });
  }
}

/**
 * GET /adicionar/filial — lista as unidades da empresa logada
 */
async function listarUnidades(req, res) {
  try {
    const usuario = req.usuario;
    if (!usuario) {
      return res.status(401).json({ mensagem: 'Sessão não encontrada. Faça login novamente.' });
    }

    const { data, error } = await supabaseAdmin
      .from('unidade')
      .select(`
        id_unidade,
        nome_fantasia,
        cnpj,
        tipo_estabelecimento,
        id_empresa,
        endereco (
          cep, logradouro, numero, complemento, bairro, cidade, estado
        )
      `)
      .eq('id_empresa', usuario.id_empresa || 0)
      .order('nome_fantasia', { ascending: true });

    if (error) {
      console.error('Erro ao listar unidades:', error);
      return res.status(500).json({ mensagem: 'Erro ao listar as unidades.' });
    }

    return res.json({ unidades: data || [] });
  } catch (err) {
    console.error('listarUnidades:', err);
    return res.status(500).json({ mensagem: 'Erro interno ao listar as unidades.' });
  }
}

/**
 * PUT /adicionar/filial/:id — edita nome, CNPJ e endereço de uma unidade da empresa logada
 * Body: { nome_fantasia, cnpj, endereco: {...} }
 */
async function editarUnidade(req, res) {
  try {
    const usuario = req.usuario;
    if (!usuario) {
      return res.status(401).json({ mensagem: 'Sessão não encontrada. Faça login novamente.' });
    }

    if (usuario.tipo !== 'empresa') {
      return res.status(403).json({
        mensagem: 'Apenas usuários do tipo empresa podem editar unidades.'
      });
    }

    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ mensagem: 'Identificador da unidade inválido.' });
    }

    const { nome_fantasia, cnpj, endereco = {} } = req.body || {};

    const nome = String(nome_fantasia || '').trim();
    const cnpjLimpo = soDigitos(cnpj);

    if (nome.length < 2) {
      return res.status(400).json({ mensagem: 'Informe o nome fantasia da unidade.' });
    }
    if (!cnpjValido(cnpjLimpo)) {
      return res.status(400).json({ mensagem: 'CNPJ inválido. Confira os 14 dígitos.' });
    }
    if (
      !endereco.cep ||
      !endereco.logradouro ||
      !endereco.numero ||
      !endereco.bairro ||
      !endereco.cidade ||
      !endereco.estado
    ) {
      return res.status(400).json({
        mensagem: 'Preencha CEP, logradouro, número, bairro, cidade e estado.'
      });
    }

    // só encontra a unidade se ela pertencer à empresa logada
    const { data: atual, error: erroBusca } = await supabaseAdmin
      .from('unidade')
      .select('id_unidade, id_endereco')
      .eq('id_unidade', id)
      .eq('id_empresa', usuario.id_empresa || 0)
      .maybeSingle();

    if (erroBusca) {
      console.error('Erro ao buscar unidade:', erroBusca);
      return res.status(500).json({ mensagem: 'Erro ao buscar a unidade.' });
    }
    if (!atual) {
      return res.status(404).json({ mensagem: 'Unidade não encontrada.' });
    }

    // CNPJ não pode pertencer a outra unidade
    const { data: duplicado, error: erroCnpj } = await supabaseAdmin
      .from('unidade')
      .select('id_unidade')
      .eq('cnpj', cnpjLimpo)
      .neq('id_unidade', id)
      .maybeSingle();

    if (erroCnpj) {
      console.error('Erro ao verificar CNPJ:', erroCnpj);
      return res.status(500).json({ mensagem: 'Erro ao verificar o CNPJ.' });
    }
    if (duplicado) {
      return res.status(409).json({ mensagem: 'Já existe uma unidade cadastrada com este CNPJ.' });
    }

    // ---- 1) unidade ----
    const { data: unidade, error: erroUnidade } = await supabaseAdmin
      .from('unidade')
      .update({ nome_fantasia: nome, cnpj: cnpjLimpo })
      .eq('id_unidade', id)
      .select('*')
      .single();

    if (erroUnidade) {
      console.error('Erro ao atualizar unidade:', erroUnidade);
      return res.status(500).json({ mensagem: 'Não foi possível atualizar a unidade.' });
    }

    // ---- 2) endereço ----
    const { error: erroEndereco } = await supabaseAdmin
      .from('endereco')
      .update({
        cep: soDigitos(endereco.cep),
        logradouro: String(endereco.logradouro).trim(),
        numero: String(endereco.numero).trim(),
        complemento: endereco.complemento ? String(endereco.complemento).trim() : null,
        bairro: String(endereco.bairro).trim(),
        cidade: String(endereco.cidade).trim(),
        estado: String(endereco.estado).trim().toUpperCase()
      })
      .eq('id_endereco', atual.id_endereco);

    if (erroEndereco) {
      console.error('Erro ao atualizar endereço:', erroEndereco);
      return res.status(500).json({ mensagem: 'Nome e CNPJ foram salvos, mas o endereço não.' });
    }

    return res.json({ mensagem: 'Filial atualizada com sucesso.', unidade });
  } catch (err) {
    console.error('editarUnidade:', err);
    return res.status(500).json({ mensagem: 'Erro interno ao atualizar a unidade.' });
  }
}

/**
 * DELETE /adicionar/filial/:id — exclui uma unidade da empresa logada
 */
async function excluirUnidade(req, res) {
  try {
    const usuario = req.usuario;
    if (!usuario) {
      return res.status(401).json({ mensagem: 'Sessão não encontrada. Faça login novamente.' });
    }

    if (usuario.tipo !== 'empresa') {
      return res.status(403).json({
        mensagem: 'Apenas usuários do tipo empresa podem excluir unidades.'
      });
    }

    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ mensagem: 'Identificador da unidade inválido.' });
    }

    // só encontra a unidade se ela pertencer à empresa logada
    const { data: unidade, error: erroBusca } = await supabaseAdmin
      .from('unidade')
      .select('id_unidade, tipo_estabelecimento, id_endereco')
      .eq('id_unidade', id)
      .eq('id_empresa', usuario.id_empresa || 0)
      .maybeSingle();

    if (erroBusca) {
      console.error('Erro ao buscar unidade:', erroBusca);
      return res.status(500).json({ mensagem: 'Erro ao buscar a unidade.' });
    }
    if (!unidade) {
      return res.status(404).json({ mensagem: 'Unidade não encontrada.' });
    }
    if (unidade.tipo_estabelecimento === 'Matriz') {
      return res.status(409).json({ mensagem: 'A matriz não pode ser excluída.' });
    }

    const { error: erroExcluir } = await supabaseAdmin
      .from('unidade')
      .delete()
      .eq('id_unidade', id);

    if (erroExcluir) {
      console.error('Erro ao excluir unidade:', erroExcluir);

      // 23503 = violação de chave estrangeira (ex.: existem vagas ligadas à unidade)
      if (erroExcluir.code === '23503') {
        return res.status(409).json({
          mensagem: 'Não é possível excluir: existem vagas vinculadas a esta filial.'
        });
      }
      return res.status(500).json({ mensagem: 'Não foi possível excluir a unidade.' });
    }

    // remove o endereço da unidade (falha aqui não desfaz a exclusão)
    const { error: erroEndereco } = await supabaseAdmin
      .from('endereco')
      .delete()
      .eq('id_endereco', unidade.id_endereco);

    if (erroEndereco) {
      console.error('Unidade excluída, mas o endereço não:', erroEndereco);
    }

    return res.json({ mensagem: 'Filial excluída com sucesso.' });
  } catch (err) {
    console.error('excluirUnidade:', err);
    return res.status(500).json({ mensagem: 'Erro interno ao excluir a unidade.' });
  }
}

export { adicionarUnidade, listarUnidades, editarUnidade, excluirUnidade };