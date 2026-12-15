import AuthMiddleware from './authMiddleware.js';
import EmpresaMiddleware from './empresaMiddleware.js';
import EmpresaModel from '../models/empresaModel.js';

// Reutiliza os middlewares da branch integracao, acrescentando o vínculo da empresa.
export function empresaAutenticada(req, res, next) {
    return AuthMiddleware.validarToken(req, res, () => {
        return EmpresaMiddleware.validarPerfil(req, res, async () => {
            try {
                const empresa = await EmpresaModel.buscarPorUsuarioPerfilEmpresa(req.usuario.id);
                if (!empresa) return res.status(403).json({ erro: 'Empresa não identificada.' });
                req.idEmpresa = empresa.id_empresa;
                return next();
            } catch (erro) {
                return res.status(500).json({ erro: 'Não foi possível identificar a empresa.' });
            }
        });
    });
}
