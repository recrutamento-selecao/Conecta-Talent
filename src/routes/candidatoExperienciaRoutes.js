import { Router } from 'express';
import CandidatoExperienciaController from '../controllers/candidatoExperienciaController.js';
import AuthMiddleware from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/candidato/experiencias', AuthMiddleware.validarToken, CandidatoExperienciaController.listar);
router.post('/candidato/experiencias', AuthMiddleware.validarToken, CandidatoExperienciaController.criar);
router.put('/candidato/experiencias/:id', AuthMiddleware.validarToken, CandidatoExperienciaController.atualizar);
router.delete('/candidato/experiencias/:id', AuthMiddleware.validarToken, CandidatoExperienciaController.remover);

export default router;