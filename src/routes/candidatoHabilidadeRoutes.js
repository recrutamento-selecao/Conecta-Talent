import { Router } from 'express';
import CandidatoHabilidadeController from '../controllers/candidatoHabilidadeController.js';
import AuthMiddleware from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/candidato/habilidades', AuthMiddleware.validarToken, CandidatoHabilidadeController.listar);
router.post('/candidato/habilidades', AuthMiddleware.validarToken, CandidatoHabilidadeController.criar);
router.put('/candidato/habilidades/:id', AuthMiddleware.validarToken, CandidatoHabilidadeController.atualizar);
router.delete('/candidato/habilidades/:id', AuthMiddleware.validarToken, CandidatoHabilidadeController.remover);

export default router;