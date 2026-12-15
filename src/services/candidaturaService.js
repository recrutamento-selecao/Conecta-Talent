import CandidatoModel from '../models/candidatoModel.js';
import CandidaturaModel from '../models/candidaturaModel.js';
export default class CandidaturaService {
    static async identificar(usuario){const c=await CandidatoModel.buscarPorIdUsuario(usuario.id);if(!c)throw Object.assign(new Error('Perfil de candidato não localizado.'),{status:403});return c.id_candidato;}
    static async criar(id,d){const v=Number(d.id_vaga),c=Number(d.id_curriculo),disponibilidade=String(d.disponibilidade||'').trim(),pretensao=d.pretensao_salarial===''||d.pretensao_salarial==null?null:Number(d.pretensao_salarial);if(!Number.isInteger(v)||v<1||!Number.isInteger(c)||c<1||!disponibilidade||disponibilidade.length>50||(pretensao!==null&&(!Number.isFinite(pretensao)||pretensao<0)))throw Object.assign(new Error('Informe vaga, currículo, disponibilidade e pretensão salarial válidos.'),{status:400});return CandidaturaModel.criar(id,{id_vaga:v,id_curriculo:c,disponibilidade,pretensao_salarial:pretensao});}
}
