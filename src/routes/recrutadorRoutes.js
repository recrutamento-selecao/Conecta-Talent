import { Router } from "express";
import AuthMiddleware from "../middlewares/authMiddleware.js";
import EmpresaMiddleware from "../middlewares/empresaMiddleware.js";
import RecrutadorController from "../controllers/recrutadorController.js";

const router = Router();

router.post(
    "/",
    AuthMiddleware.validarToken,
    EmpresaMiddleware.validarPerfil,
    RecrutadorController.cadastrar
);

router.get(
    "/",
    AuthMiddleware.validarToken,
    EmpresaMiddleware.validarPerfil,
    RecrutadorController.listar
);

router.delete(
    "/:idUsuario",
    AuthMiddleware.validarToken,
    EmpresaMiddleware.validarPerfil,
    RecrutadorController.excluir
);

export default router;