import CandidatoCertificadoModel from '../models/candidatoCertificadoModel.js';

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

class CandidatoCertificadoController {
    static async listar(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const certificados = await CandidatoCertificadoModel.listarPorUsuario(idUsuario);
            return res.status(200).json({ certificados });
        } catch (err) {
            const status = err.statusCode || 500;
            return res.status(status).json({
                erro: err.message || 'Erro ao buscar cursos e certificados.'
            });
        }
    }

    static async criar(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const certificado = await CandidatoCertificadoModel.criarParaUsuario(idUsuario, req.body || {});
            return res.status(201).json({
                mensagem: 'Curso/certificado salvo com sucesso.',
                certificado
            });
        } catch (err) {
            const status = err.statusCode || 500;
            return res.status(status).json({
                erro: err.message || 'Erro ao salvar curso/certificado.'
            });
        }
    }

    static async remover(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            await CandidatoCertificadoModel.removerParaUsuario(idUsuario, req.params.id);
            return res.status(200).json({
                mensagem: 'Curso/certificado removido com sucesso.'
            });
        } catch (err) {
            const status = err.statusCode || 500;
            return res.status(status).json({
                erro: err.message || 'Erro ao remover curso/certificado.'
            });
        }
    }
}

export default CandidatoCertificadoController;