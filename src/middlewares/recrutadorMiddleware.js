import AuthService from "../services/authService.js";

async function recrutadorMiddleware(req, res, next) {
  try {
    const idUsuario = req.user?.id || req.usuario?.id;

    if (!idUsuario) {
      return res.status(401).json({
        erro: "Usuário não autenticado.",
      });
    }

    const usuario = await AuthService.buscarPorIdUsuario(idUsuario);
    const perfil = String(usuario?.perfil_usuario || "").toLowerCase();

    if (perfil !== "recrutador") {
      return res.status(403).json({
        erro: "Acesso permitido apenas para recrutadores.",
      });
    }

    req.usuarioPerfil = usuario;
    return next();
  } catch (erro) {
    return res.status(500).json({
      erro: `Erro ao validar perfil de recrutador: ${erro.message}`,
    });
  }
}

export default recrutadorMiddleware;