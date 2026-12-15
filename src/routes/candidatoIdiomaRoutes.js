import { Router } from 'express';
import CandidatoIdiomaController from '../controllers/candidatoIdiomaController.js';
import AuthMiddleware from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/candidato/idiomas', AuthMiddleware.validarToken, CandidatoIdiomaController.listar);
router.post('/candidato/idiomas', AuthMiddleware.validarToken, CandidatoIdiomaController.criar);
router.put('/candidato/idiomas/:id', AuthMiddleware.validarToken, CandidatoIdiomaController.atualizar);
router.delete('/candidato/idiomas/:id', AuthMiddleware.validarToken, CandidatoIdiomaController.remover);

export default router;