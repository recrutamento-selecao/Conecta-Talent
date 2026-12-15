import CandidatoExperienciaModel from '../models/candidatoExperienciaModel.js';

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

class CandidatoExperienciaController {
    static async listar(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const experiencias = await CandidatoExperienciaModel.listarPorUsuario(idUsuario);
            return res.status(200).json({ experiencias });
        } catch (err) {
            const status = err.statusCode || 500;
            return res.status(status).json({
                erro: err.message || 'Erro ao listar experiências profissionais.'
            });
        }
    }

    static async criar(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const experiencia = await CandidatoExperienciaModel.criarParaUsuario(idUsuario, req.body || {});
            return res.status(201).json({
                mensagem: 'Experiência profissional cadastrada com sucesso.',
                experiencia
            });
        } catch (err) {
            const status = err.statusCode || 500;
            return res.status(status).json({
                erro: err.message || 'Erro ao cadastrar experiência profissional.'
            });
        }
    }

    static async atualizar(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const experiencia = await CandidatoExperienciaModel.atualizarParaUsuario(
                idUsuario,
                req.params.id,
                req.body || {}
            );

            return res.status(200).json({
                mensagem: 'Experiência profissional atualizada com sucesso.',
                experiencia
            });
        } catch (err) {
            const status = err.statusCode || 500;
            return res.status(status).json({
                erro: err.message || 'Erro ao atualizar experiência profissional.'
            });
        }
    }

    static async remover(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const removida = await CandidatoExperienciaModel.removerParaUsuario(idUsuario, req.params.id);
            return res.status(200).json({
                mensagem: 'Experiência profissional removida com sucesso.',
                experiencia: removida
            });
        } catch (err) {
            const status = err.statusCode || 500;
            return res.status(status).json({
                erro: err.message || 'Erro ao remover experiência profissional.'
            });
        }
    }
}

export default CandidatoExperienciaController;