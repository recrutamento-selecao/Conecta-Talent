import CandidatoService from '../services/candidatoService.js';

class CandidatoController {
    static async obterPerfil(req, res) {
        try {
            const dados = await CandidatoService.obterPerfil(req.supabase, req.usuario);
            return res.json(dados);
        } catch (erro) {
            return res.status(500).json({ erro: 'Não foi possível consultar o perfil.' });
        }
    }

    static async atualizarPerfil(req, res) {
        try {
            const perfil = await CandidatoService.salvarPerfil(req.supabase, req.usuario, req.body);
            return res.json({ mensagem: 'Perfil salvo com sucesso.', perfil });
        } catch (erro) {
            return res.status(400).json({ erro: 'Não foi possível salvar o perfil. Verifique os dados.' });
        }
    }
}

export default CandidatoController;
