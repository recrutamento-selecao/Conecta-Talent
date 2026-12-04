import { criarClienteAutenticado, supabase } from '../config/supabase.js';

export async function exigirAutenticacao(req, res, next) {
  const [tipo, token] = (req.get('authorization') || '').split(' ');
  if (tipo !== 'Bearer' || !token) return res.status(401).json({ erro: 'Sessão ausente. Entre novamente para continuar.' });
  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) return res.status(401).json({ erro: 'Sessão inválida ou expirada.' });
    req.usuario = data.user;
    req.auth = { accessToken: token, usuario: data.user };
    req.supabase = criarClienteAutenticado(token);
    return next();
  } catch (error) {
    console.error('Erro ao validar autenticação:', error);
    return res.status(500).json({ erro: 'Erro ao validar autenticação.' });
  }
}

export default { validarToken: exigirAutenticacao };
