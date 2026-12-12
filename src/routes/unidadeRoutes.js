import express from 'express';
import { adicionarUnidade, listarUnidades } from '../controllers/unidadeController.js';
import authMiddleware from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(authMiddleware);

router.get('/', listarUnidades);
router.post('/', adicionarUnidade);

// Ainda não implementados no controller:
// router.get('/:id', buscarPorId);
// router.put('/:id', editar);
// router.delete('/:id', remover);

export default router;