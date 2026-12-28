import { supabaseAdmin } from '../config/supabase.js';

export default class ProcessoModel {
    static async resultado(consulta) {
        const { data, error } = await consulta;
        if (error) throw error;
        return data;
    }

    static async listar(ator) {
        const criarConsulta = () => {
            let consulta = supabaseAdmin
                .from('candidatura')
                .select(`
                    *,
                    vaga!inner(
                        id_vaga,
                        titulo_vaga,
                        area,
                        modalidade,
                        id_recrutador,
                        recrutador!inner(id_empresa),
                        unidade(nome_fantasia,endereco(cidade,estado)),
                        etapa_processo(id_etapa,nome_etapa,ordem_etapa)
                    ),
                    candidato(
                        id_candidato,
                        id_usuario,
                        id_endereco,
                        nome,
                        cpf,
                        data_nascimento,
                        genero,
                        linkedin,
                        url_portfolio,
                        usuario!candidato_id_usuario_fkey(
                            usuario_telefone(tipo_telefone,telefone(ddi,ddd,numero))
                        ),
                        endereco(*),
                        habilidade(nome_habilidade),
                        formacao(*),
                        experiencia_profissional(*),
                        certificado(*),
                        idioma(*)
                    ),
                    curriculo(id_curriculo,nome_curriculo,resumo_profissional),
                    avaliacao_candidatura(*),
                    entrevista(*)
                `)
                .eq('vaga.recrutador.id_empresa', ator.id_empresa);

            if (ator.id_recrutador != null) {
                consulta = consulta.eq('vaga.id_recrutador', ator.id_recrutador);
            }
            return consulta;
        };

        const todos = [];
        for (let inicio = 0; ; inicio += 500) {
            const lote = await this.resultado(
                criarConsulta()
                    .order('data_candidatura', { ascending: false })
                    .order('id_candidatura', { ascending: false })
                    .range(inicio, inicio + 499)
            );

            for (const registro of lote) {
                if (registro.candidato) {
                    const { usuario, ...candidato } = registro.candidato;
                    const vinculos = usuario?.usuario_telefone || [];
                    candidato.telefone = vinculos
                        .map(({ telefone }) =>
                            telefone ? `+${telefone.ddi} (${telefone.ddd}) ${telefone.numero}` : ''
                        )
                        .filter(Boolean)
                        .join(', ');
                    registro.candidato = candidato;
                }
                todos.push(registro);
            }

            if (lote.length < 500) break;
        }
        return todos;
    }

    static async alterar(ator, id, dados) {
        return this.resultado(
            supabaseAdmin.rpc('alterar_candidatura_v4', {
                p_empresa: ator.id_empresa,
                p_recrutador: ator.id_recrutador ?? null,
                p_id: id,
                p_dados: dados
            })
        );
    }

    static async avaliar(ator, id, dados) {
        return this.resultado(
            supabaseAdmin.rpc('avaliar_candidatura_v4', {
                p_recrutador: ator.id_recrutador,
                p_id: id,
                p_dados: dados
            })
        );
    }

    static async entrevista(ator, id, dados) {
        return this.resultado(
            supabaseAdmin.rpc('salvar_entrevista_v4', {
                p_empresa: ator.id_empresa,
                p_recrutador: ator.id_recrutador ?? null,
                p_id: id,
                p_dados: dados
            })
        );
    }
}