import { Router } from 'express';
import AuthMiddleware from '../middlewares/authMiddleware.js';
import AdminMiddleware from '../middlewares/adminMiddleware.js';
import UsuarioAdminController from '../controllers/usuarioAdminController.js';

const router = Router();

router.use(AuthMiddleware.validarToken);
router.use(AdminMiddleware.validarPerfil);

router.get('/', UsuarioAdminController.listar);
router.patch('/:id/bloquear', UsuarioAdminController.bloquear);
router.delete('/:id', UsuarioAdminController.excluir);

export default router;