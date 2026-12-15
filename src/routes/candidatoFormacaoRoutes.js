import { Router } from 'express';
import CandidatoFormacaoController from '../controllers/candidatoFormacaoController.js';
import AuthMiddleware from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/candidato/formacoes', AuthMiddleware.validarToken, CandidatoFormacaoController.listar);
router.post('/candidato/formacoes', AuthMiddleware.validarToken, CandidatoFormacaoController.criar);
router.put('/candidato/formacoes/:id', AuthMiddleware.validarToken, CandidatoFormacaoController.atualizar);
router.delete('/candidato/formacoes/:id', AuthMiddleware.validarToken, CandidatoFormacaoController.remover);

export default router;