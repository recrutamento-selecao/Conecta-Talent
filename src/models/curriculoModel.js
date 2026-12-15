import {supabaseAdmin} from '../config/supabase.js';
export default class CurriculoModel {
    static async resultado(query){const {data,error}=await query;if(error)throw error;return data;}
    static listar(id){return this.resultado(supabaseAdmin.from('curriculo').select('*').eq('id_candidato',id).order('padrao',{ascending:false}).order('data_criacao',{ascending:false}));}
    static buscar(id,candidato){return this.resultado(supabaseAdmin.from('curriculo').select('*').eq('id_curriculo',id).eq('id_candidato',candidato).maybeSingle());}
    static salvar(id,dados){return this.resultado(supabaseAdmin.rpc('salvar_curriculo_v5',{p_candidato:id,p_dados:dados}));}
    static padrao(id,candidato){return this.resultado(supabaseAdmin.rpc('padrao_curriculo_v5',{p_id:id,p_candidato:candidato}));}
    static excluir(id,candidato){return this.resultado(supabaseAdmin.rpc('excluir_curriculo_v5',{p_id:id,p_candidato:candidato}));}
    static upload(caminho,arquivo,mime){return this.resultado(supabaseAdmin.storage.from('curriculos-privados').upload(caminho,arquivo,{contentType:mime,upsert:false}));}
    static removerArquivo(caminho){return this.resultado(supabaseAdmin.storage.from('curriculos-privados').remove([caminho]));}
    static async link(caminho,nome){return this.resultado(supabaseAdmin.storage.from('curriculos-privados').createSignedUrl(caminho,60,{download:nome||true}));}
}
