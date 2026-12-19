import {supabaseAdmin} from '../config/supabase.js';
export default class FavoritoVagaModel {
 static async resultado(q){const {data,error}=await q;if(error)throw error;return data;}
 static listar(id){return this.resultado(supabaseAdmin.from('vaga_favorita').select('id_vaga,vaga(id_vaga,titulo_vaga,area,modalidade,tipo_contrato,remuneracao,data_abertura,data_encerramento,status_vaga,unidade(nome_fantasia,endereco(cidade,estado)))').eq('id_candidato',id));}
 static async salvar(id,vaga){const hoje=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(new Date());const v=await this.resultado(supabaseAdmin.from('vaga').select('id_vaga').eq('id_vaga',vaga).in('status_vaga',['Ativa','Aberta']).lte('data_abertura',hoje).gte('data_encerramento',hoje).maybeSingle());if(!v)throw Object.assign(new Error('Vaga indisponível.'),{status:404});return this.resultado(supabaseAdmin.from('vaga_favorita').upsert({id_candidato:id,id_vaga:vaga},{onConflict:'id_candidato,id_vaga',ignoreDuplicates:true}));}
 static remover(id,vaga){return this.resultado(supabaseAdmin.from('vaga_favorita').delete().eq('id_candidato',id).eq('id_vaga',vaga));}
}
