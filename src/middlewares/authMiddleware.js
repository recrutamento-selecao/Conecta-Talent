import { supabase } from "../config/supabase.js";

function ehErroDeRede(mensagem = "") {
    const msg = String(mensagem || "").toLowerCase();
    return (
        msg.includes("fetch failed") ||
        msg.includes("network") ||
        msg.includes("enotfound") ||
        msg.includes("econnrefused") ||
        msg.includes("etimedout") ||
        msg.includes("socket")
    );
}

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

            let resultado = await supabase.auth.getUser(token);

            if (resultado.error && ehErroDeRede(resultado.error.message)) {
                await new Promise((resolve) => setTimeout(resolve, 250));
                resultado = await supabase.auth.getUser(token);
            }

            const { data, error } = resultado;

            if (error) {
                if (ehErroDeRede(error.message)) {
                    return res.status(503).json({
                        erro: `Falha de comunicação com o serviço de autenticação: ${error.message}`
                    });
                }

                return res.status(401).json({
                    erro: `Token inválido ou expirado: ${error.message || "sessão não encontrada"}`
                });
            }

            if (!data?.user) {
                return res.status(401).json({
                    erro: "Token inválido ou expirado: sessão não encontrada"
                });
            }

            req.usuario = data.user;
            req.user = data.user;
            req.token = token;
            return next();
        } catch (err) {
            const status = ehErroDeRede(err?.message) ? 503 : 500;
            return res.status(status).json({
                erro: `Erro ao validar a autenticação: ${err.message}`
            });
        }
    }
}

export default AuthMiddleware;