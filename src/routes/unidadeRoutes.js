import express from "express";
import AuthMiddleware from "../middlewares/authMiddleware.js";
import {
  adicionarUnidade,
  listarUnidades,
  editarUnidade,
  excluirUnidade
} from "../controllers/unidadeController.js";

const router = express.Router();

router.use(AuthMiddleware.validarToken);

router.get("/", listarUnidades);
router.post("/", adicionarUnidade);
router.put("/:id", editarUnidade);
router.delete("/:id", excluirUnidade);

export default router;