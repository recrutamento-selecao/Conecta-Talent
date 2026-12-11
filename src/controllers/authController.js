import conn from "../config/database.js";
import { criarRecrutador } from '../models/recrutadorModel.js';
 
// Busca o perfil real na tabela public.usuario.
// Retorna null se o usuário não tiver linha lá.
async function buscarPerfil(idUsuario) {
  const { data, error } = await conn
    .from('usuario')
    .select('id_usuario, perfil_usuario, ativo')
    .eq('id_usuario', idUsuario)
    .maybeSingle();
 
  if (error) {
    console.error('Erro ao buscar perfil em usuario:', error.message);
    return null;
  }
  return data;
}
 
// id_empresa só existe para quem é empresa/recrutador; nunca derruba o login.
async function buscarIdEmpresa(idUsuario, tipo) {
  if (!['empresa', 'recrutador'].includes(tipo)) return null;
 
  const { data, error } = await conn
    .from('empresa')
    .select('id_empresa')
    .eq('id_usuario', idUsuario)
    .maybeSingle();
 
  if (error) {
    console.warn('Não foi possível ler id_empresa:', error.message);
    return null;
  }
  return data?.id_empresa ?? null;
}
 
function montarUsuario(authUser, perfil, idEmpresa) {
  return {
    id: authUser.id,
    email: authUser.email,
    nome:
      authUser.user_metadata?.display_name ||
      authUser.user_metadata?.nome ||
      null,
    tipo: perfil.perfil_usuario,
    perfil: perfil.perfil_usuario,
    ativo: perfil.ativo,
    id_empresa: idEmpresa
  };
}
 
class Authcontroller {
  async cadastrar(req, res) {
    try {
      const { nome, email, senha, tipo, cargo, id_empresa } = req.body;
 
      if (!nome || !email || !senha) {
        return res.status(400).json({
          erro: "Preencha todos os campos obrigatórios"
        });
      }
 
      if (tipo === 'recrutador' && (!cargo || !cargo.trim() || !id_empresa)) {
        return res.status(400).json({
          erro: "Cargo e empresa são obrigatórios para recrutador"
        });
      }
 
      const { data, error } = await conn.auth.signUp({
        email: String(email).trim(),
        password: senha,
        options: {
          data: {
            display_name: nome.trim(),
            ...(tipo ? { tipo } : {})
          }
        }
      });
 
      if (error) {
        return res.status(400).json({ erro: error.message });
      }
 
      if (!data?.user?.id) {
        return res.status(500).json({
          erro: "Usuário criado no Auth sem ID retornado."
        });
      }
 
      let recrutador = null;
 
      if (tipo === 'recrutador') {
        recrutador = await criarRecrutador({
          cargo: cargo.trim(),
          id_usuario: data.user.id,
          id_empresa
        });
      }
 
      return res.status(201).json({
        mensagem: "Cadastro feito com sucesso!",
        usuario: data.user,
        recrutador,
        requerConfirmacao: !data.session
      });
 
    } catch (erro) {
      if (erro.code === '23505') {
        return res.status(409).json({
          erro: "Este usuário já possui cadastro como recrutador."
        });
      }
 
      if (erro.code === '23503') {
        return res.status(400).json({
          erro: "Vínculo inválido: verifique usuário (public.usuario) e empresa (id_empresa)."
        });
      }
 
      return res.status(500).json({
        erro: `Falha ao cadastrar: ${erro.message}`
      });
    }
  }
 
