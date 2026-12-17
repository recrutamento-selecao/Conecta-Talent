import { OAuthCandidatoService } from '../services/oauthCandidatoService.js';
import UsuarioModel from '../models/usuarioModel.js';
import CandidatoModel from '../models/candidatoModel.js';
import { supabaseAdmin } from '../config/supabase.js';
const service = new OAuthCandidatoService({usuarioModel:UsuarioModel,candidatoModel:CandidatoModel,authAdmin:supabaseAdmin.auth.admin});
function responderErro(res,e) {
    if (e.code === '23505') return res.status(409).json({erro:'CPF já cadastrado em outra conta.'});
    if (e.code === 'P0001') return res.status(409).json({erro:e.message});
    if (e.code === 'PGRST202') return res.status(503).json({erro:'Migração de cadastro social ainda não instalada.'});
    return res.status(e.status || 400).json({erro:e.message || 'Não foi possível completar o cadastro social.'});
}
export default class OAuthCandidatoController {
    static async status(req,res) {
        try { res.json(await service.status(req.usuario)); } catch(e) { responderErro(res,e); }
    }
    static async completar(req,res) {
        try { res.json(await service.completar(req.usuario,req.body || {})); } catch(e) { responderErro(res,e); }
    }
}
