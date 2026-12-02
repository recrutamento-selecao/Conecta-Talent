import conn from "../config/database.js";

class AuthMiddleware {
    static async validarToken(req, res, next) {
        try {
            const authorization = req.headers.authorization;

            if (!authorization?.startsWith("Bearer ")) {
                return res.status(401).json({
                    mensagem: "Token não informado"
                });
            }

            const tokenExtraction = authorization.slice(7);
            const { data, error } = await conn.auth.getUser(tokenExtraction);

            if (error || !data?.user) {
                return res.status(401).json({
                    mensagem: `Token inválido ou expirado: ${error?.message ?? "usuário não encontrado"}`
                });
            }

            req.usuario = data.user;
            return next();
        } catch (erro) {
            return res.status(500).json({
                mensagem: `Erro ao validar autenticação: ${erro.message}`
            });
        }
    }
}

export default AuthMiddleware;