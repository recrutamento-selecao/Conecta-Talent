import { supabase, supabaseAdmin } from '../config/supabase.js';

function getDb() {
    return supabaseAdmin || supabase;
}

function parseRecursos(raw) {
    if (Array.isArray(raw)) {
        return raw.map((item) => String(item).trim()).filter(Boolean);
    }
    if (typeof raw === 'string') {
        const texto = raw.trim();
        if (!texto) return [];
        if (texto.startsWith('[')) {
            try {
                const parsed = JSON.parse(texto);
                if (Array.isArray(parsed)) {
                    return parsed.map((item) => String(item).trim()).filter(Boolean);
                }
            } catch {
                // segue para separação por linha ou pipe
            }
        }
        return texto
            .split(/\r?\n|\|/)
            .map((item) => item.trim())
            .filter(Boolean);
    }
    return [];
}

function normalizarLimite(val, padrao = 0) {
    if (val === undefined || val === null || val === '') return padrao;
    if (typeof val === 'boolean') return val ? -1 : 0;

    const str = String(val).trim().toLowerCase();
    if (
        str === 'ilimitado' ||
        str === 'ilimitados' ||
        str === 'ilimitada' ||
        str === 'ilimitadas' ||
        str === '-1'
    ) {
        return -1;
    }

    const num = Number(val);
    return Number.isNaN(num) ? padrao : Math.max(-1, Math.trunc(num));
}

function normalizarTipoPlano(raw, padrao = 'Gratuito') {
    if (raw === undefined || raw === null) return padrao;
    const texto = String(raw).trim();
    return texto || padrao;
}

function normalizarValorAnual(raw, padrao = null) {
    if (raw === undefined) return padrao;
    if (raw === null || String(raw).trim() === '') return null;
    const num = Number(raw);
    if (Number.isNaN(num) || num < 0) return padrao;
    return num;
}

function normalizarDescontoAnual(raw, padrao = null) {
    if (raw === undefined) return padrao;
    if (raw === null) return null;
    const texto = String(raw).trim();
    return texto || null;
}

function formatarPlano(row) {
    const recursos = parseRecursos(row.recursos);
    const valorMensal = Number(row.valor ?? 0);
    const ativo = Boolean(row.status_plano);
    const valorAnual =
        row.valor_anual !== undefined && row.valor_anual !== null && row.valor_anual !== ''
            ? Number(row.valor_anual)
            : null;
    const tipoPlano = row.tipo_plano || 'Gratuito';

    return {
        id: row.id_plano,
        id_plano: row.id_plano,
        nome: row.nome_plano,
        nome_plano: row.nome_plano,
        descricao: row.descricao_plano,
        descricao_plano: row.descricao_plano,
        precoMensal: valorMensal,
        valor: valorMensal,
        precoAnual: valorAnual,
        valor_anual: valorAnual,
        descontoAnual: row.desconto_anual || '',
        desconto_anual: row.desconto_anual || '',
        periodicidade: row.periodicidade || 'mensal',
        recrutadores:
            row.limite_recrutadores === -1 ? 'Ilimitados' : Number(row.limite_recrutadores ?? 0),
        vagas: row.limite_vagas === -1 ? 'Ilimitadas' : Number(row.limite_vagas ?? 0),
        candidatos: row.limite_usuarios === -1 ? 'Ilimitados' : Number(row.limite_usuarios ?? 0),
        limite_recrutadores: row.limite_recrutadores,
        limite_vagas: row.limite_vagas,
        limite_usuarios: row.limite_usuarios,
        recursos,
        totalRecursosExibidos: recursos.length,
        empresas: 0,
        status: ativo ? 'Ativo' : 'Inativo',
        status_plano: ativo,
        tipo: tipoPlano,
        tipo_plano: tipoPlano,
        dataCriacao: row.data_criacao,
        data_criacao: row.data_criacao,
        dataAtualizacao: row.data_atualizacao,
        data_atualizacao: row.data_atualizacao
    };
}

