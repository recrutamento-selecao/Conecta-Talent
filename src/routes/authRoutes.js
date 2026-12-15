import { Router } from 'express';
import AuthController from '../controllers/authController.js';
import EmpresaController from '../controllers/empresaController.js';
import CandidatoPerfilController from '../controllers/candidatoPerfilController.js';
import AuthMiddleware from '../middlewares/authMiddleware.js';
import EmpresaMiddleware from '../middlewares/empresaMiddleware.js';

const router = Router();

router.post('/login', AuthController.login);
router.post('/oauth', AuthController.loginOAuth);
router.post('/cadastro/candidato', AuthController.cadastrarCandidato);
router.post('/cadastro/empresa', AuthController.cadastrarEmpresa);

router.post(
    '/empresa/completar-perfil',
    AuthMiddleware.validarToken,
    EmpresaMiddleware.validarPerfil,
    EmpresaController.completarPerfil
);

router.get(
    '/candidato/perfil',
    AuthMiddleware.validarToken,
    CandidatoPerfilController.obterPerfil
);

router.put(
    '/candidato/perfil',
    AuthMiddleware.validarToken,
    CandidatoPerfilController.salvarPerfil
);

export default router;