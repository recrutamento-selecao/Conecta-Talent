import { supabaseAdmin } from '../config/supabase.js';

class VagaModel {
    static async resultado(consulta) {
        const { data, error } = await consulta;
        if (error) throw error;
        return data;
    }

    static async listarPaginado(criarConsulta) {
        const todos = [];
        for (let inicio = 0; ; inicio += 500) {
            const lote = await this.resultado(criarConsulta().order('id_vaga').range(inicio, inicio + 499));
            todos.push(...lote);
            if (lote.length < 500) return todos;
        }
    }

    static async listarPublicas(dataAtual) {
        return this.listarPaginado(() => supabaseAdmin.from('vaga')
            .select('id_vaga,titulo_vaga,area,localizacao,descricao,tipo_contrato,modalidade,carga_horaria,requisito,responsabilidades,diferenciais,data_abertura,data_encerramento,quantidade_vagas,remuneracao,status_vaga,unidade(nome_fantasia,endereco(cidade,estado)),etapa_processo(nome_etapa,ordem_etapa)')
            .in('status_vaga', ['Ativa', 'Aberta'])
            .lte('data_abertura', dataAtual)
            .gte('data_encerramento', dataAtual));
    }

    static async listarPorEmpresa(idEmpresa) {
        return this.listarPaginado(() => supabaseAdmin.from('vaga')
            .select('*,recrutador!inner(id_empresa),unidade(nome_fantasia,id_empresa,endereco(cidade,estado)),etapa_processo(*),candidatura(count)')
            .eq('recrutador.id_empresa', idEmpresa));
    }

    static async listarPorRecrutador(idRecrutador) {
        return this.listarPaginado(() => supabaseAdmin.from('vaga')
            .select('*,unidade(nome_fantasia,endereco(cidade,estado)),etapa_processo(*),candidatura(count)')
            .eq('id_recrutador', idRecrutador));
    }

    static async buscarPorRecrutador(idVaga, idRecrutador) {
        return this.resultado(supabaseAdmin.from('vaga').select('*')
            .eq('id_vaga', idVaga).eq('id_recrutador', idRecrutador).maybeSingle());
    }

    static async buscarPorEmpresa(idVaga, idEmpresa) {
        return this.resultado(supabaseAdmin.from('vaga').select('*,recrutador!inner(id_empresa),etapa_processo(*)')
            .eq('id_vaga', idVaga).eq('recrutador.id_empresa', idEmpresa).maybeSingle());
    }

    static async salvarTransacao(idVaga, ator, vaga, etapas) {
        return this.resultado(supabaseAdmin.rpc('salvar_vaga_v4', {
            p_id: idVaga,
            p_empresa: ator.id_empresa,
            p_recrutador: ator.id_recrutador ?? null,
            p_vaga: vaga,
            p_etapas: etapas
        }));
    }

    static async excluirTransacao(idVaga, ator) {
        return this.resultado(supabaseAdmin.rpc('excluir_vaga_v4', {
            p_id: idVaga,
            p_empresa: ator.id_empresa,
            p_recrutador: ator.id_recrutador ?? null
        }));
    }

    static async criar(dados) {
        return this.resultado(supabaseAdmin.from('vaga').insert(dados).select().single());
    }

    static async criarEtapas(idVaga, etapas) {
        if (!etapas.length) return [];
        const linhas = etapas.map((etapa, indice) => ({
            id_vaga: idVaga,
            nome_etapa: etapa.nome.trim(),
            ordem_etapa: indice + 1
        }));
        return this.resultado(supabaseAdmin.from('etapa_processo').insert(linhas)
            .select('id_etapa,nome_etapa,ordem_etapa,id_vaga').order('ordem_etapa'));
    }

    static async atualizar(idVaga, idRecrutador, dados) {
        return this.resultado(supabaseAdmin.from('vaga').update(dados)
            .eq('id_vaga', idVaga).eq('id_recrutador', idRecrutador).select().maybeSingle());
    }

    static async excluir(idVaga, idRecrutador) {
        return this.resultado(supabaseAdmin.from('vaga').delete()
            .eq('id_vaga', idVaga).eq('id_recrutador', idRecrutador).select('id_vaga').maybeSingle());
    }
}

export default VagaModel;