const PlanoAdminController = {
    async listar(req, res) {
        try {
            const db = getDb();
            const { data, error } = await db
                .from('plano')
                .select('*')
                .order('id_plano', { ascending: true });

            if (error) {
                return res.status(500).json({ erro: error.message });
            }

            const planos = (data || []).map(formatarPlano);
            const ativos = planos.filter((p) => p.status === 'Ativo').length;
            const inativos = planos.length - ativos;
            const totalEmpresas = planos.reduce((acc, p) => acc + Number(p.empresas || 0), 0);
            const receitaMensal = planos
                .filter((p) => p.status === 'Ativo')
                .reduce((acc, p) => acc + Number(p.precoMensal || 0) * Number(p.empresas || 0), 0);

            return res.status(200).json({
                planos,
                resumo: {
                    totalPlanos: planos.length,
                    ativos,
                    inativos,
                    empresasAtivas: totalEmpresas,
                    receitaMensal,
                    assinaturasAtivas: totalEmpresas
                }
            });
        } catch (err) {
            console.error('Erro ao listar planos (admin):', err);
            return res.status(500).json({ erro: 'Erro interno ao buscar planos.' });
        }
    },

    async criar(req, res) {
        try {
            const db = getDb();
            const payload = req.body || {};
            const nomePlano = String(payload.nome_plano ?? payload.nome ?? '').trim();
            const descricaoPlano = String(payload.descricao_plano ?? payload.descricao ?? '').trim();

            if (!nomePlano || !descricaoPlano) {
                return res.status(400).json({ erro: 'Nome e descrição do plano são obrigatórios.' });
            }

            const valor = Number(payload.valor ?? payload.precoMensal ?? 0);
            if (Number.isNaN(valor) || valor < 0) {
                return res.status(400).json({ erro: 'Valor do plano inválido.' });
            }

            const registro = {
                nome_plano: nomePlano,
                tipo_plano: normalizarTipoPlano(payload.tipo_plano ?? payload.tipo, 'Gratuito'),
                descricao_plano: descricaoPlano,
                valor,
                periodicidade: payload.periodicidade === 'anual' ? 'anual' : 'mensal',
                valor_anual: normalizarValorAnual(
                    payload.valor_anual !== undefined ? payload.valor_anual : payload.precoAnual,
                    null
                ),
                desconto_anual: normalizarDescontoAnual(
                    payload.desconto_anual !== undefined ? payload.desconto_anual : payload.descontoAnual,
                    null
                ),
                limite_vagas: normalizarLimite(payload.limite_vagas ?? payload.vagas, 0),
                limite_recrutadores: normalizarLimite(
                    payload.limite_recrutadores ?? payload.recrutadores,
                    0
                ),
                limite_usuarios: normalizarLimite(
                    payload.limite_usuarios ?? payload.candidatos,
                    0
                ),
                recursos: JSON.stringify(parseRecursos(payload.recursos)),
                status_plano:
                    typeof payload.status_plano === 'boolean'
                        ? payload.status_plano
                        : payload.status
                        ? String(payload.status).toLowerCase() === 'ativo'
                        : true
            };

            const { data, error } = await db
                .from('plano')
                .insert(registro)
                .select()
                .single();

            if (error) {
                return res.status(400).json({ erro: error.message });
            }

            return res.status(201).json({ plano: formatarPlano(data) });
        } catch (err) {
            console.error('Erro ao criar plano (admin):', err);
            return res.status(500).json({ erro: 'Erro interno ao criar plano.' });
        }
    },

    async atualizar(req, res) {
        try {
            const db = getDb();
            const idPlano = Number(req.params.id);
            if (!Number.isInteger(idPlano) || idPlano <= 0) {
                return res.status(400).json({ erro: 'ID do plano inválido.' });
            }

            const { data: atual, error: erroBusca } = await db
                .from('plano')
                .select('*')
                .eq('id_plano', idPlano)
                .maybeSingle();

            if (erroBusca) {
                return res.status(500).json({ erro: erroBusca.message });
            }
            if (!atual) {
                return res.status(404).json({ erro: 'Plano não encontrado.' });
            }

            const payload = req.body || {};
            const nomePlano =
                payload.nome_plano !== undefined || payload.nome !== undefined
                    ? String(payload.nome_plano ?? payload.nome).trim()
                    : atual.nome_plano;
            const descricaoPlano =
                payload.descricao_plano !== undefined || payload.descricao !== undefined
                    ? String(payload.descricao_plano ?? payload.descricao).trim()
                    : atual.descricao_plano;
            const valor =
                payload.valor !== undefined || payload.precoMensal !== undefined
                    ? Number(payload.valor ?? payload.precoMensal)
                    : Number(atual.valor);

            if (!nomePlano || !descricaoPlano || Number.isNaN(valor) || valor < 0) {
                return res.status(400).json({ erro: 'Dados do plano inválidos.' });
            }

            const atualizacao = {
                nome_plano: nomePlano,
                tipo_plano:
                    payload.tipo_plano !== undefined || payload.tipo !== undefined
                        ? normalizarTipoPlano(payload.tipo_plano ?? payload.tipo, atual.tipo_plano || 'Gratuito')
                        : atual.tipo_plano,
                descricao_plano: descricaoPlano,
                valor,
                periodicidade:
                    payload.periodicidade === 'anual' || payload.periodicidade === 'mensal'
                        ? payload.periodicidade
                        : atual.periodicidade,
                valor_anual: normalizarValorAnual(
                    payload.valor_anual !== undefined ? payload.valor_anual : payload.precoAnual,
                    atual.valor_anual ?? null
                ),
                desconto_anual: normalizarDescontoAnual(
                    payload.desconto_anual !== undefined ? payload.desconto_anual : payload.descontoAnual,
                    atual.desconto_anual ?? null
                ),
                limite_vagas:
                    payload.limite_vagas !== undefined || payload.vagas !== undefined
                        ? normalizarLimite(payload.limite_vagas ?? payload.vagas, atual.limite_vagas)
                        : atual.limite_vagas,
                limite_recrutadores:
                    payload.limite_recrutadores !== undefined || payload.recrutadores !== undefined
                        ? normalizarLimite(
                              payload.limite_recrutadores ?? payload.recrutadores,
                              atual.limite_recrutadores
                          )
                        : atual.limite_recrutadores,
                limite_usuarios:
                    payload.limite_usuarios !== undefined || payload.candidatos !== undefined
                        ? normalizarLimite(
                              payload.limite_usuarios ?? payload.candidatos,
                              atual.limite_usuarios
                          )
                        : atual.limite_usuarios,
                recursos:
                    payload.recursos !== undefined
                        ? JSON.stringify(parseRecursos(payload.recursos))
                        : atual.recursos,
                status_plano:
                    typeof payload.status_plano === 'boolean'
                        ? payload.status_plano
                        : payload.status !== undefined
                        ? String(payload.status).toLowerCase() === 'ativo'
                        : atual.status_plano,
                data_atualizacao: new Date().toISOString()
            };

            const { data, error } = await db
                .from('plano')
                .update(atualizacao)
                .eq('id_plano', idPlano)
                .select()
                .single();

            if (error) {
                return res.status(400).json({ erro: error.message });
            }

            return res.status(200).json({ plano: formatarPlano(data) });
        } catch (err) {
            console.error('Erro ao atualizar plano (admin):', err);
            return res.status(500).json({ erro: 'Erro interno ao atualizar plano.' });
        }
    },

    async alterarStatus(req, res) {
        try {
            const db = getDb();
            const idPlano = Number(req.params.id);
            if (!Number.isInteger(idPlano) || idPlano <= 0) {
                return res.status(400).json({ erro: 'ID do plano inválido.' });
            }

            const { data: atual, error: erroBusca } = await db
                .from('plano')
                .select('*')
                .eq('id_plano', idPlano)
                .maybeSingle();

            if (erroBusca) {
                return res.status(500).json({ erro: erroBusca.message });
            }
            if (!atual) {
                return res.status(404).json({ erro: 'Plano não encontrado.' });
            }

            const payload = req.body || {};
            let novoStatus;
            if (typeof payload.status_plano === 'boolean') {
                novoStatus = payload.status_plano;
            } else if (typeof payload.status === 'string') {
                novoStatus = payload.status.trim().toLowerCase() === 'ativo';
            } else {
                novoStatus = !Boolean(atual.status_plano);
            }

            const { data, error } = await db
                .from('plano')
                .update({
                    status_plano: novoStatus,
                    data_atualizacao: new Date().toISOString()
                })
                .eq('id_plano', idPlano)
                .select()
                .single();

            if (error) {
                return res.status(400).json({ erro: error.message });
            }

            return res.status(200).json({ plano: formatarPlano(data) });
        } catch (err) {
            console.error('Erro ao alterar status do plano (admin):', err);
            return res.status(500).json({ erro: 'Erro interno ao alterar status do plano.' });
        }
    },

    async excluir(req, res) {
        try {
            const db = getDb();
            const idPlano = Number(req.params.id);
            if (!Number.isInteger(idPlano) || idPlano <= 0) {
                return res.status(400).json({ erro: 'ID do plano inválido.' });
            }

            const { data: atual, error: erroBusca } = await db
                .from('plano')
                .select('id_plano')
                .eq('id_plano', idPlano)
                .maybeSingle();

            if (erroBusca) {
                return res.status(500).json({ erro: erroBusca.message });
            }
            if (!atual) {
                return res.status(404).json({ erro: 'Plano não encontrado.' });
            }

            const { error } = await db
                .from('plano')
                .delete()
                .eq('id_plano', idPlano);

            if (error) {
                return res.status(400).json({ erro: error.message });
            }

            return res.status(200).json({ mensagem: 'Plano excluído com sucesso.' });
        } catch (err) {
            console.error('Erro ao excluir plano (admin):', err);
            return res.status(500).json({ erro: 'Erro interno ao excluir plano.' });
        }
    }
};

export default PlanoAdminController;
