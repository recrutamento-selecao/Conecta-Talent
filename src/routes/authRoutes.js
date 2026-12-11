import { Router } from 'express';
import Authcontroller from '../controllers/authController.js';
import empresaMiddleware from '../middlewares/empresaMiddleware.js';

const router = Router();

router.post('/login', (req, res) => Authcontroller.login(req, res));
router.post('/cadastrar', (req, res) => Authcontroller.cadastrar(req, res));

router.get('/me', empresaMiddleware, (req, res) => {
    return res.status(200).json({
        usuario: req.usuario,
        empresa: req.empresa
    });
});

export default router;