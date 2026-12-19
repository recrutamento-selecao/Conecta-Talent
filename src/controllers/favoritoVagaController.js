import CandidaturaController from './candidaturaController.js';
import FavoritoVagaModel from '../models/favoritoVagaModel.js';
export default class FavoritoVagaController{
 static listar=CandidaturaController.executar(id=>FavoritoVagaModel.listar(id));
 static salvar=CandidaturaController.executar((id,req)=>FavoritoVagaModel.salvar(id,Number(req.params.id)));
 static remover=CandidaturaController.executar((id,req)=>FavoritoVagaModel.remover(id,Number(req.params.id)));
}
