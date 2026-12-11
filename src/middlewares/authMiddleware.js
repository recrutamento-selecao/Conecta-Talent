import conn from "../config/database.js";
 
export async function autenticar(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const [tipo, token] = header.split(" ");
 
    if (tipo !== "Bearer" || !token) {
      return res.status(401).json({ mensagem: "Token não informado.", codigo: "TOKEN_AUSENTE" });
    }
 
    const { data, error } = await conn.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({ mensagem: "Token inválido.", codigo: "TOKEN_INVALIDO" });
    }
 
    const authUser = data.user;
 
    // Busca o perfil na tabela usuario — fonte da verdade do tipo e da empresa
    const { data: perfil, error: erroPerfil } = await conn
      .from("usuario")
      .select("id, email, tipo, id_empresa")
      .eq("id", authUser.id)
      .maybeSingle();
 
    if (erroPerfil) {
      console.error("[authMiddleware] erro ao buscar perfil:", erroPerfil);
      return res.status(500).json({ mensagem: "Erro ao buscar perfil." });
    }
 
    if (!perfil) {
      return res.status(401).json({ mensagem: "Perfil não encontrado.", codigo: "PERFIL_AUSENTE" });
    }
 
    // Fallback: se a tabela não tiver tipo, tenta o metadata
    const tipoFinal = perfil.tipo ?? authUser.user_metadata?.tipo ?? null;
 
    if (!tipoFinal) {
      return res.status(403).json({ mensagem: "Perfil sem tipo definido.", codigo: "TIPO_AUSENTE" });
    }
 
    req.usuario = {
      id: perfil.id,
      email: perfil.email ?? authUser.email,
      tipo: tipoFinal,
      id_empresa: perfil.id_empresa ?? authUser.user_metadata?.id_empresa ?? null,
    };
 
    return next();
  } catch (erro) {
    console.error("[authMiddleware] erro:", erro);
    return res.status(500).json({ mensagem: "Erro ao validar autenticação." });
  }
}
 
export default { autenticar };
 