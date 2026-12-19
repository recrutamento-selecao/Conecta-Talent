import CandidaturaService from '../services/candidaturaService.js';
import CandidaturaModel from '../models/candidaturaModel.js';
export default class CandidaturaController {
 static executar(fn){return async(req,res)=>{try{res.json(await fn(await CandidaturaService.identificar(req.usuario),req));}catch(e){res.status(e.status||(e.code==='P0001'?400:500)).json({erro:e.status||e.code==='P0001'?e.message:'Falha na operação de candidatura.'});}};}
 static listar=CandidaturaController.executar(id=>CandidaturaModel.listar(id));
 static curriculos=CandidaturaController.executar(id=>CandidaturaModel.curriculos(id));
 static desistir=CandidaturaController.executar((id,req)=>CandidaturaModel.desistir(id,Number(req.params.id)));
 static criar=CandidaturaController.executar((id,req)=>CandidaturaService.criar(id,req.body));
}
