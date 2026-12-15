import { supabaseAdmin } from "../config/supabase.js";

async function recrutadorMiddleware(req, res, next) {
  try {
    const idUsuario = req.user?.id || req.usuario?.id;

    if (!idUsuario) {
      return res.status(401).json({
        erro: "Usuário não autenticado."
      });
    }

    const { data: usuarioDb, error: erroUsuario } = await supabaseAdmin
      .from("usuario")
      .select("id_usuario, perfil_usuario, ativo, data_registro")
      .eq("id_usuario", idUsuario)
      .maybeSingle();

    if (erroUsuario) {
      return res.status(500).json({
        erro: `Erro ao validar perfil de recrutador: ${erroUsuario.message}`
      });
    }

    if (usuarioDb && usuarioDb.ativo === false) {
      return res.status(403).json({
        erro: "Usuário inativo. Entre em contato com o administrador."
      });
    }

    const { data: recrutadorDb, error: erroRecrutador } = await supabaseAdmin
      .from("recrutador")
      .select("id_recrutador, cargo, id_usuario, id_empresa")
      .eq("id_usuario", idUsuario)
      .maybeSingle();

    if (erroRecrutador) {
      return res.status(500).json({
        erro: `Erro ao buscar vínculo de recrutador: ${erroRecrutador.message}`
      });
    }

    const meta = req.usuario?.user_metadata || req.user?.user_metadata || {};
    const perfilMeta = meta.perfil_usuario || meta.perfil || meta.tipo_usuario || "";

    const perfilEfetivo = String(
      usuarioDb?.perfil_usuario || (recrutadorDb ? "Recrutador" : perfilMeta) || ""
    ).toLowerCase();

    if (perfilEfetivo !== "recrutador") {
      return res.status(403).json({
        erro: "Acesso permitido apenas para recrutadores."
      });
    }

    req.usuarioPerfil = {
      ...(usuarioDb || {}),
      id_usuario: idUsuario,
      perfil_usuario: usuarioDb?.perfil_usuario || "Recrutador"
    };
    req.recrutador = recrutadorDb || null;

    return next();
  } catch (erro) {
    return res.status(500).json({
      erro: `Erro ao validar perfil de recrutador: ${erro.message}`
    });
  }
}

export default recrutadorMiddleware;