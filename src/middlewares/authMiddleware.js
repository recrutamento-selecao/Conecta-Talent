import UsuarioModel from "../models/usuarioModel.js";
import { supabase, criarClienteAutenticado } from "../config/supabase.js";

class AuthMiddleware {
    static async validarTokenOAuth(req,res,next) {
        try {
            const token = (req.headers.authorization || '').match(/^Bearer (\S+)$/i)?.[1];
            if (!token) return res.status(401).json({erro:'Sessão de autenticação ausente.'});
            const {data,error} = await supabase.auth.getUser(token);
            if (error || !data?.user) return res.status(401).json({erro:'Sessão inválida ou expirada.'});
            // O JWT já foi validado pelo Auth; só então verificamos o nível de garantia.
            const claims = JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString());
            if (claims.aal !== 'aal2') return res.status(403).json({erro:'Conclua a autenticação em dois fatores.'});
            req.usuario = data.user;
            req.token = token;
            next();
        } catch { return res.status(401).json({erro:'Não foi possível validar a sessão.'}); }
    }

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

            const claims=JSON.parse(Buffer.from(token.split(".")[1],"base64url").toString());
            if(claims.aal!=="aal2") return res.status(403).json({erro:"Conclua a autenticação em dois fatores."});
            const perfil = await UsuarioModel.buscarPorId(data.user.id);
            if (!perfil || perfil.ativo !== true) {
                return res.status(403).json({ erro: "Perfil inexistente ou inativo." });
            }
            req.usuario = { ...data.user, perfil_usuario: perfil.perfil_usuario, perfil: perfil.perfil_usuario };
            req.usuarioPerfil = perfil;
            req.supabase = criarClienteAutenticado(token);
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

export const exigirAutenticacao = AuthMiddleware.validarToken;
export function exigirPerfil(...perfis) {
    return (req, res, next) => {
        if (!perfis.includes(req.usuario?.perfil_usuario)) {
            return res.status(403).json({ erro: "Perfil sem autorização." });
        }
        return next();
    };
}
