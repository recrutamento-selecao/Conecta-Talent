import UsuarioModel from '../models/usuarioModel.js';
import {supabase} from '../config/supabase.js';
import OAuthCandidatoController from '../controllers/oauthCandidatoController.js';
import { Router } from 'express';
import AuthController from '../controllers/authController.js';
import EmpresaController from '../controllers/empresaController.js';
import AuthMiddleware from '../middlewares/authMiddleware.js';
import EmpresaMiddleware from '../middlewares/empresaMiddleware.js';

const router = Router();

router.get('/perfil-confirmado',async(req,res)=>{
 const token=req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1];
 if(!token)return res.status(401).json({erro:'Sessão ausente.'});
 try{const {data,error}=await supabase.auth.getUser(token);if(error||!data.user||!data.user.email_confirmed_at)return res.status(401).json({erro:'Confirme o e-mail.'});
 const perfil=await UsuarioModel.buscarPorId(data.user.id);if(!perfil?.ativo||!['Candidato','Empresa'].includes(perfil.perfil_usuario))return res.status(403).json({erro:'Perfil indisponível.'});
 res.json({...data.user,perfil_usuario:perfil.perfil_usuario});}catch{return res.status(500).json({erro:'Não foi possível validar o perfil.'});}
});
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