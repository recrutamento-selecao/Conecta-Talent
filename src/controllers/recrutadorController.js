import RecrutadorService from "../services/recrutadorService.js";

class RecrutadorController {
    static async cadastrar(req, res) {
        const { nome, email, senha, confirmarSenha, cargo, status, permissoes } = req.body;

        if (!String(nome || "").trim() || !String(email || "").trim() || !String(cargo || "").trim()) {
            return res.status(400).json({
                erro: "Nome completo, e-mail e cargo são obrigatórios."
            });
        }

        if (senha !== undefined && senha !== null && String(senha).length > 0) {
            const senhaStr = String(senha);
            const validador =
                senhaStr.length >= 8 &&
                /[a-z]/.test(senhaStr) &&
                /[A-Z]/.test(senhaStr) &&
                /\d/.test(senhaStr) &&
                /[^A-Za-z0-9]/.test(senhaStr);

            if (!validador) {
                return res.status(400).json({
                    erro: "A senha deve ter no mínimo 8 caracteres e incluir letra maiúscula, minúscula, número e símbolo."
                });
            }

            if (confirmarSenha !== undefined && senhaStr !== String(confirmarSenha)) {
                return res.status(400).json({
                    erro: "A senha e a confirmação de senha não coincidem."
                });
            }
        }

        try {
            const resultado = await RecrutadorService.cadastrar(req.usuario.id, {
                nome,
                email,
                senha,
                cargo,
                status,
                permissoes
            });

            return res.status(201).json({
                mensagem: "Recrutador cadastrado com sucesso!",
                perfil: "recrutador",
                perfil_usuario: "Recrutador",
                user: resultado.user,
                usuario: resultado.usuario,
                recrutador: resultado.recrutador
            });
        } catch (err) {
            return res.status(400).json({
                erro: err.message || "Erro ao cadastrar recrutador."
            });
        }
    }

    static async listar(req, res) {
        try {
            const recrutadores = await RecrutadorService.listarDaEmpresa(req.usuario.id);
            return res.status(200).json({ recrutadores });
        } catch (err) {
            return res.status(400).json({
                erro: err.message || "Erro ao listar recrutadores."
            });
        }
    }

    static async excluir(req, res) {
        try {
            const { idUsuario } = req.params;
            const resultado = await RecrutadorService.excluirDaEmpresa(req.usuario.id, idUsuario);
            return res.status(200).json(resultado);
        } catch (err) {
            return res.status(400).json({
                erro: err.message || "Erro ao excluir recrutador."
            });
        }
    }
}

export default RecrutadorController;