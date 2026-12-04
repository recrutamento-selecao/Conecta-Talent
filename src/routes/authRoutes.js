import { Router } from 'express';
import { cadastrarCandidato, cadastrarEmpresa, login, oauth } from '../controllers/authController.js';

const router = Router();
router.post('/login', login);
router.post('/oauth', oauth);
router.post('/cadastro', cadastrarCandidato);
router.post('/cadastro/candidato', cadastrarCandidato);
router.post('/cadastro/empresa', cadastrarEmpresa);

export default router;
