import { supabase, supabaseAdmin } from '../config/supabase.js';

const respostaSessao = (data) => ({ token: data.session?.access_token || null, session: data.session || null, user: data.user || null });

export async function login(req, res) {
  const { email, senha } = req.body || {};
  if (!email || !senha) return res.status(400).json({ erro: 'E-mail e senha são obrigatórios.' });
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: senha });
  if (error) return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
  return res.json({ mensagem: 'Login realizado com sucesso!', ...respostaSessao(data) });
}

export async function oauth(req, res) {
  const provedores = { google: 'google', microsoft: 'azure', azure: 'azure' };
  const provider = provedores[req.body?.provider];
  if (!provider) return res.status(400).json({ erro: 'Provedor social inválido.' });
  const redirectTo = req.body?.redirectTo || `${req.protocol}://${req.get('host')}/#login`;
  const { data, error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo, scopes: provider === 'azure' ? 'email profile openid' : undefined } });
  if (error) return res.status(400).json({ erro: error.message });
  return res.json({ url: data.url });
}

async function cadastrar(req, res, perfil) {
  const dados = req.body || {};
  const email = String(dados.email || '').trim().toLowerCase();
  const senha = dados.senha;
  const nome = String(dados.nome || dados.nomeEmpresa || dados.nomeCompleto || '').trim();
  if (!nome || !email || !senha) return res.status(400).json({ erro: 'Nome, e-mail e senha são obrigatórios.' });
  if (senha.length < 8) return res.status(400).json({ erro: 'A senha deve possuir pelo menos 8 caracteres.' });
  const metadados = { ...dados, senha: undefined, confirmarSenha: undefined, perfil_usuario: perfil, nome };
  const { data, error } = await supabase.auth.signUp({ email, password: senha, options: { data: metadados } });
  if (error) return res.status(error.code === 'user_already_exists' ? 409 : 400).json({ erro: error.message });
  if (data.user?.id) await supabaseAdmin.from('usuario').upsert({ id_usuario: data.user.id, perfil_usuario: perfil }, { onConflict: 'id_usuario' });
  return res.status(201).json({ mensagem: 'Cadastro realizado com sucesso!', ...respostaSessao(data) });
}

export const cadastrarCandidato = (req, res) => cadastrar(req, res, 'Candidato');
export const cadastrarEmpresa = (req, res) => cadastrar(req, res, 'Empresa');
