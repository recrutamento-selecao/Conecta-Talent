import { supabaseAdmin } from '../config/supabase.js';

export default class PainelModel {
    static async resultado(query) {
        const {data,error} = await query;
        if (error) throw error;
        return data;
    }
    static async permissoes(id) {
        return this.resultado(supabaseAdmin.from('recrutador').select('permissoes').eq('id_recrutador',id).single());
    }
    static async salvarPermissoes(id,empresa,permissoes) {
        return this.resultado(supabaseAdmin.from('recrutador').update({permissoes}).eq('id_recrutador',id).eq('id_empresa',empresa).select().single());
    }
    static async favoritos(id) {
        return this.resultado(supabaseAdmin.from('candidato_favorito').select('id_candidato').eq('id_recrutador',id));
    }
    static async favoritar(id,candidato,ativo) {
        const tabela=supabaseAdmin.from('candidato_favorito');
        return this.resultado(ativo ? tabela.upsert({id_recrutador:id,id_candidato:candidato},{onConflict:'id_recrutador,id_candidato'}) : tabela.delete().eq('id_recrutador',id).eq('id_candidato',candidato));
    }
}
