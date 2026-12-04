import { supabaseAdmin } from '../config/supabase.js';
import { exigirAutenticacao } from './authMiddleware.js';

export function empresaAutenticada(req, res, next) {
  return exigirAutenticacao(req, res, async () => {
    const { data, error } = await supabaseAdmin.from('empresa').select('id_empresa').eq('id_usuario', req.usuario.id).maybeSingle();
    if (error) return res.status(500).json({ erro: 'Não foi possível identificar a empresa.' });
    if (!data) return res.status(403).json({ erro: 'Acesso permitido apenas para empresas.' });
    req.idEmpresa = data.id_empresa;
    return next();
  });
}
