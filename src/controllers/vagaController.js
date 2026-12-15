import VagaService from "../services/vagaService.js";

class VagaController {
    static async listarPublicas(req, res) {
        try {
            const dados = await VagaService.listarPublicas();
            return res.status(200).json(dados);
        } catch (erro) {
            return res.status(erro.status || (erro.code === "P0001" || erro.code === "23503" ? 409 : 500)).json({ erro: erro.status || erro.code === "P0001" ? erro.message : "Não foi possível realizar a operação." });
        }
    }

    static async listarEmpresa(req, res) {
        try {
            const dados = await VagaService.listarEmpresa(req.usuario.id);
            return res.status(200).json(dados);
        } catch (erro) {
            return res.status(erro.status || (erro.code === "P0001" || erro.code === "23503" ? 409 : 500)).json({ erro: erro.status || erro.code === "P0001" ? erro.message : "Não foi possível realizar a operação." });
        }
    }

    static async listarMinhas(req, res) {
        try {
            const dados = await VagaService.listarMinhas(req.recrutador);
            return res.status(200).json(dados);
        } catch (erro) {
            return res.status(erro.status || (erro.code === "P0001" || erro.code === "23503" ? 409 : 500)).json({ erro: erro.status || erro.code === "P0001" ? erro.message : "Não foi possível realizar a operação." });
        }
    }

    static async listarUnidades(req, res) {
        try {
            const dados = await VagaService.listarUnidades(req.recrutador);
            return res.status(200).json(dados);
        } catch (erro) {
            return res.status(erro.status || (erro.code === "P0001" || erro.code === "23503" ? 409 : 500)).json({ erro: erro.status || erro.code === "P0001" ? erro.message : "Não foi possível realizar a operação." });
        }
    }

    static async criar(req, res) {
        try {
            const dados = await VagaService.criar(req.recrutador, req.body);
            return res.status(201).json(dados);
        } catch (erro) {
            return res.status(erro.status || (erro.code === "P0001" || erro.code === "23503" ? 409 : 500)).json({ erro: erro.status || erro.code === "P0001" ? erro.message : "Não foi possível realizar a operação." });
        }
    }

    static async duplicar(req,res) {
        try { return res.status(201).json(await VagaService.duplicar(req.recrutador,req.params.id)); }
        catch(erro){ return res.status(erro.status || 400).json({erro:erro.message}); }
    }
    static async buscar(req, res) {
        try { return res.json(await VagaService.buscar(req.recrutador, req.params.id)); }
        catch (erro) { return res.status(erro.status || 500).json({ erro: erro.status ? erro.message : 'Falha na consulta.' }); }
    }
    static async atualizar(req, res) {
        try {
            const dados = await VagaService.atualizar(req.recrutador, req.params.id, req.body);
            return res.status(200).json(dados);
        } catch (erro) {
            return res.status(erro.status || (erro.code === "P0001" || erro.code === "23503" ? 409 : 500)).json({ erro: erro.status || erro.code === "P0001" ? erro.message : "Não foi possível realizar a operação." });
        }
    }

    static async excluir(req, res) {
        try {
            await VagaService.excluir(req.recrutador, req.params.id);
            return res.status(204).end();
        } catch (erro) {
            return res.status(erro.status || (erro.code === "P0001" || erro.code === "23503" ? 409 : 500)).json({ erro: erro.status || erro.code === "P0001" ? erro.message : "Não foi possível realizar a operação." });
        }
    }

    static async identificarRecrutador(req, res, next) {
        try {
            req.recrutador = await VagaService.identificarAtor(req.usuario);
            return next();
        } catch (erro) {
            return res.status(erro.status || 500).json({ erro: erro.status ? erro.message : 'Não foi possível identificar o recrutador.' });
        }
    }
}

export default VagaController;
