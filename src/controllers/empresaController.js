import EmpresaService from "../services/empresaService.js";

class EmpresaController {
    static async completarPerfil(req, res) {
        try {
            const idUsuario = req.usuario?.id;
            if (!idUsuario) {
                return res.status(401).json({
                    erro: "Usuário não autenticado."
                });
            }

            const resultado = await EmpresaService.completarPerfil(idUsuario, req.body);
            return res.status(201).json({
                mensagem: "Perfil da empresa completado com sucesso!",
                ...resultado
            });
        } catch (err) {
            return res.status(400).json({
                erro: err.message || "Erro ao completar perfil da empresa."
            });
        }
    }
}

export default EmpresaController;