import CandidatoModel from '../models/candidatoModel.js';
import { normalizarPerfilCandidato } from './candidatoPayload.js';

class CandidatoService {
    static async obterPerfil(clienteAutenticado, usuario) {
        const perfil = await CandidatoModel.obterPerfilCompleto(clienteAutenticado);
        return { perfil: perfil || null, email: usuario.email || '' };
    }

    static async salvarPerfil(clienteAutenticado, usuario, dados) {
        const perfil = normalizarPerfilCandidato(dados, usuario.email);
        return CandidatoModel.salvarPerfilCompleto(clienteAutenticado, perfil);
    }
}

export default CandidatoService;
