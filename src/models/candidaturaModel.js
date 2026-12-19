import {supabaseAdmin} from '../config/supabase.js';
export default class CandidaturaModel {
    static async resultado(query){const {data,error}=await query;if(error)throw error;return data;}
    static curriculos(id){return this.resultado(supabaseAdmin.from('curriculo').select('id_curriculo,nome_curriculo').eq('id_candidato',id).order('nome_curriculo'));}
    static listar(id){return this.resultado(supabaseAdmin.from('candidatura').select('*,vaga(titulo_vaga,area,modalidade,unidade(nome_fantasia,endereco(cidade,estado)),etapa_processo(id_etapa,nome_etapa,ordem_etapa)),curriculo(nome_curriculo),entrevista(inicio,duracao,tipo,local,status)').eq('id_candidato',id).order('data_candidatura',{ascending:false}));}
    static desistir(id,c){return this.resultado(supabaseAdmin.rpc("desistir_candidatura_v55",{p_candidato:id,p_id:c}));}
    static criar(id,dados){return this.resultado(supabaseAdmin.rpc('enviar_candidatura_v5',{p_candidato:id,p_dados:dados}));}
}
