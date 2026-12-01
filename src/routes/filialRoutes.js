import { Router } from 'express';
import empresaAutenticada from '../middlewares/empresaAutenticada.js';
import { listar, criar, atualizar, excluir } from '../controllers/filialController.js';

const router = Router();

// Todas as rotas exigem usuário autenticado e vinculado a uma empresa
router.use(empresaAutenticada);

router.get('/', listar);
router.post('/', criar);
router.put('/:id', atualizar);
router.delete('/:id', excluir);

export default router;