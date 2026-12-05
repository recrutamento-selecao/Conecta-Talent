router.get("/me", async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ erro: "Token não informado." });
    }

    const token = authHeader.split(" ")[1];
    const { data: authData, error: authError } = await conn.auth.getUser(token);

    if (authError || !authData?.user) {
      return res.status(401).json({ erro: "Token inválido ou expirado." });
    }

    const userId = authData.user.id;

    const { data: usuarioDb } = await conn
      .from("usuario")
      .select("perfil_usuario, ativo")
      .eq("id_usuario", userId)
      .maybeSingle();

    const { data: recrutadorDb } = await conn
      .from("recrutador")
      .select("id_recrutador, cargo, id_empresa")
      .eq("id_usuario", userId)
      .maybeSingle();

    const { data: empresaDb } = await conn
      .from("empresa")
      .select("id_empresa")
      .eq("id_usuario", userId)
      .maybeSingle();

    let perfilDetectado = usuarioDb?.perfil_usuario?.toLowerCase() || null;

    if (recrutadorDb) {
      perfilDetectado = "recrutador";
    } else if (empresaDb && !perfilDetectado) {
      perfilDetectado = "empresa";
    }

    if (!perfilDetectado) {
      perfilDetectado = "candidato";
    }

    return res.status(200).json({
      perfil: perfilDetectado,
      recrutador: recrutadorDb || null,
      empresa: empresaDb || null,
    });
  } catch (err) {
    console.error("Erro ao buscar perfil do usuário:", err);
    return res.status(500).json({ erro: "Erro interno no servidor." });
  }
});