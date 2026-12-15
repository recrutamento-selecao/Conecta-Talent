import { Router } from 'express';
import CandidaturaController from '../controllers/candidaturaController.js';
import AuthMiddleware from '../middlewares/authMiddleware.js';

const router = Router();

router.use(AuthMiddleware.validarToken);

router.get('/', CandidaturaController.listar);
router.post('/', CandidaturaController.criar);
router.delete('/', CandidaturaController.remover);
router.get('/:id', CandidaturaController.buscarPorId);
router.delete('/:id', CandidaturaController.remover);

export default router;