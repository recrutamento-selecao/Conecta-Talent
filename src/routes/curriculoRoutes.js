import { Router } from 'express';
import AuthMiddleware from '../middlewares/authMiddleware.js';
import CurriculoController from '../controllers/curriculoController.js';

const router = Router();

router.get(
    '/',
    AuthMiddleware.validarToken,
    CurriculoController.listar
);

router.post(
    '/',
    AuthMiddleware.validarToken,
    CurriculoController.criar
);

router.patch(
    '/:idCurriculo/padrao',
    AuthMiddleware.validarToken,
    CurriculoController.definirPadrao
);

router.delete(
    '/:idCurriculo',
    AuthMiddleware.validarToken,
    CurriculoController.remover
);

export default router;