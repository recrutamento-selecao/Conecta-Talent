import { permissoesUsuario } from '../services/permissaoService.js';

export function exigirPermissao(...chaves) {
    return async (req,res,next)=>{
        try {
            const p=await permissoesUsuario(req.usuario);
            if (!chaves.every(k=>p[k]===true)) return res.status(403).json({erro:'Permissão não concedida pela empresa.'});
            next();
        } catch(e) { res.status(500).json({erro:'Falha ao verificar permissões.'}); }
    };
}
