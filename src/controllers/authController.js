// src/controllers/authController.js

import supabase from '../config/supabase.js';
import supabaseAdmin from '../config/supabaseAdmin.js';

// Normaliza o tipo vindo do banco (enum, texto com maiúscula, etc.)
function normalizarTipo(tipo) {
  return String(tipo || '').trim().toLowerCase();
}

// Enum tipo_usuario no banco (valores confirmados: Empresa e Recrutador)
const TIPOS_ENUM = {
  empresa: 'Empresa',
  recrutador: 'Recrutador'
};

// Busca o perfil em usuario; para empresa, completa com id_empresa e razão social
async function buscarPerfil(authUser) {
  const { data: usuario, error } = await supabaseAdmin
    .from('usuario')
    .select('id_usuario, perfil_usuario, ativo')
    .eq('id_usuario', authUser.id)
    .single();

  if (error) {
    console.error('[auth] Erro ao buscar perfil:', error);
    return { perfil: null, erro: error };
  }

  let idEmpresa = null;
  let razaoSocial = null;

  if (normalizarTipo(usuario.perfil_usuario) === 'empresa') {
    const { data: empresa, error: erroEmpresa } = await supabaseAdmin
      .from('empresa')
      .select('id_empresa, razao_social')
      .eq('id_usuario', authUser.id)
      .maybeSingle();

    if (erroEmpresa) {
      console.error('[auth] Erro ao buscar empresa:', erroEmpresa);
      return { perfil: null, erro: erroEmpresa };
    }

    idEmpresa = empresa?.id_empresa ?? null;
    razaoSocial = empresa?.razao_social ?? null;
  }

  return {
    perfil: {
      id_usuario: usuario.id_usuario,
      nome: authUser.user_metadata?.display_name ?? razaoSocial,
      email: authUser.email,
      tipo: usuario.perfil_usuario,
      id_empresa: idEmpresa,
      ativo: usuario.ativo
    },
    erro: null
  };
}

function montarUsuario(perfil) {
  return {
    id: perfil.id_usuario,
    nome: perfil.nome,
    email: perfil.email,
    tipo: normalizarTipo(perfil.tipo),
    id_empresa: perfil.id_empresa ?? null
  };
}

// POST /autenticacao/login
export async function login(req, res) {
  try {
    const { email, senha } = req.body || {};

    if (!email || !senha) {
      return res.status(400).json({ erro: 'Informe e-mail e senha.' });
    }

    const { data: authData, error: authError } =
      await supabase.auth.signInWithPassword({
        email: String(email).trim().toLowerCase(),
        password: senha
      });

    if (authError || !authData?.user) {
      console.error('[auth] Falha no signIn:', authError?.message);
      return res.status(401).json({
        erro: 'E-mail ou senha inválidos.',
        codigo: 'CREDENCIAIS_INVALIDAS'
      });
    }

    const { perfil, erro } = await buscarPerfil(authData.user);

    if (erro || !perfil) {
      return res.status(500).json({ erro: 'Erro ao buscar perfil.' });
    }

    if (perfil.ativo === false) {
      return res.status(403).json({
        erro: 'Conta desativada. Contate o suporte.',
        codigo: 'CONTA_INATIVA'
      });
    }

    const usuario = montarUsuario(perfil);

    if (!usuario.tipo) {
      return res.status(422).json({
        erro: 'Usuário sem tipo de perfil definido. Contate o suporte.',
        codigo: 'TIPO_AUSENTE'
      });
    }

    return res.json({
      mensagem: 'Login realizado com sucesso',
      session: authData.session,
      usuario
    });
  } catch (erro) {
    console.error('[auth] Erro inesperado no login:', erro);
    return res.status(500).json({ erro: 'Erro interno ao autenticar.' });
  }
}

