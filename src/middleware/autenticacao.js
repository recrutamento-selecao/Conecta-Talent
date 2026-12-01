import { criarClienteAutenticado, supabase } from '../config/supabase.js';

export async function exigirAutenticacao(req, res, next) {
  const authorization = req.get('authorization') || '';
  const [tipo, accessToken] = authorization.split(' ');

  if (tipo !== 'Bearer' || !accessToken) {
    return res.status(401).json({ erro: 'Sessao ausente. Entre novamente para continuar.' });
  }

  const { data, error } = await supabase.auth.getUser(accessToken);
  if (error || !data.user) {
    return res.status(401).json({ erro: 'Sessao invalida ou expirada.' });
  }

  req.auth = {
    accessToken,
    usuario: data.user
  };
  req.supabase = criarClienteAutenticado(accessToken);
  return next();
}
