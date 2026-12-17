import OAuthCandidatoController from '../controllers/oauthCandidatoController.js';
import { Router } from 'express';
import AuthController from '../controllers/authController.js';
import EmpresaController from '../controllers/empresaController.js';
import AuthMiddleware from '../middlewares/authMiddleware.js';
import EmpresaMiddleware from '../middlewares/empresaMiddleware.js';

const router = Router();

router.post('/login', AuthController.login);
// Início OAuth ocorre no SDK do navegador para criar e guardar o verificador PKCE.
router.post('/oauth', (_req,res) => res.status(410).json({erro:'Inicie o acesso social pela tela de login atualizada.'}));
router.get('/oauth/candidato', AuthMiddleware.validarTokenOAuth, OAuthCandidatoController.status);
router.post('/candidato/completar-perfil', AuthMiddleware.validarTokenOAuth, OAuthCandidatoController.completar);
router.post('/cadastro/candidato', AuthController.cadastrarCandidato);
router.post('/cadastro/empresa', AuthController.cadastrarEmpresa);

router.post(
    '/empresa/completar-perfil',
    AuthMiddleware.validarToken,
    EmpresaMiddleware.validarPerfil,
    EmpresaController.completarPerfil
);

router.put('/empresa/dados', AuthMiddleware.validarToken, EmpresaMiddleware.validarPerfil, AuthController.atualizarDadosEmpresa);

export default router;