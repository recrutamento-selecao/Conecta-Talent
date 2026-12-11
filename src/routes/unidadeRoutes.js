import { Router } from 'express';
import * as unidadeController from '../controllers/unidadeController.js';
import empresaMiddleware from '../middlewares/empresaMiddleware.js';

const router = Router();

router.get('/', empresaMiddleware, unidadeController.listar);
router.post('/', empresaMiddleware, unidadeController.criar);
router.put('/:id', empresaMiddleware, unidadeController.atualizar);
router.delete('/:id', empresaMiddleware, unidadeController.excluir);

export default router;