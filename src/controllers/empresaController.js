import EmpresaService from "../services/empresaService.js";

class EmpresaController {
    static async obterMeusDados(req, res) {
        try {
            const dados = await EmpresaService.obterDadosEmpresa(req.usuario);
            return res.status(200).json(dados);
        } catch (err) {
            return res.status(400).json({
                erro: err.message || "Erro ao carregar dados da empresa.",
                detalhe: err.details || err.hint || err.code || null
            });
        }
    }

    static async atualizarMeusDados(req, res) {
        try {
            const dadosAtualizados = await EmpresaService.salvarDadosEmpresa(req.usuario, req.body);
            return res.status(200).json({
                mensagem: "Dados da empresa atualizados com sucesso!",
                dados: dadosAtualizados
            });
        } catch (err) {
            return res.status(400).json({
                erro: err.message || "Erro ao atualizar dados da empresa.",
                detalhe: err.details || err.hint || err.code || null
            });
        }
    }

    static async completarPerfil(req, res) {
        try {
            const idUsuario = req.usuario?.id ?? req.usuario?.id_usuario;
            if (!idUsuario) {
                return res.status(401).json({
                    erro: "Utilizador não autenticado."
                });
            }

            const resultado = await EmpresaService.completarPerfil(idUsuario, req.body);
            return res.status(201).json({
                mensagem: "Perfil da empresa completado com sucesso!",
                ...resultado
            });
        } catch (err) {
            return res.status(400).json({
                erro: err.message || "Erro ao completar perfil da empresa.",
                detalhe: err.details || err.hint || err.code || null
            });
        }
    }
}

export default EmpresaController;