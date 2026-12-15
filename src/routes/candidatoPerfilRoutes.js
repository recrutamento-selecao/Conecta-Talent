import { Router } from 'express';
import AuthMiddleware from '../middlewares/authMiddleware.js';
import CandidatoPerfilController from '../controllers/candidatoPerfilController.js';

const router = Router();

router.get('/', AuthMiddleware.validarToken, CandidatoPerfilController.obterPerfil);
router.put('/dados-pessoais', AuthMiddleware.validarToken, CandidatoPerfilController.salvarDadosPessoais);

export default router;