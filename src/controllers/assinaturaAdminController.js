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

function formatarDataBr(dataRaw) {
    if (!dataRaw) return '—';
    const d = new Date(dataRaw);
    if (Number.isNaN(d.getTime())) return String(dataRaw);
    return d.toLocaleDateString('pt-BR');
}

function formatarDataHoraBr(dataRaw) {
    if (!dataRaw) return '—';
    const d = new Date(dataRaw);
    if (Number.isNaN(d.getTime())) return String(dataRaw);
    const dia = d.toLocaleDateString('pt-BR');
    const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    return `${dia} às ${hora}`;
}

function formatarStatusLabel(statusEnum = '') {
    const s = String(statusEnum || '').trim().toLowerCase();
    if (s === 'ativa' || s === 'ativo') return 'Ativa';
    if (s === 'cancelada' || s === 'cancelado') return 'Cancelada';
    if (s === 'pendente') return 'Pendente';
    if (s === 'expirada' || s === 'vencida') return 'Expirada';
    return statusEnum ? statusEnum.charAt(0).toUpperCase() + statusEnum.slice(1) : 'Pendente';
}

function formatarCicloLabel(periodicidade = '', valor = 0) {
    const p = String(periodicidade || '').trim().toLowerCase();
    if (Number(valor) === 0 && (!p || p === 'gratuito' || p === 'mensal')) return 'Gratuito';
    if (p === 'anual') return 'Anual';
    if (p === 'mensal') return 'Mensal';
    return p ? p.charAt(0).toUpperCase() + p.slice(1) : 'Mensal';
}

function gerarSigla(nome = '') {
    const partes = String(nome || 'EM')
        .trim()
        .split(/\s+/)
        .filter(Boolean);
    if (!partes.length) return 'EM';
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return `${partes[0][0]}${partes[1][0]}`.toUpperCase();
}

function montarRecursosPlano(planoRow = {}) {
    const recursosCadastrados = parseRecursos(planoRow.recursos);
    if (recursosCadastrados.length) return recursosCadastrados;

    const itens = [];
    if (planoRow.limite_recrutadores !== undefined && planoRow.limite_recrutadores !== null) {
        itens.push(
            planoRow.limite_recrutadores === -1
                ? 'Recrutadores ilimitados'
                : `Até ${planoRow.limite_recrutadores} recrutador(es)`
        );
    }
    if (planoRow.limite_vagas !== undefined && planoRow.limite_vagas !== null) {
        itens.push(
            planoRow.limite_vagas === -1
                ? 'Vagas ilimitadas'
                : `Até ${planoRow.limite_vagas} vaga(s)`
        );
    }
    if (planoRow.limite_usuarios !== undefined && planoRow.limite_usuarios !== null) {
        itens.push(
            planoRow.limite_usuarios === -1
                ? 'Usuários ilimitados'
                : `Até ${planoRow.limite_usuarios} usuário(s)`
        );
    }
    return itens;
}

function montarHistorico(row = {}) {
    const eventos = [];
    if (row.data_criacao || row.data_inicio) {
        eventos.push({
            titulo: 'Assinatura criada',
            data: formatarDataHoraBr(row.data_criacao || row.data_inicio)
        });
    }
    if (String(row.status_assinatura || '').toLowerCase() === 'ativa') {
        eventos.push({
            titulo: 'Assinatura ativa',
            data: formatarDataHoraBr(row.data_inicio || row.data_atualizacao)
        });
    }
    if (row.data_cancelamento) {
        eventos.push({
            titulo: row.motivo_cancelamento
                ? `Assinatura cancelada (${row.motivo_cancelamento})`
                : 'Assinatura cancelada',
            data: formatarDataHoraBr(row.data_cancelamento)
        });
    }
    if (row.data_fim && String(row.status_assinatura || '').toLowerCase() !== 'cancelada') {
        eventos.push({
            titulo: 'Vigência até',
            data: formatarDataBr(row.data_fim)
        });
    }
    return eventos;
}

function formatarAssinatura(row = {}, empresaRow = null, planoRow = null) {
    const emp = empresaRow || row.empresa || {};
    const pln = planoRow || row.plano || {};

    const nomeEmpresa =
        emp.nome_fantasia ||
        emp.razao_social ||
        emp.nome_empresa ||
        emp.nome ||
        `Empresa #${row.id_empresa}`;
    const cnpj = emp.cnpj || '—';
    const email = emp.email || emp.email_corporativo || emp.email_contato || '—';
    const responsavel = emp.responsavel || emp.nome_responsavel || emp.contato || '—';

    const nomePlano = pln.nome_plano || pln.nome || `Plano #${row.id_plano}`;
    const tipoPlano = pln.tipo_plano || nomePlano;
    const descricaoPlano = pln.descricao_plano || pln.descricao || '';
    const valorContratado = Number(row.valor_contratado ?? pln.valor ?? 0);
    const ciclo = formatarCicloLabel(pln.periodicidade, valorContratado);
    const statusEnum = String(row.status_assinatura || 'pendente').toLowerCase();
    const statusLabel = formatarStatusLabel(statusEnum);

    const statusCanceladoOuExpirado = statusEnum === 'cancelada' || statusEnum === 'expirada';

    return {
        id: row.id_assinatura,
        id_assinatura: row.id_assinatura,
        id_empresa: row.id_empresa,
        id_plano: row.id_plano,
        sigla: gerarSigla(nomeEmpresa),
        empresa: nomeEmpresa,
        cnpj,
        email,
        responsavel,
        plano: nomePlano,
        tipo_plano: tipoPlano,
        descricaoPlano,
        ciclo,
        valor: valorContratado,
        valor_contratado: valorContratado,
        inicio: formatarDataBr(row.data_inicio),
        data_inicio: row.data_inicio,
        fim: formatarDataBr(row.data_fim),
        data_fim: row.data_fim,
        proximaCobranca: statusCanceladoOuExpirado ? '—' : formatarDataBr(row.data_fim),
        formaPagamento: valorContratado === 0 ? 'Isento (plano gratuito)' : 'Registrado na assinatura',
        status: statusLabel,
        status_assinatura: statusEnum,
        data_cancelamento: row.data_cancelamento,
        motivo_cancelamento: row.motivo_cancelamento,
        data_criacao: row.data_criacao,
        data_atualizacao: row.data_atualizacao,
        recursosPlano: montarRecursosPlano(pln),
        historico: montarHistorico(row)
    };
}

