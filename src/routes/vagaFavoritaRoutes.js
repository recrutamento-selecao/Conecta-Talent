import { Router } from 'express';
import AuthMiddleware from '../middlewares/authMiddleware.js';
import VagaFavoritaController from '../controllers/vagaFavoritaController.js';

const router = Router();

router.get(
    '/favoritas',
    AuthMiddleware.validarToken,
    VagaFavoritaController.listar
);

router.post(
    '/favoritas/toggle',
    AuthMiddleware.validarToken,
    VagaFavoritaController.alternar
);

router.post(
    '/favoritas',
    AuthMiddleware.validarToken,
    VagaFavoritaController.alternar
);

router.delete(
    '/favoritas/:idVaga',
    AuthMiddleware.validarToken,
    VagaFavoritaController.remover
);

export default router;