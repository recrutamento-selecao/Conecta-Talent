import CandidatoDiversidadeModel from '../models/candidatoDiversidadeModel.js';

function extrairIdUsuario(req) {
    return (
        req.usuario?.id_usuario ||
        req.usuario?.id ||
        req.user?.id_usuario ||
        req.user?.id ||
        req.idUsuario ||
        null
    );
}

class CandidatoDiversidadeController {
    static async obter(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const diversidade = await CandidatoDiversidadeModel.buscarPorUsuario(idUsuario);
            return res.status(200).json({ diversidade });
        } catch (err) {
            const status = err.statusCode || 500;
            return res.status(status).json({
                erro: err.message || 'Erro ao buscar dados de diversidade.'
            });
        }
    }

    static async salvar(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const diversidade = await CandidatoDiversidadeModel.salvarParaUsuario(idUsuario, req.body || {});
            return res.status(200).json({
                mensagem: 'Informações de diversidade salvas com sucesso.',
                diversidade
            });
        } catch (err) {
            const status = err.statusCode || 500;
            return res.status(status).json({
                erro: err.message || 'Erro ao salvar dados de diversidade.'
            });
        }
    }
}

export default CandidatoDiversidadeController;