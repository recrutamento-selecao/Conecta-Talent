import { Router } from 'express';
import CandidatoCertificadoController from '../controllers/candidatoCertificadoController.js';
import AuthMiddleware from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/candidato/certificados', AuthMiddleware.validarToken, CandidatoCertificadoController.listar);
router.post('/candidato/certificados', AuthMiddleware.validarToken, CandidatoCertificadoController.criar);
router.delete('/candidato/certificados/:id', AuthMiddleware.validarToken, CandidatoCertificadoController.remover);

export default router;