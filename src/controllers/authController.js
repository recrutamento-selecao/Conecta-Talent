import AuthService from "../services/authService.js";
import conn from "../config/database.js";

class AuthController {
  static async cadastrar(req, res) {
    try {
      const { nome, email, senha, tipo_usuario } = req.body;

      if (!nome || !email || !senha || !tipo_usuario) {
        return res.status(400).json({
          erro: "Preencha todos os campos obrigatórios",
        });
      }

      const tiposPermitidos = [
        "Recrutador",
        "Administrador",
        "Candidato",
        "Empresa",
      ];

      if (!tiposPermitidos.includes(tipo_usuario)) {
        return res.status(400).json({
          erro: "Tipo de usuário inválido",
        });
      }

      const resultado = await AuthService.cadastrar(
        nome,
        email,
        senha,
        tipo_usuario
      );

      return res.status(201).json({
        mensagem: "Cadastro feito com sucesso!",
        usuario: resultado.dadosUsuario,
        auth: resultado.auth.user,
        session: resultado.auth.session,
        requerConfirmacao: !resultado.auth.session,
      });
    } catch (erro) {
      return res.status(400).json({
        erro: `Falha ao cadastrar: ${erro.message}`,
      });
    }
  }

  static async login(req, res) {
    try {
      const { email, senha } = req.body;

      if (!email || !senha) {
        return res.status(400).json({
          erro: "Preencha todos os campos obrigatórios",
        });
      }

      const resultado = await AuthService.login(email, senha);
      const userId = resultado.user?.id;
      const dadosUsuario = await AuthService.buscarPorIdUsuario(userId);

      let perfilUsuario = dadosUsuario?.perfil_usuario || null;

      if (!perfilUsuario && userId) {
        const { data: recrutadorDb } = await conn
          .from("recrutador")
          .select("id_recrutador")
          .eq("id_usuario", userId)
          .maybeSingle();

        if (recrutadorDb) {
          perfilUsuario = "Recrutador";
        }
      }

      const usuarioFinal = {
        ...(resultado.user || {}),
        ...(dadosUsuario || {}),
        ...(perfilUsuario ? { perfil_usuario: perfilUsuario } : {}),
      };

      return res.status(200).json({
        mensagem: "Login feito com sucesso!",
        usuario: usuarioFinal,
        auth: resultado.user,
        token: resultado.session?.access_token ?? null,
        session: resultado.session ?? null,
      });
    } catch (erro) {
      return res.status(400).json({
        erro: `Falha ao logar: ${erro.message}`,
      });
    }
  }
}

export default AuthController;