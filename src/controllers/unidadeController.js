import { createClient } from '@supabase/supabase-js';
import conn from '../config/supabase.js'; 
const supabaseAdmin = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
    
  process.env.SUPABASE_URL,

  process.env.SUPABASE_SERVICE_ROLE_KEY,

  { auth: { autoRefreshToken: false, persistSession: false } };
 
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

* POST /adicionar/unidade

* POST /unidades

* Body: { nome_fantasia, cnpj, tipo_estabelecimento?, id_empresa?, endereco: {...} }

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
 
    const { nome_fantasia, cnpj, tipo_estabelecimento, id_empresa, endereco = {} } = req.body || {};
 
    const nome = String(nome_fantasia || '').trim();

    const cnpjLimpo = soDigitos(cnpj);

    const empresaId = Number(id_empresa) || null;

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

    if (!endereco.cep || !endereco.logradouro || !endereco.numero || !endereco.cidade) {

      return res.status(400).json({

        mensagem: 'Preencha CEP, logradouro, número e cidade do endereço.'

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

        bairro: endereco.bairro ? String(endereco.bairro).trim() : null,

        cidade: String(endereco.cidade).trim(),

        estado: endereco.estado ? String(endereco.estado).trim().toUpperCase() : null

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

* GET /unidades — lista as unidades da empresa logada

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

      .eq('id_empresa', Number(req.query.id_empresa) || usuario.id_empresa || 0)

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
 
module.exports = { adicionarUnidade, listarUnidades };

 