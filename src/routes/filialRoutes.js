import { Router } from 'express';
import { empresaAutenticada } from '../middlewares/empresaAutenticada.js';
import FilialController from '../controllers/filialController.js';

const router = Router();
router.use(empresaAutenticada);
router.get('/', FilialController.listar);
router.post('/', FilialController.criar);
router.put('/:id', FilialController.atualizar);
router.delete('/:id', FilialController.excluir);

export default router;
