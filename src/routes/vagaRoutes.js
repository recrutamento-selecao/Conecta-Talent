import { Router } from "express";
import AuthMiddleware from "../middlewares/authMiddleware.js";
import recrutadorMiddleware from "../middlewares/recrutadorMiddleware.js";
import VagaController from "../controllers/vagaController.js";
import { supabaseAdmin } from "../config/supabase.js";

const router = Router();

async function autorizarLeituraVagas(req, res, next) {
  try {
    const idUsuario = req.user?.id || req.usuario?.id;

    if (!idUsuario) {
      return res.status(401).json({ erro: "Usuário não autenticado." });
    }

    const { data: usuarioDb, error: erroUsuario } = await supabaseAdmin
      .from("usuario")
      .select("id_usuario, perfil_usuario, ativo")
      .eq("id_usuario", idUsuario)
      .maybeSingle();

    if (erroUsuario) {
      return res.status(500).json({
        erro: `Erro ao validar perfil: ${erroUsuario.message}`
      });
    }

    if (usuarioDb && usuarioDb.ativo === false) {
      return res.status(403).json({
        erro: "Usuário inativo. Entre em contato com o administrador."
      });
    }

    const meta = req.usuario?.user_metadata || req.user?.user_metadata || {};
    const perfilEfetivo = String(
      usuarioDb?.perfil_usuario || meta.perfil_usuario || meta.perfil || ""
    )
      .trim()
      .toLowerCase();

    if (perfilEfetivo === "recrutador") {
      return recrutadorMiddleware(req, res, next);
    }

    if (perfilEfetivo === "empresa") {
      req.perfilEfetivo = "empresa";
      req.usuarioPerfil = usuarioDb || { id_usuario: idUsuario, perfil_usuario: "Empresa" };
      return next();
    }

    return res.status(403).json({
      erro: "Acesso permitido apenas para recrutadores e empresas."
    });
  } catch (err) {
    return res.status(500).json({
      erro: err.message || "Erro ao validar permissão de leitura de vagas."
    });
  }
}

router.post("/", AuthMiddleware.validarToken, recrutadorMiddleware, VagaController.criar);
router.get("/", AuthMiddleware.validarToken, autorizarLeituraVagas, VagaController.listar);
router.get("/publicas", VagaController.listarPublicas);

export default router;