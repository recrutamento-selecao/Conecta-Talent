import { supabaseAdmin } from '../config/supabase.js';

class TelefoneModel {
    static async substituir(idUsuario, telefones) {
        const { data, error } = await supabaseAdmin.rpc('substituir_telefones_v4', {
            p_usuario: idUsuario, p_telefones: telefones
        });
        if (error) throw error;
        return data;
    }
    static async listar(idUsuario) {
        const { data, error } = await supabaseAdmin.from('usuario_telefone')
            .select('tipo_telefone,telefone(id_telefone,ddi,ddd,numero)').eq('id_usuario', idUsuario);
        if (error) throw error;
        return data;
    }
}
export default TelefoneModel;
