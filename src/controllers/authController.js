// src/controllers/authController.js

import conn from '../config/supabase.js';
 
// Normaliza o tipo vindo do banco (enum, texto com maiúscula, etc.)

function normalizarTipo(tipo) {

  return String(tipo || '').trim().toLowerCase();

}
 
// Busca o perfil na tabela usuario e devolve no formato que o front espera

async function buscarPerfil(idUsuario) {

  const { data, error } = await supabase

    .from('usuario')

    .select('id_usuario, nome, email, tipo, id_empresa, ativo')

    .eq('id_usuario', idUsuario)

    .single();
 
  if (error) {

    console.error('[auth] Erro ao buscar perfil:', error);

    return { perfil: null, erro: error };

  }
 
  return { perfil: data, erro: null };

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
 
    const { perfil, erro } = await buscarPerfil(authData.user.id);
 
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
 
// POST /autenticacao/cadastro

export async function cadastro(req, res) {

  try {

    const { email, senha, nome, tipo, id_empresa } = req.body || {};
 
    if (!email || !senha || !nome) {

      return res.status(400).json({ erro: 'Informe nome, e-mail e senha.' });

    }
 
    const tipoNormalizado = normalizarTipo(tipo || 'candidato');
 
    const { data: authData, error: authError } = await supabase.auth.signUp({

      email: String(email).trim().toLowerCase(),

      password: senha,

      options: {

        data: { nome, tipo: tipoNormalizado }

      }

    });
 
    if (authError || !authData?.user) {

      console.error('[auth] Falha no signUp:', authError?.message);

      return res.status(400).json({

        erro: authError?.message || 'Não foi possível criar a conta.'

      });

    }
 
    const { error: erroInsert } = await supabase.from('usuario').insert({

      id_usuario: authData.user.id,

      nome,

      email: String(email).trim().toLowerCase(),

      tipo: tipoNormalizado,

      id_empresa: id_empresa ?? null,

      ativo: true

    });
 
    if (erroInsert) {

      console.error('[auth] Erro ao inserir usuário:', erroInsert);

      return res.status(500).json({

        erro: 'Conta criada no Auth, mas o perfil não foi salvo. Contate o suporte.'

      });

    }
 
    return res.status(201).json({

      mensagem: 'Conta criada com sucesso.',

      session: authData.session,

      usuario: {

        id: authData.user.id,

        nome,

        email: String(email).trim().toLowerCase(),

        tipo: tipoNormalizado,

        id_empresa: id_empresa ?? null

      }

    });

  } catch (erro) {

    console.error('[auth] Erro inesperado no cadastro:', erro);

    return res.status(500).json({ erro: 'Erro interno ao cadastrar.' });

  }

}
 
// GET /autenticacao/me  (usado pelo front para revalidar o perfil)

export async function me(req, res) {

  try {

    const usuario = req.usuario;
 
    if (!usuario?.id) {

      return res.status(401).json({ erro: 'Sessão não encontrada.' });

    }
 
    const { perfil, erro } = await buscarPerfil(usuario.id);
 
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

 