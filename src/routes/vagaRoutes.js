import { Router } from "express";
import VagaController from "../controllers/vagaController.js";
import AuthMiddleware from "../middlewares/authMiddleware.js";
import recrutadorMiddleware from "../middlewares/recrutadorMiddleware.js";

const router = Router();

router.get("/vagas", VagaController.listar);

router.post(
    "/criar/vagas",
    AuthMiddleware.validarToken,
    recrutadorMiddleware,
    VagaController.criar
);

export default router;