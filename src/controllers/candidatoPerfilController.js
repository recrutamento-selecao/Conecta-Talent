import CurriculoPerfilModel from "../models/curriculoPerfilModel.js";

class CandidatoPerfilController {
    static async obterPerfil(req, res) {
        try {
            const perfil = await CurriculoPerfilModel.buscarPorUsuario(req.usuario.id);
            if (!perfil) {
                return res.status(404).json({ erro: "Candidato não encontrado." });
            }

            return res.status(200).json({
                email: req.usuario.email || "",
                metadata: req.usuario.user_metadata || {},
                candidato: perfil
            });
        } catch (err) {
            return res.status(400).json({ erro: err.message || "Erro ao carregar perfil." });
        }
    }

    static async salvarPerfil(req, res) {
        try {
            const atualizado = await CurriculoPerfilModel.salvarTudo(req.usuario.id, req.body);
            return res.status(200).json({
                mensagem: "Perfil atualizado com sucesso!",
                candidato: atualizado
            });
        } catch (err) {
            return res.status(400).json({ erro: err.message || "Erro ao salvar perfil." });
        }
    }
}

export default CandidatoPerfilController;