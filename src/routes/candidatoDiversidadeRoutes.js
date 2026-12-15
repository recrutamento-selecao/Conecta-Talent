import { Router } from 'express';
import CandidatoDiversidadeController from '../controllers/candidatoDiversidadeController.js';
import AuthMiddleware from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/candidato/diversidade', AuthMiddleware.validarToken, CandidatoDiversidadeController.obter);
router.put('/candidato/diversidade', AuthMiddleware.validarToken, CandidatoDiversidadeController.salvar);
router.post('/candidato/diversidade', AuthMiddleware.validarToken, CandidatoDiversidadeController.salvar);

export default router;