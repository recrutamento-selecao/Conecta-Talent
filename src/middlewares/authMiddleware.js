import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

export default async function authMiddleware(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const [esquema, token] = header.split(' ');

    if (esquema !== 'Bearer' || !token) {
      return res.status(401).json({ mensagem: 'Sessão não encontrada. Faça login novamente.' });
    }

    // 1) valida o token no Supabase Auth
    const { data: authData, error: authError } = await supabaseAdmin.auth.getUser(token);

    if (authError || !authData?.user) {
      return res.status(401).json({ mensagem: 'Sessão inválida ou expirada. Faça login novamente.' });
    }

    const userId = authData.user.id;

    // 2) busca o perfil na tabela usuario
    const { data: perfil, error: perfilError } = await supabaseAdmin
      .from('usuario')
      .select('id_usuario, perfil_usuario, ativo')
      .eq('id_usuario', userId)
      .maybeSingle();

    if (perfilError) {
      console.error('Erro ao buscar perfil:', perfilError);
      return res.status(500).json({ mensagem: 'Erro ao buscar perfil.' });
    }

    if (!perfil) {
      return res.status(403).json({ mensagem: 'Usuário sem perfil cadastrado. Contate o suporte.' });
    }

    if (perfil.ativo === false) {
      return res.status(403).json({ mensagem: 'Usuário inativo. Contate o suporte.' });
    }

    // 3) normaliza o tipo para o resto da aplicação
    const tipo = String(perfil.perfil_usuario || '').toLowerCase();

    // 4) descobre a empresa do usuário (empresa ou recrutador)
    let idEmpresa = null;

    if (tipo === 'empresa') {
      const { data: empresa, error: erroEmpresa } = await supabaseAdmin
        .from('empresa')
        .select('id_empresa')
        .eq('id_usuario', userId)
        .maybeSingle();

      if (erroEmpresa) {
        console.error('Erro ao buscar empresa:', erroEmpresa);
        return res.status(500).json({ mensagem: 'Erro ao buscar a empresa.' });
      }
      idEmpresa = empresa?.id_empresa ?? null;
    } else if (tipo === 'recrutador') {
      const { data: recrutador, error: erroRecrutador } = await supabaseAdmin
        .from('recrutador')
        .select('id_empresa')
        .eq('id_usuario', userId)
        .maybeSingle();

      if (erroRecrutador) {
        console.error('Erro ao buscar recrutador:', erroRecrutador);
        return res.status(500).json({ mensagem: 'Erro ao buscar o recrutador.' });
      }
      idEmpresa = recrutador?.id_empresa ?? null;
    }

    req.usuario = {
      id: perfil.id_usuario,
      id_usuario: perfil.id_usuario,
      tipo,
      perfil_usuario: perfil.perfil_usuario,
      id_empresa: idEmpresa,
      email: authData.user.email,
      token
    };

    return next();
  } catch (err) {
    console.error('authMiddleware:', err);
    return res.status(500).json({ mensagem: 'Erro interno de autenticação.' });
  }
}