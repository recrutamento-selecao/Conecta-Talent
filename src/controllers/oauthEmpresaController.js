import { OAuthEmpresaService } from '../services/oauthEmpresaService.js';
import UsuarioModel from '../models/usuarioModel.js';
import EmpresaService from '../services/empresaService.js';
import { supabaseAdmin } from '../config/supabase.js';

const service = new OAuthEmpresaService({
    usuarioModel: UsuarioModel,
    empresaService: EmpresaService,
    supabaseAdmin,
    authAdmin: supabaseAdmin.auth.admin
});

function responderErro(res, e) {
    if (e.code === '23505') return res.status(409).json({ erro: 'CNPJ ou e-mail já cadastrado em outra conta.' });
    if (e.code === 'P0001') return res.status(409).json({ erro: e.message });
    if (e.code === 'PGRST202') return res.status(503).json({ erro: 'Migração de cadastro social ainda não instalada.' });
    return res.status(e.status || 400).json({ erro: e.message || 'Não foi possível completar o cadastro social da empresa.' });
}

export default class OAuthEmpresaController {
    static async status(req, res) {
        try {
            res.json(await service.status(req.usuario));
        } catch (e) {
            responderErro(res, e);
        }
    }

    static async completar(req, res) {
        try {
            res.json(await service.completar(req.usuario, req.body || {}));
        } catch (e) {
            responderErro(res, e);
        }
    }
}