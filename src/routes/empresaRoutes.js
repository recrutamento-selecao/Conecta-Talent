import { Router } from "express";
import AuthMiddleware from "../middlewares/authMiddleware.js";
import EmpresaMiddleware from "../middlewares/empresaMiddleware.js";
import EmpresaController from "../controllers/empresaController.js";

const router = Router();

router.get(
    "/meus-dados",
    AuthMiddleware.validarToken,
    EmpresaMiddleware.validarPerfil,
    EmpresaController.obterMeusDados
);

router.put(
    "/meus-dados",
    AuthMiddleware.validarToken,
    EmpresaMiddleware.validarPerfil,
    EmpresaController.atualizarMeusDados
);

export default router;