// POST /autenticacao/cadastrar
// Body: { email, senha, nome, tipo, razao_social?, tipo_empresa?, porte? }
export async function cadastro(req, res) {
  let authUserId = null;

  try {
    const { email, senha, nome, tipo, razao_social, tipo_empresa, porte } = req.body || {};

    if (!email || !senha || !nome) {
      return res.status(400).json({ erro: 'Informe nome, e-mail e senha.' });
    }

    const tipoNormalizado = normalizarTipo(tipo || 'empresa');
    const tipoEnum = TIPOS_ENUM[tipoNormalizado];

    if (!tipoEnum) {
      return res.status(400).json({ erro: 'Tipo de conta inválido.' });
    }

    if (tipoNormalizado === 'empresa' && (!razao_social || !tipo_empresa || !porte)) {
      return res.status(400).json({
        erro: 'Informe razão social, tipo e porte da empresa.'
      });
    }

    const emailLimpo = String(email).trim().toLowerCase();

    // 1) conta no Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: emailLimpo,
      password: senha,
      options: { data: { display_name: nome } }
    });

    if (authError || !authData?.user) {
      console.error('[auth] Falha no signUp:', authError?.message);
      return res.status(400).json({
        erro: authError?.message || 'Não foi possível criar a conta.'
      });
    }

    authUserId = authData.user.id;

    // 2) usuario
    const { error: erroUsuario } = await supabaseAdmin.from('usuario').insert({
      id_usuario: authUserId,
      perfil_usuario: tipoEnum
    });

    if (erroUsuario) throw erroUsuario;

    // 3) empresa
    let idEmpresa = null;

    if (tipoNormalizado === 'empresa') {
      const { data: empresa, error: erroEmpresa } = await supabaseAdmin
        .from('empresa')
        .insert({
          id_usuario: authUserId,
          razao_social: String(razao_social).trim(),
          tipo_empresa: String(tipo_empresa).trim(),
          porte
        })
        .select('id_empresa')
        .single();

      if (erroEmpresa) throw erroEmpresa;
      idEmpresa = empresa.id_empresa;
    }

    return res.status(201).json({
      mensagem: 'Conta criada com sucesso.',
      session: authData.session,
      usuario: {
        id: authUserId,
        nome,
        email: emailLimpo,
        tipo: tipoNormalizado,
        id_empresa: idEmpresa
      }
    });
  } catch (erro) {
    console.error('[auth] Erro inesperado no cadastro:', erro);

    // rollback manual: remove a conta do Auth e a linha de usuario se algo falhou no meio
    if (authUserId) {
      await supabaseAdmin.from('usuario').delete().eq('id_usuario', authUserId);
      await supabaseAdmin.auth.admin.deleteUser(authUserId);
    }

    return res.status(500).json({ erro: 'Erro interno ao cadastrar.' });
  }
}

// GET /autenticacao/me  (requer authMiddleware na rota)
export async function me(req, res) {
  try {
    const usuario = req.usuario;

    if (!usuario?.id) {
      return res.status(401).json({ erro: 'Sessão não encontrada.' });
    }

    const { data: authData, error: authError } =
      await supabaseAdmin.auth.admin.getUserById(usuario.id);

    if (authError || !authData?.user) {
      return res.status(401).json({ erro: 'Sessão inválida.' });
    }

    const { perfil, erro } = await buscarPerfil(authData.user);

    if (erro || !perfil) {
      return res.status(500).json({ erro: 'Erro ao buscar perfil.' });
    }

    return res.json({ usuario: montarUsuario(perfil) });
  } catch (erro) {
    console.error('[auth] Erro inesperado no /me:', erro);
    return res.status(500).json({ erro: 'Erro interno.' });
  }
}

// POST /autenticacao/esqueci-senha
export async function esqueciSenha(req, res) {
  try {
    const { email } = req.body || {};

    if (!email) {
      return res.status(400).json({ erro: 'Informe o e-mail.' });
    }

    const { error } = await supabase.auth.resetPasswordForEmail(
      String(email).trim().toLowerCase()
    );

    if (error) {
      console.error('[auth] Erro no reset de senha:', error.message);
    }

    // Resposta igual exista ou não a conta, para não vazar e-mails cadastrados
    return res.json({ mensagem: 'Link de redefinição enviado! Verifique seu e-mail.' });
  } catch (erro) {
    console.error('[auth] Erro inesperado no esqueci-senha:', erro);
    return res.status(500).json({ erro: 'Erro interno.' });
  }
}

// POST /autenticacao/oauth
export async function oauth(req, res) {
  try {
    const { provider, redirectTo } = req.body || {};

    if (!provider) {
      return res.status(400).json({ erro: 'Informe o provedor.' });
    }

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo }
    });

    if (error || !data?.url) {
      console.error('[auth] Erro no OAuth:', error?.message);
      return res.status(400).json({ erro: 'Não foi possível iniciar o login social.' });
    }

    return res.json({ url: data.url });
  } catch (erro) {
    console.error('[auth] Erro inesperado no OAuth:', erro);
    return res.status(500).json({ erro: 'Erro interno.' });
  }
}

// POST /autenticacao/logout
export async function logout(req, res) {
  try {
    await supabase.auth.signOut();
    return res.json({ mensagem: 'Sessão encerrada.' });
  } catch (erro) {
    console.error('[auth] Erro inesperado no logout:', erro);
    return res.status(500).json({ erro: 'Erro interno.' });
  }
}

export default { login, cadastro, me, esqueciSenha, oauth, logout };