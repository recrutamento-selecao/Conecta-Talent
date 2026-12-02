import vagaService from "../services/vagaService.js";

class VagaController {
    static async criar(req, res) {
        try {
            const id_usuario = req.usuario?.id;

            if (!id_usuario) {
                return res.status(401).json({ erro: "Usuário não autenticado" });
            }

            const vaga = await vagaService.criarVaga(id_usuario, req.body);

            return res.status(201).json({
                mensagem: "Vaga cadastrada com sucesso!",
                vaga
            });
        } catch (erro) {
            return res.status(400).json({
                erro: `Falha ao cadastrar vaga: ${erro.message}`
            });
        }
    }
}

export default VagaController;