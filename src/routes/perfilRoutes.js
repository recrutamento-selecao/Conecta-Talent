import { Router } from "express";
import AuthMiddleware from "../middlewares/authMiddleware.js";
import EmpresaController from "../controllers/empresaController.js";
import RecrutadorController from "../controllers/recrutadorController.js";
import AdministradorMiddleware from "../middlewares/administradorMiddleware.js";
import AdministradorController from "../controllers/administradorController.js";
import UnidadeController from "../controllers/unidadeController.js";
import EmpresaMiddleware from "../middlewares/empresaMiddleware.js";

const router = Router();

router.post(
  "/cadastrar/empresa",
  AuthMiddleware.validarToken,
  EmpresaMiddleware.validarperfil,
  EmpresaController.completarPerfil
);

router.post(
  "/cadastrar/recrutador",
  AuthMiddleware.validarToken,
  EmpresaMiddleware.validarperfil,
  RecrutadorController.completarPerfil
);

router.post(
  "/cadastrar/administrador",
  AuthMiddleware.validarToken,
  AdministradorMiddleware.validarAdministrador,
  AdministradorController.completarPerfil
);

router.post(
  "/cadastrar/unidade",
  UnidadeController.cadastrar
);

export default router;