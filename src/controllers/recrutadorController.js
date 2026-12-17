import RecrutadorService from "../services/recrutadorService.js";

class RecrutadorController {
    static async listar(req, res) {
        try {
            const dados = await RecrutadorService.listar(req.idEmpresa);
            return res.status(200).json(dados);
        } catch (erro) {
            return res.status(erro.status || 500).json({ erro: erro.status ? erro.message : "Não foi possível realizar a operação." });
        }
    }

    static async criar(req, res) {
        try {
            const dados = await RecrutadorService.criar(req.idEmpresa, req.body);
            return res.status(201).json(dados);
        } catch (erro) {
            return res.status(erro.status || 500).json({ erro: erro.status ? erro.message : "Não foi possível realizar a operação." });
        }
    }

    static async atualizar(req, res) {
        try {
            const dados = await RecrutadorService.atualizar(req.idEmpresa, req.params.id, req.body);
            return res.status(200).json(dados);
        } catch (erro) {
            return res.status(erro.status || 500).json({ erro: erro.status ? erro.message : "Não foi possível realizar a operação." });
        }
    }

    static async reenviarAcesso(req, res) {
        try {
            await RecrutadorService.reenviarAcesso(req.idEmpresa, req.params.id);
            return res.status(204).end();
        } catch (erro) {
            return res.status(erro.status || 500).json({ erro: erro.status ? erro.message : 'Não foi possível enviar o link.' });
        }
    }

    static async desativar(req, res) {
        try {
            await RecrutadorService.desativar(req.idEmpresa, req.params.id);
            return res.status(204).end();
        } catch (erro) {
            return res.status(erro.status || 500).json({ erro: erro.status ? erro.message : "Não foi possível realizar a operação." });
        }
    }

}

export default RecrutadorController;
