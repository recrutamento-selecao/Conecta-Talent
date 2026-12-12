import express from 'express';
import {
  adicionarUnidade,
  listarUnidades,
  editarUnidade,
  excluirUnidade
} from '../controllers/unidadeController.js';
import authMiddleware from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(authMiddleware);

router.get('/', listarUnidades);
router.post('/', adicionarUnidade);
router.put('/:id', editarUnidade);
router.delete('/:id', excluirUnidade);

export default router;