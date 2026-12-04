import { Router } from "express";
import vagaController from "../controllers/vagaController.js";
import AuthMiddleware from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/vagas", vagaController.listar);

router.post(
    "/vagas",
    AuthMiddleware.validarToken,
    vagaController.criar
);

export default router;