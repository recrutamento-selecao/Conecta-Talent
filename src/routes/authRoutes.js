import { Router } from 'express';
import Authcontroller from '../controllers/authController.js';
import empresaMiddleware from '../middlewares/empresaMiddleware.js';
 
const router = Router();
 
router.post('/login', (req, res) => Authcontroller.login(req, res));
router.post('/cadastrar', (req, res) => Authcontroller.cadastrar(req, res));
 
// /me é genérico: qualquer usuário logado consulta o próprio perfil.
router.get('/me', (req, res) => Authcontroller.me(req, res));
 
// rota específica de empresa continua protegida
router.get('/empresa/me', empresaMiddleware, (req, res) => {
    return res.status(200).json({
        usuario: req.usuario,
        empresa: req.empresa
    });
});
 
export default router;