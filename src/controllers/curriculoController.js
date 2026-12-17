import CandidaturaService from '../services/candidaturaService.js';
import CurriculoService from '../services/curriculoService.js';
export default class CurriculoController {
    static executar(fn){return async(req,res)=>{try{res.json(await fn(await CandidaturaService.identificar(req.usuario),req));}catch(e){res.status(e.status||(e.code==='P0001'?400:500)).json({erro:e.status||e.code==='P0001'?e.message:'Não foi possível concluir a operação de currículo.'});}};}
    static listar=CurriculoController.executar(id=>CurriculoService.listar(id));
    static criar=CurriculoController.executar((id,req)=>CurriculoService.criar(id,req.body));
    static padrao=CurriculoController.executar((id,req)=>CurriculoService.padrao(id,req.params.id));
    static excluir=CurriculoController.executar((id,req)=>CurriculoService.excluir(id,req.params.id));
    static link=CurriculoController.executar((id,req)=>CurriculoService.link(id,req.params.id));
}
