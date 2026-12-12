import { Router } from "express";
import AuthMiddleware from "../middlewares/authMiddleware.js";
import recrutadorMiddleware from "../middlewares/recrutadorMiddleware.js";
import VagaController from "../controllers/vagaController.js";

const router = Router();

router.post("/", AuthMiddleware.validarToken, recrutadorMiddleware, VagaController.criar);
router.get("/", AuthMiddleware.validarToken, recrutadorMiddleware, VagaController.listar);

export default router;