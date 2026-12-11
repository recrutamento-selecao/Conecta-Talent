import { Router } from 'express';
import * as empresaController from '../controllers/empresaController.js';
import empresaMiddleware from '../middlewares/empresaMiddleware.js';

const router = Router();

router.get('/minha', empresaMiddleware, empresaController.minhaEmpresa);
router.post('/', empresaMiddleware, empresaController.criar);
router.put('/:id', empresaMiddleware, empresaController.atualizar);

export default router;