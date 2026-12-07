import RecrutadorService from "../services/recrutadorService.js";
class RecrutadorController {
    static async completarPerfil(req, res) {
        try {
            const id_usuario = req.usuario?.id;

            if (!id_usuario) {
                return res
                    .status(401)
                    .json({ erro: "Usuário não autenticado" });
            }

            const recrutador = await RecrutadorService.completarPerfil(
                id_usuario,
                req.body
            );

            return res.status(201).json({
                mensagem: "Perfil de recrutador cadastrado com sucesso!",
                recrutador
            });
        } catch (erro) {
            return res.status(400).json({
                erro: `Falha ao cadastrar recrutador: ${erro.message}`
            });
        }
    }
}

export default RecrutadorController;