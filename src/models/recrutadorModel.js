import { supabaseAdmin } from '../config/supabase.js';

class RecrutadorModel {
    static async resultado(consulta) {
        const { data, error } = await consulta;
        if (error) throw error;
        return data;
    }

    static async criar(dados) {
        return this.resultado(supabaseAdmin.from('recrutador').insert({
            cargo: dados.cargo,
            id_usuario: dados.id_usuario,
            id_empresa: dados.id_empresa,
            ...(dados.permissoes ? {permissoes:dados.permissoes} : {})
        }).select().single());
    }

    static async buscarPorUsuario(idUsuario) {
        return this.resultado(supabaseAdmin.from('recrutador').select('*')
            .eq('id_usuario', idUsuario).maybeSingle());
    }

    static async listarPorEmpresa(idEmpresa) {
        return this.resultado(supabaseAdmin.from('recrutador')
            .select('*,usuario(ativo,data_registro)')
            .eq('id_empresa', idEmpresa));
    }

    static async buscarPorEmpresa(idRecrutador, idEmpresa) {
        return this.resultado(supabaseAdmin.from('recrutador').select('*,usuario(ativo)')
            .eq('id_recrutador', idRecrutador).eq('id_empresa', idEmpresa).maybeSingle());
    }

    static async atualizarCargo(idRecrutador, idEmpresa, cargo) {
        return this.resultado(supabaseAdmin.from('recrutador').update({ cargo })
            .eq('id_recrutador', idRecrutador).eq('id_empresa', idEmpresa).select().maybeSingle());
    }
}

export default RecrutadorModel;
