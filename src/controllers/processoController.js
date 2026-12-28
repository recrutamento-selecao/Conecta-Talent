import ProcessoService from '../services/processoService.js';

export default class ProcessoController {
    static executar(operacao) {
        return async (req,res)=>{
            try {
                const ator=await ProcessoService.identificar(req.usuario);
                return res.json(await operacao(ator,req));
            } catch(erro) {
                console.error('[ProcessoController]', erro);
                return res.status(erro.status || (erro.code==='P0001'?400:500)).json({erro:erro.status||erro.code==='P0001'?erro.message:'Não foi possível concluir a operação.'});
            }
        };
    }
    static curriculo=ProcessoController.executar((ator,req)=>ProcessoService.curriculo(ator,req.params.id));
    static listar=ProcessoController.executar(ator=>ProcessoService.listar(ator));
    static alterar=ProcessoController.executar((ator,req)=>ProcessoService.alterar(ator,req.params.id,req.body));
    static avaliar=ProcessoController.executar((ator,req)=>ProcessoService.avaliar(ator,req.params.id,req.body));
    static entrevista=ProcessoController.executar((ator,req)=>ProcessoService.entrevista(ator,req.params.id,req.body));
}