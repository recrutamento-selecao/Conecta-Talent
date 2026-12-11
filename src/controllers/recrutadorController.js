import RecrutadorService from "../services/recrutadorService.js";

class RecrutadorController {
    static async cadastrar(req, res) {
        const { nome, email, senha, cargo, status, permissoes } = req.body;

        if (!nome || !email || !senha || !cargo) {
            return res.status(400).json({
                erro: "Nome completo, e-mail, senha e cargo são obrigatórios."
            });
        }

        if (String(senha).trim().length < 6) {
            return res.status(400).json({
                erro: "A senha deve ter no mínimo 6 caracteres."
            });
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
}

export default RecrutadorController;