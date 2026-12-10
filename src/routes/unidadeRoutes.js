import { Router } from 'express';
import empresaAutenticada from '../middlewares/empresaAutenticada.js';
import { listar, criar, atualizar, excluir } from '../controllers/unidadeController.js';

const router = Router();

// Todas as rotas exigem usuário autenticado e vinculado a uma empresa

router.get('/listar', empresaAutenticada, listar);
router.post('/criar', empresaAutenticada, criar);

router.put('/atualizar/:id', empresaAutenticada, atualizar);
router.delete('/excluir/:id', empresaAutenticada, excluir);

export default router;