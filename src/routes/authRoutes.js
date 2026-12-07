import { Router } from "express";
import AuthController from "../controllers/authController.js";
import conn, { connAdmin } from "../config/database.js";

const router = Router();
const db = connAdmin || conn;

router.post("/cadastrar", (req, res) => AuthController.cadastrar(req, res));
router.post("/login", (req, res) => AuthController.login(req, res));

router.get("/me", async (req, res) => {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";

    if (!token) {
      return res.status(401).json({ erro: "Token não informado." });
    }

    const { data: authData, error: authError } = await conn.auth.getUser(token);
    if (authError || !authData?.user) {
      return res.status(401).json({ erro: "Token inválido ou expirado." });
    }

    const userId = authData.user.id;

    const [
      { data: usuarioDb, error: usuarioErr },
      { data: recrutadorDb, error: recrutadorErr },
      { data: empresaDb, error: empresaErr },
    ] = await Promise.all([
      db
        .from("usuario")
        .select("perfil_usuario, ativo")
        .eq("id_usuario", userId)
        .maybeSingle(),
      db
        .from("recrutador")
        .select("id_recrutador, cargo, id_empresa")
        .eq("id_usuario", userId)
        .maybeSingle(),
      db
        .from("empresa")
        .select("id_empresa")
        .eq("id_usuario", userId)
        .maybeSingle(),
    ]);

    if (usuarioErr || recrutadorErr || empresaErr) {
      console.error("Erro ao consultar perfis no /me:", {
        usuarioErr,
        recrutadorErr,
        empresaErr,
      });
      return res.status(500).json({ erro: "Erro ao consultar perfil do usuário." });
    }

    if (usuarioDb?.ativo === false) {
      return res.status(403).json({ erro: "Usuário inativo." });
    }

    let perfil = usuarioDb?.perfil_usuario?.toLowerCase() || null;

    if (recrutadorDb) {
      perfil = "recrutador";
    } else if (empresaDb) {
      perfil = "empresa";
    } else if (!perfil) {
      perfil = "candidato";
    }

    return res.status(200).json({
      id_usuario: userId,
      perfil,
      recrutador: recrutadorDb || null,
      empresa: empresaDb || null,
    });
  } catch (err) {
    console.error("Erro interno em /autenticacao/me:", err);
    return res.status(500).json({ erro: "Erro interno no servidor." });
  }
});

export default router;