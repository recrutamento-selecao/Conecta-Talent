import { Router } from 'express';
import AuthMiddleware from '../middlewares/authMiddleware.js';
import AssinaturaAdminController from '../controllers/assinaturaAdminController.js';
import { supabase, supabaseAdmin } from '../config/supabase.js';

const router = Router();

async function exigirAdmin(req, res, next) {
    try {
        const usuario = req.usuario || req.user || {};
        const idUsuario = usuario.id_usuario || usuario.id;
        let perfil = String(usuario.perfil_usuario || usuario.perfil || '')
            .trim()
            .toLowerCase();

        if (!perfil && idUsuario) {
            const db = supabaseAdmin || supabase;
            const { data } = await db
                .from('usuario')
                .select('perfil_usuario')
                .eq('id_usuario', idUsuario)
                .maybeSingle();

            perfil = String(data?.perfil_usuario || '')
                .trim()
                .toLowerCase();
        }

        if (perfil !== 'administrador') {
            return res.status(403).json({ erro: 'Acesso restrito a administradores.' });
        }

        return next();
    } catch (err) {
        console.error('Erro ao validar perfil de administrador:', err);
        return res.status(500).json({ erro: 'Erro ao validar permissões.' });
    }
}

router.get('/', AuthMiddleware.validarToken, exigirAdmin, AssinaturaAdminController.listar);
router.get('/:id', AuthMiddleware.validarToken, exigirAdmin, AssinaturaAdminController.buscarPorId);

export default router;