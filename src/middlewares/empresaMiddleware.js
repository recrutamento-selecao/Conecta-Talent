import AuthService from "../services/authService.js";

class EmpresaMiddleware {
    static async validarPerfil(req, res, next) {
        try {
            const idUsuario = req.usuario?.id;
            if (!idUsuario) {
                return res.status(401).json({
                    erro: "Usuário não autenticado."
                });
            }

            const perfil = await AuthService.buscarPorIdUsuario(idUsuario);
            const perfilBanco = String(perfil?.perfil_usuario || "").toLowerCase();
            const perfilMetadata = String(
                req.usuario?.user_metadata?.perfil || req.usuario?.user_metadata?.perfil_usuario || ""
            ).toLowerCase();

            const perfilFinal = perfilBanco || perfilMetadata;

            if (!perfilFinal) {
                return res.status(403).json({
                    erro: "Usuário não encontrado no sistema, portanto, não possui um perfil."
                });
            }

            if (perfilFinal !== "empresa") {
                return res.status(403).json({
                    erro: "Acesso permitido apenas para o perfil Empresa."
                });
            }

            req.usuarioPerfil = perfil || { id_usuario: idUsuario, perfil_usuario: "Empresa" };
            return next();
        } catch (error) {
            return res.status(500).json({
                erro: `Erro ao validar perfil de empresa: ${error.message}`
            });
        }
    }
}

export default EmpresaMiddleware;