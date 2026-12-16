import { supabase, supabaseAdmin } from '../config/supabase.js';

class AdminMiddleware {
    static async validarPerfil(req, res, next) {
        try {
            const usuarioToken = req.usuario || req.user || {};
            const idUsuario = usuarioToken.id_usuario || usuarioToken.id || null;

            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const db = supabaseAdmin || supabase;
            const { data: usuarioBanco, error } = await db
                .from('usuario')
                .select('id_usuario, perfil_usuario, ativo')
                .eq('id_usuario', idUsuario)
                .maybeSingle();

            if (error || !usuarioBanco) {
                return res.status(403).json({
                    erro: 'Perfil de usuário não encontrado.'
                });
            }

            if (usuarioBanco.ativo === false) {
                return res.status(403).json({
                    erro: 'Usuário inativo.'
                });
            }

            const perfil = String(usuarioBanco.perfil_usuario || '').trim().toLowerCase();
            if (perfil !== 'administrador') {
                return res.status(403).json({
                    erro: 'Acesso negado. Apenas administradores podem acessar este recurso.'
                });
            }

            req.usuario = {
                ...usuarioToken,
                id_usuario: usuarioBanco.id_usuario,
                perfil_usuario: usuarioBanco.perfil_usuario,
                perfil
            };

            return next();
        } catch (err) {
            console.error('Erro no AdminMiddleware.validarPerfil:', err);
            return res.status(500).json({ erro: 'Erro interno ao validar permissão de administrador.' });
        }
    }
}

export default AdminMiddleware;