const AssinaturaAdminController = {
    async listar(req, res) {
        try {
            const db = getDb();

            const { data: assinaturasRows, error: erroAssinaturas } = await db
                .from('assinatura')
                .select('*')
                .order('id_assinatura', { ascending: false });

            if (erroAssinaturas) {
                return res.status(500).json({ erro: erroAssinaturas.message });
            }

            const listaBase = assinaturasRows || [];
            const idsPlano = [...new Set(listaBase.map((a) => a.id_plano).filter((id) => id != null))];
            const idsEmpresa = [...new Set(listaBase.map((a) => a.id_empresa).filter((id) => id != null))];

            const planosMap = new Map();
            if (idsPlano.length) {
                const { data: planosData, error: erroPlanos } = await db
                    .from('plano')
                    .select('*')
                    .in('id_plano', idsPlano);
                if (erroPlanos) {
                    return res.status(500).json({ erro: erroPlanos.message });
                }
                (planosData || []).forEach((p) => planosMap.set(p.id_plano, p));
            }

            const empresasMap = new Map();
            if (idsEmpresa.length) {
                const { data: empresasData, error: erroEmpresas } = await db
                    .from('empresa')
                    .select('*')
                    .in('id_empresa', idsEmpresa);
                if (erroEmpresas) {
                    return res.status(500).json({ erro: erroEmpresas.message });
                }
                (empresasData || []).forEach((e) => empresasMap.set(e.id_empresa, e));
            }

            const assinaturas = listaBase.map((row) =>
                formatarAssinatura(row, empresasMap.get(row.id_empresa), planosMap.get(row.id_plano))
            );

            const ativas = assinaturas.filter((a) => a.status_assinatura === 'ativa').length;
            const gratuitas = assinaturas.filter(
                (a) =>
                    String(a.tipo_plano).toLowerCase() === 'gratuito' ||
                    String(a.plano).toLowerCase().includes('gratuito') ||
                    Number(a.valor_contratado) === 0
            ).length;
            const canceladas = assinaturas.filter((a) => a.status_assinatura === 'cancelada').length;
            const receitaRecorrenteMensal = assinaturas
                .filter((a) => a.status_assinatura === 'ativa')
                .reduce((acc, a) => {
                    const v = Number(a.valor_contratado || 0);
                    return acc + (a.ciclo === 'Anual' ? v / 12 : v);
                }, 0);

            return res.status(200).json({
                assinaturas,
                resumo: {
                    totalAssinaturas: assinaturas.length,
                    ativas,
                    gratuitas,
                    canceladas,
                    receitaRecorrenteMensal: Number(receitaRecorrenteMensal.toFixed(2))
                }
            });
        } catch (err) {
            console.error('Erro ao listar assinaturas (admin):', err);
            return res.status(500).json({ erro: 'Erro interno ao buscar assinaturas.' });
        }
    },

    async buscarPorId(req, res) {
        try {
            const db = getDb();
            const idAssinatura = Number(req.params.id);
            if (!Number.isInteger(idAssinatura) || idAssinatura <= 0) {
                return res.status(400).json({ erro: 'ID da assinatura inválido.' });
            }

            const { data: row, error } = await db
                .from('assinatura')
                .select('*')
                .eq('id_assinatura', idAssinatura)
                .maybeSingle();

            if (error) {
                return res.status(500).json({ erro: error.message });
            }
            if (!row) {
                return res.status(404).json({ erro: 'Assinatura não encontrada.' });
            }

            const [{ data: planoRow }, { data: empresaRow }] = await Promise.all([
                db.from('plano').select('*').eq('id_plano', row.id_plano).maybeSingle(),
                db.from('empresa').select('*').eq('id_empresa', row.id_empresa).maybeSingle()
            ]);

            return res.status(200).json({
                assinatura: formatarAssinatura(row, empresaRow, planoRow)
            });
        } catch (err) {
            console.error('Erro ao buscar assinatura por ID (admin):', err);
            return res.status(500).json({ erro: 'Erro interno ao buscar assinatura.' });
        }
    }
};

export default AssinaturaAdminController;