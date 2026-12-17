import PainelService from '../services/painelService.js';
import { permissoesUsuario } from '../services/permissaoService.js';
export default class PainelController {
    static executar(fn) {
        return async (req, res) => {
            try {
                res.json(await fn(req));
            } catch (erro) {
                console.error('[Painel]', req.method, req.path, erro.code || erro.status || 'ERRO', erro.message);
                const status = Number.isInteger(erro.status) && erro.status >= 400 && erro.status <= 599 ? erro.status : 500;
                res.status(status).json({
                    erro: status < 500 ? erro.message : 'Não foi possível carregar os dados do painel. Consulte o terminal do servidor.',
                    ...(erro.code ? { codigo: erro.code } : {})
                });
            }
        };
    }
    static dashboard=PainelController.executar(req=>PainelService.dados(req.usuario));
    static relatorios=PainelController.executar(req=>PainelService.dados(req.usuario,true));
    static talentos=PainelController.executar(req=>PainelService.talentos(req.usuario));
    static favoritar=PainelController.executar(req=>PainelService.favoritar(req.usuario,req.params.id,req.body.favorito));
    static permissoes=PainelController.executar(req=>permissoesUsuario(req.usuario));
}
