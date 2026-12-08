import { Router } from 'express';
import AuthController from '../controllers/authController.js';
import { supabase } from '../config/supabase.js';

const router = Router();

async function verificarToken(req, res, next) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!token) {
        return res.status(401).json({ erro: 'Token de autenticação não fornecido.' });
    }

    try {
        const { data, error } = await supabase.auth.getUser(token);
        if (error || !data?.user) {
            return res.status(401).json({ erro: 'Token inválido ou expirado.' });
        }

        req.usuario = data.user;
        req.token = token;
        return next();
    } catch {
        return res.status(401).json({ erro: 'Erro ao validar autenticação.' });
    }
}

router.post('/login', AuthController.login);
router.post('/oauth', AuthController.loginOAuth);
router.post('/cadastro/candidato', AuthController.cadastrarCandidato);
router.post('/cadastro/empresa', AuthController.cadastrarEmpresa);

router.put('/empresa/dados', verificarToken, AuthController.atualizarDadosEmpresa);

export default router;