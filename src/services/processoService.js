import {supabaseAdmin} from '../config/supabase.js';
import CurriculoService from './curriculoService.js';
import {permissoesUsuario} from './permissaoService.js';
import ProcessoModel from '../models/processoModel.js';
import VagaService from './vagaService.js';

export default class ProcessoService {
    static async identificar(usuario) { const ator=await VagaService.identificarAtor(usuario); return {...ator,permissoes:await permissoesUsuario(usuario)}; }
    static async listar(ator) {
        const dados=await ProcessoModel.listar(ator);
        const emails=new Map();
        return Promise.all(dados.map(async c=>{
            const candidato=c.candidato;
            if(candidato?.id_usuario && !emails.has(candidato.id_usuario)) emails.set(candidato.id_usuario,supabaseAdmin.auth.admin.getUserById(candidato.id_usuario).then(({data})=>data?.user?.email||'').catch(()=>''));
            const email=candidato?.id_usuario?await emails.get(candidato.id_usuario):'';
            const {id_usuario,...publico}=candidato||{};
            return {...c,candidato:{...publico,email},entrevista:ator.permissoes.agenda?c.entrevista:[],permissoes:ator.permissoes};
        }));
    }
    static async curriculo(ator,id){
        const c=(await ProcessoModel.listar(ator)).find(c=>c.id_candidatura===this.validarId(id));
        if(!c)throw Object.assign(new Error('Candidatura não localizada.'),{status:404});
        return CurriculoService.link(c.id_candidato,c.id_curriculo);
    }
    static validarId(id) {
        if (!Number.isInteger(Number(id)) || Number(id)<1) throw Object.assign(new Error('Identificador inválido.'),{status:400});
        return Number(id);
    }
    static async alterar(ator,id,dados) {
        const status = dados.status_candidatura;
        if (!['Recebida','Em triagem','Em processo','Aprovada','Reprovada','Contratada'].includes(status)) throw Object.assign(new Error('Status inválido.'),{status:400});
        return ProcessoModel.alterar(ator,this.validarId(id),{status_candidatura:status,id_etapa:dados.id_etapa == null?null:this.validarId(dados.id_etapa)});
    }
    static async avaliar(ator,id,dados) {
        if (!ator.id_recrutador) throw Object.assign(new Error('Avaliação exclusiva do recrutador responsável.'),{status:403});
        const nota=Number(dados.nota), comentario=String(dados.comentario??'').trim();
        if (dados.nota==null || dados.nota==='' || !Number.isFinite(nota)||nota<0||nota>10||comentario.length>4000) throw Object.assign(new Error('Informe nota de 0 a 10 e comentário válido.'),{status:400});
        return ProcessoModel.avaliar(ator,this.validarId(id),{nota,comentario});
    }
    static async entrevista(ator,id,dados) {
        if(dados.cancelar===true) return ProcessoModel.entrevista(ator,this.validarId(id),{id_entrevista:this.validarId(dados.id_entrevista),cancelar:true});
        const inicio=new Date(dados.inicio),duracao=Number(dados.duracao),local=String(dados.local??'').trim(),tipo=dados.tipo;
        if(!Number.isFinite(inicio.getTime())||inicio.getTime()<=Date.now()||!Number.isInteger(duracao)||duracao<15||duracao>480||!['online','presencial'].includes(tipo)||!local||local.length>500) throw Object.assign(new Error('Informe data futura, duração de 15 a 480 minutos, modalidade e local/link.'),{status:400});
        if(tipo==='online'&&!/^https?:\/\//i.test(local)) throw Object.assign(new Error('Informe um link HTTP ou HTTPS.'),{status:400});
        return ProcessoModel.entrevista(ator,this.validarId(id),{inicio:inicio.toISOString(),duracao,tipo,local,observacoes:String(dados.observacoes??'').slice(0,4000),id_entrevista:dados.id_entrevista==null?null:this.validarId(dados.id_entrevista)});
    }
}
