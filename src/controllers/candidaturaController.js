import CandidaturaModel from '../models/candidaturaModel.js';

function extrairIdUsuario(req) {
    return (
        req.usuario?.id_usuario ||
        req.usuario?.id ||
        req.usuario?.sub ||
        req.user?.id_usuario ||
        req.user?.id ||
        req.idUsuario ||
        null
    );
}

class CandidaturaController {
    static async listar(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const candidaturas = await CandidaturaModel.listarPorUsuario(idUsuario);
            return res.status(200).json({ candidaturas });
        } catch (err) {
            const status = err.statusCode || 500;
            return res.status(status).json({
                erro: err.message || 'Erro ao listar candidaturas.'
            });
        }
    }

    static async buscarPorId(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const candidatura = await CandidaturaModel.buscarPorId(idUsuario, req.params.id);
            return res.status(200).json({ candidatura });
        } catch (err) {
            const status = err.statusCode || 500;
            return res.status(status).json({
                erro: err.message || 'Erro ao buscar candidatura.'
            });
        }
    }

    static async criar(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const candidatura = await CandidaturaModel.candidatar(idUsuario, req.body || {});
            return res.status(201).json({
                mensagem: 'Candidatura enviada com sucesso.',
                candidatura
            });
        } catch (err) {
            const status = err.statusCode || 500;
            return res.status(status).json({
                erro: err.message || 'Erro ao realizar candidatura.'
            });
        }
    }

    static async remover(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const ids = req.params?.id ? [req.params.id] : req.body?.ids;
            const removidas = await CandidaturaModel.excluir(idUsuario, ids);

            return res.status(200).json({
                mensagem: 'Candidatura removida com sucesso.',
                removidas
            });
        } catch (err) {
            const status = err.statusCode || 500;
            return res.status(status).json({
                erro: err.message || 'Erro ao remover candidatura.'
            });
        }
    }
}

export default CandidaturaController;