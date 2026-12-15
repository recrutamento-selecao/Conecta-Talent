import { supabase } from "../config/supabase.js";

class AuthMiddleware {
    static async validarToken(req, res, next) {
        try {
            const authorization = req.headers.authorization || "";
            if (!authorization.startsWith("Bearer ")) {
                return res.status(401).json({
                    erro: "Token de autenticação não fornecido."
                });
            }

            const token = authorization.slice(7).trim();
            if (!token) {
                return res.status(401).json({
                    erro: "Token de autenticação não fornecido."
                });
            }

            const { data, error } = await supabase.auth.getUser(token);

            if (error || !data?.user) {
                return res.status(401).json({
                    erro: `Token inválido ou expirado: ${error?.message || "sessão não encontrada"}`
                });
            }

            req.usuario = data.user;
            req.token = token;
            return next();
        } catch (err) {
            return res.status(500).json({
                erro: `Erro ao validar a autenticação: ${err.message}`
            });
        }
    }
}

export default AuthMiddleware;