  async login(req, res) {
    try {
      const { email, senha, perfil } = req.body;
 
      if (!email || !senha) {
        return res.status(400).json({
          erro: "Informe o e-mail e a senha."
        });
      }
 
      const { data, error } = await conn.auth.signInWithPassword({
        email: String(email).trim(),
        password: senha
      });
 
      if (error) {
        console.error("Supabase signInWithPassword error:", {
          message: error.message,
          status: error.status,
          code: error.code,
          email: String(email).trim()
        });
 
        const mensagem = error.message || 'E-mail ou senha inválidos.';
        const naoConfirmado = /confirm/i.test(mensagem);
 
        return res.status(401).json({
          erro: naoConfirmado
            ? "E-mail ainda não confirmado. Verifique sua caixa de entrada."
            : "E-mail ou senha inválidos.",
          detalhe: mensagem,
          codigo: naoConfirmado ? 'EMAIL_NAO_CONFIRMADO' : 'CREDENCIAIS_INVALIDAS'
        });
      }
 
      if (!data?.session) {
        return res.status(401).json({
          erro: "Sessão não iniciada. Verifique se o e-mail foi confirmado.",
          codigo: 'SEM_SESSAO'
        });
      }
 
      // O perfil vem da tabela usuario, nunca do user_metadata:
      // contas criadas por SQL/Postman não têm metadata.tipo.
      const perfilDb = await buscarPerfil(data.user.id);
 
      if (!perfilDb || !perfilDb.perfil_usuario) {
        return res.status(403).json({
          erro: "Login sem tipo de perfil definido. Contate o suporte.",
          codigo: 'PERFIL_AUSENTE'
        });
      }
 
      if (perfilDb.ativo === false) {
        return res.status(403).json({
          erro: "Conta desativada. Contate o suporte.",
          codigo: 'CONTA_INATIVA'
        });
      }
 
      const tipoUsuario = String(perfilDb.perfil_usuario).toLowerCase();
 
      if (perfil && tipoUsuario !== String(perfil).toLowerCase()) {
        console.warn(
          `Perfil selecionado (${perfil}) difere do perfil da conta (${tipoUsuario}) para ${data.user.email}.`
        );
      }
 
      const idEmpresa = await buscarIdEmpresa(data.user.id, tipoUsuario);
      const usuario = montarUsuario(data.user, perfilDb, idEmpresa);
 
      const sessaoFormatada = {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        expires_at: data.session.expires_at
      };
 
      return res.status(200).json({
        mensagem: "Login realizado com sucesso!",
        usuario,
        user: usuario,
        perfil: tipoUsuario,
        tipo: tipoUsuario,
        id_empresa: idEmpresa,
        token: data.session.access_token,
        access_token: data.session.access_token,
        session: sessaoFormatada,
        sessao: sessaoFormatada
      });
 
    } catch (erro) {
      console.error("Erro ao realizar login:", erro);
      return res.status(500).json({
        erro: "Falha interna ao realizar login."
      });
    }
  }
 
  // GET /autenticacao/me
  async me(req, res) {
    try {
      const authHeader = req.headers.authorization || req.headers.Authorization;
 
      if (!authHeader || !String(authHeader).startsWith('Bearer ')) {
        return res.status(401).json({
          erro: "Token não enviado.",
          codigo: 'TOKEN_AUSENTE'
        });
      }
 
      const token = String(authHeader).replace('Bearer ', '').trim();
 
      if (!token) {
        return res.status(401).json({
          erro: "Token vazio.",
          codigo: 'TOKEN_AUSENTE'
        });
      }
 
      // getUser precisa receber o token: sem argumento ele não lê o header.
      const { data, error } = await conn.auth.getUser(token);
 
      if (error || !data?.user) {
        console.error("getUser error:", {
          message: error?.message,
          status: error?.status
        });
 
        return res.status(401).json({
          erro: "Token inválido ou expirado.",
          detalhe: error?.message || null,
          codigo: 'TOKEN_INVALIDO'
        });
      }
 
      const authUser = data.user;
      const perfilDb = await buscarPerfil(authUser.id);
 
      if (!perfilDb || !perfilDb.perfil_usuario) {
        return res.status(403).json({
          erro: "Usuário autenticado sem perfil em public.usuario.",
          codigo: 'PERFIL_AUSENTE'
        });
      }
 
      const tipo = String(perfilDb.perfil_usuario).toLowerCase();
      const idEmpresa = await buscarIdEmpresa(authUser.id, tipo);
      const usuario = montarUsuario(authUser, perfilDb, idEmpresa);
 
      return res.status(200).json({
        usuario,
        user: usuario,
        id: usuario.id,
        email: usuario.email,
        nome: usuario.nome,
        perfil: tipo,
        tipo,
        id_empresa: idEmpresa
      });
 
    } catch (erro) {
      console.error("Erro no /me:", erro);
      return res.status(500).json({
        erro: "Falha interna ao buscar o usuário."
      });
    }
  }
}
 
export default new Authcontroller();