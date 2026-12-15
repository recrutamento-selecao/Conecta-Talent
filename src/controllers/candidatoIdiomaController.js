import CandidatoIdiomaModel from '../models/candidatoIdiomaModel.js';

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

class CandidatoIdiomaController {
    static async listar(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const idiomas = await CandidatoIdiomaModel.listarPorUsuario(idUsuario);
            return res.status(200).json({ idiomas });
        } catch (err) {
            const status = err.statusCode || 500;
            return res.status(status).json({
                erro: err.message || 'Erro ao listar idiomas.'
            });
        }
    }

    static async criar(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const idioma = await CandidatoIdiomaModel.criarParaUsuario(idUsuario, req.body || {});
            return res.status(201).json({
                mensagem: 'Idioma cadastrado com sucesso.',
                idioma
            });
        } catch (err) {
            const status = err.statusCode || 500;
            return res.status(status).json({
                erro: err.message || 'Erro ao cadastrar idioma.'
            });
        }
    }

    static async atualizar(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const idioma = await CandidatoIdiomaModel.atualizarParaUsuario(
                idUsuario,
                req.params.id,
                req.body || {}
            );

            return res.status(200).json({
                mensagem: 'Idioma atualizado com sucesso.',
                idioma
            });
        } catch (err) {
            const status = err.statusCode || 500;
            return res.status(status).json({
                erro: err.message || 'Erro ao atualizar idioma.'
            });
        }
    }

    static async remover(req, res) {
        try {
            const idUsuario = extrairIdUsuario(req);
            if (!idUsuario) {
                return res.status(401).json({ erro: 'Usuário não autenticado.' });
            }

            const removido = await CandidatoIdiomaModel.removerParaUsuario(idUsuario, req.params.id);
            return res.status(200).json({
                mensagem: 'Idioma removido com sucesso.',
                idioma: removido
            });
        } catch (err) {
            const status = err.statusCode || 500;
            return res.status(status).json({
                erro: err.message || 'Erro ao remover idioma.'
            });
        }
    }
}

export default CandidatoIdiomaController;