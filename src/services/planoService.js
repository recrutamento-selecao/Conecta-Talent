function parseRecursos(recursosRaw) {
    if (Array.isArray(recursosRaw)) {
        return recursosRaw.map((r) => String(r).trim()).filter(Boolean);
    }
    if (typeof recursosRaw === 'string') {
        const texto = recursosRaw.trim();
        if (!texto) return [];
        if (texto.startsWith('[')) {
            try {
                const parsed = JSON.parse(texto);
                if (Array.isArray(parsed)) {
                    return parsed.map((r) => String(r).trim()).filter(Boolean);
                }
            } catch {
                // segue para split por linha/pipe
            }
        }
        return texto
            .split(/\r?\n|\|/)
            .map((r) => r.trim())
            .filter(Boolean);
    }
    return [];
}

function serializarRecursos(recursosRaw) {
    const lista = parseRecursos(recursosRaw);
    return JSON.stringify(lista);
}

function normalizarLimiteEntrada(val, padrao = 0) {
    if (val === undefined || val === null || val === '') return padrao;
    if (typeof val === 'boolean') return val ? -1 : 0;
    const str = String(val).trim().toLowerCase();
    if (str === 'ilimitado' || str === 'ilimitados' || str === 'ilimitada' || str === 'ilimitadas' || str === '-1') {
        return -1;
    }
    const num = Number(val);
    if (Number.isNaN(num)) return padrao;
    return Math.max(-1, Math.trunc(num));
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

function formatarPlanoSaida(row) {
    const recursos = parseRecursos(row.recursos);
    const valorMensal = Number(row.valor ?? 0);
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
        recrutadores: row.limite_recrutadores === -1 ? 'Ilimitados' : Number(row.limite_recrutadores ?? 0),
        vagas: row.limite_vagas === -1 ? 'Ilimitadas' : Number(row.limite_vagas ?? 0),
        candidatos: row.limite_usuarios === -1 ? 'Ilimitados' : Number(row.limite_usuarios ?? 0),
        limite_recrutadores: row.limite_recrutadores,
        limite_vagas: row.limite_vagas,
        limite_usuarios: row.limite_usuarios,
        recursos,
        totalRecursosExibidos: recursos.length,
        empresas: Number(row.total_empresas ?? row.empresas ?? 0),
        status: row.status_plano ? 'Ativo' : 'Inativo',
        status_plano: Boolean(row.status_plano),
        tipo: tipoPlano,
        tipo_plano: tipoPlano,
        dataCriacao: row.data_criacao,
        data_criacao: row.data_criacao,
        dataAtualizacao: row.data_atualizacao,
        data_atualizacao: row.data_atualizacao
    };
}

export function criarPlanoService(db) {
    async function listarPlanos() {
        const sql = `
            SELECT
                p.id_plano,
                p.nome_plano,
                p.tipo_plano,
                p.descricao_plano,
                p.valor,
                p.periodicidade,
                p.valor_anual,
                p.desconto_anual,
                p.limite_vagas,
                p.limite_recrutadores,
                p.limite_usuarios,
                p.recursos,
                p.status_plano,
                p.data_criacao,
                p.data_atualizacao
            FROM public.plano p
            ORDER BY p.id_plano ASC
        `;
        const { rows } = await db.query(sql);
        const planos = rows.map(formatarPlanoSaida);

        const ativos = planos.filter((p) => p.status === 'Ativo').length;
        const inativos = planos.length - ativos;
        const totalEmpresas = planos.reduce((acc, p) => acc + Number(p.empresas || 0), 0);
        const receitaMensal = planos
            .filter((p) => p.status === 'Ativo')
            .reduce((acc, p) => acc + Number(p.precoMensal || 0) * Number(p.empresas || 0), 0);

        return {
            planos,
            resumo: {
                totalPlanos: planos.length,
                ativos,
                inativos,
                empresasAtivas: totalEmpresas,
                receitaMensal,
                assinaturasAtivas: totalEmpresas
            }
        };
    }

    async function criarPlano(payload = {}) {
        const nomePlano = String(payload.nome_plano ?? payload.nome ?? '').trim();
        const descricaoPlano = String(payload.descricao_plano ?? payload.descricao ?? '').trim();

        if (!nomePlano) {
            const err = new Error('O nome do plano é obrigatório.');
            err.statusCode = 400;
            throw err;
        }
        if (!descricaoPlano) {
            const err = new Error('A descrição do plano é obrigatória.');
            err.statusCode = 400;
            throw err;
        }

        const valor = Number(payload.valor ?? payload.precoMensal ?? 0);
        if (Number.isNaN(valor) || valor < 0) {
            const err = new Error('O valor do plano deve ser um número maior ou igual a zero.');
            err.statusCode = 400;
            throw err;
        }

        const tipoPlano = normalizarTipoPlano(payload.tipo_plano ?? payload.tipo, 'Gratuito');
        const periodicidade = payload.periodicidade === 'anual' ? 'anual' : 'mensal';
        const valorAnual = normalizarValorAnual(
            payload.valor_anual !== undefined ? payload.valor_anual : payload.precoAnual,
            null
        );
        const descontoAnual = normalizarDescontoAnual(
            payload.desconto_anual !== undefined ? payload.desconto_anual : payload.descontoAnual,
            null
        );
        const limiteVagas = normalizarLimiteEntrada(payload.limite_vagas ?? payload.vagas, 0);
        const limiteRecrutadores = normalizarLimiteEntrada(
            payload.limite_recrutadores ?? payload.recrutadores,
            0
        );
        const limiteUsuarios = normalizarLimiteEntrada(
            payload.limite_usuarios ?? payload.candidatos,
            0
        );

        const recursosTexto = serializarRecursos(payload.recursos);
        const statusPlano =
            typeof payload.status_plano === 'boolean'
                ? payload.status_plano
                : payload.status
                ? String(payload.status).toLowerCase() === 'ativo'
                : true;

        const sql = `
            INSERT INTO public.plano (
                nome_plano,
                tipo_plano,
                descricao_plano,
                valor,
                periodicidade,
                valor_anual,
                desconto_anual,
                limite_vagas,
                limite_recrutadores,
                limite_usuarios,
                recursos,
                status_plano
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
            RETURNING *
        `;

        const params = [
            nomePlano,
            tipoPlano,
            descricaoPlano,
            valor,
            periodicidade,
            valorAnual,
            descontoAnual,
            limiteVagas,
            limiteRecrutadores,
            limiteUsuarios,
            recursosTexto,
            statusPlano
        ];

        const { rows } = await db.query(sql, params);
        return formatarPlanoSaida(rows[0]);
    }

    async function atualizarPlano(idPlano, payload = {}) {
        const id = Number(idPlano);
        if (!Number.isInteger(id) || id <= 0) {
            const err = new Error('ID do plano inválido.');
            err.statusCode = 400;
            throw err;
        }

        const atualRes = await db.query('SELECT * FROM public.plano WHERE id_plano = $1', [id]);
        if (!atualRes.rows.length) {
            const err = new Error('Plano não encontrado.');
            err.statusCode = 404;
            throw err;
        }
        const atual = atualRes.rows[0];

        const nomePlano =
            payload.nome_plano !== undefined || payload.nome !== undefined
                ? String(payload.nome_plano ?? payload.nome).trim()
                : atual.nome_plano;

        const tipoPlano =
            payload.tipo_plano !== undefined || payload.tipo !== undefined
                ? normalizarTipoPlano(payload.tipo_plano ?? payload.tipo, atual.tipo_plano || 'Gratuito')
                : atual.tipo_plano;

        const descricaoPlano =
            payload.descricao_plano !== undefined || payload.descricao !== undefined
                ? String(payload.descricao_plano ?? payload.descricao).trim()
                : atual.descricao_plano;

        const valorBruto =
            payload.valor !== undefined || payload.precoMensal !== undefined
                ? Number(payload.valor ?? payload.precoMensal)
                : Number(atual.valor);

        if (!nomePlano || !descricaoPlano || Number.isNaN(valorBruto) || valorBruto < 0) {
            const err = new Error('Dados do plano inválidos.');
            err.statusCode = 400;
            throw err;
        }

        const periodicidade =
            payload.periodicidade === 'anual' || payload.periodicidade === 'mensal'
                ? payload.periodicidade
                : atual.periodicidade;

        const valorAnual = normalizarValorAnual(
            payload.valor_anual !== undefined ? payload.valor_anual : payload.precoAnual,
            atual.valor_anual ?? null
        );

        const descontoAnual = normalizarDescontoAnual(
            payload.desconto_anual !== undefined ? payload.desconto_anual : payload.descontoAnual,
            atual.desconto_anual ?? null
        );

        const limiteVagas =
            payload.limite_vagas !== undefined || payload.vagas !== undefined
                ? normalizarLimiteEntrada(payload.limite_vagas ?? payload.vagas, atual.limite_vagas)
                : atual.limite_vagas;

        const limiteRecrutadores =
            payload.limite_recrutadores !== undefined || payload.recrutadores !== undefined
                ? normalizarLimiteEntrada(
                      payload.limite_recrutadores ?? payload.recrutadores,
                      atual.limite_recrutadores
                  )
                : atual.limite_recrutadores;

        const limiteUsuarios =
            payload.limite_usuarios !== undefined || payload.candidatos !== undefined
                ? normalizarLimiteEntrada(
                      payload.limite_usuarios ?? payload.candidatos,
                      atual.limite_usuarios
                  )
                : atual.limite_usuarios;

        const recursosTexto =
            payload.recursos !== undefined ? serializarRecursos(payload.recursos) : atual.recursos;

        const statusPlano =
            typeof payload.status_plano === 'boolean'
                ? payload.status_plano
                : payload.status !== undefined
                ? String(payload.status).toLowerCase() === 'ativo'
                : atual.status_plano;

        const sql = `
            UPDATE public.plano
            SET
                nome_plano = $1,
                tipo_plano = $2,
                descricao_plano = $3,
                valor = $4,
                periodicidade = $5,
                valor_anual = $6,
                desconto_anual = $7,
                limite_vagas = $8,
                limite_recrutadores = $9,
                limite_usuarios = $10,
                recursos = $11,
                status_plano = $12,
                data_atualizacao = NOW()
            WHERE id_plano = $13
            RETURNING *
        `;

        const params = [
            nomePlano,
            tipoPlano,
            descricaoPlano,
            valorBruto,
            periodicidade,
            valorAnual,
            descontoAnual,
            limiteVagas,
            limiteRecrutadores,
            limiteUsuarios,
            recursosTexto,
            statusPlano,
            id
        ];

        const { rows } = await db.query(sql, params);
        return formatarPlanoSaida(rows[0]);
    }

    async function alterarStatusPlano(idPlano, payload = {}) {
        const id = Number(idPlano);
        if (!Number.isInteger(id) || id <= 0) {
            const err = new Error('ID do plano inválido.');
            err.statusCode = 400;
            throw err;
        }

        const atualRes = await db.query('SELECT * FROM public.plano WHERE id_plano = $1', [id]);
        if (!atualRes.rows.length) {
            const err = new Error('Plano não encontrado.');
            err.statusCode = 404;
            throw err;
        }

        let novoStatus;
        if (typeof payload.status_plano === 'boolean') {
            novoStatus = payload.status_plano;
        } else if (typeof payload.status === 'string') {
            novoStatus = payload.status.trim().toLowerCase() === 'ativo';
        } else {
            novoStatus = !Boolean(atualRes.rows[0].status_plano);
        }

        const { rows } = await db.query(
            `UPDATE public.plano SET status_plano = $1, data_atualizacao = NOW() WHERE id_plano = $2 RETURNING *`,
            [novoStatus, id]
        );
        return formatarPlanoSaida(rows[0]);
    }

    async function excluirPlano(idPlano) {
        const id = Number(idPlano);
        if (!Number.isInteger(id) || id <= 0) {
            const err = new Error('ID do plano inválido.');
            err.statusCode = 400;
            throw err;
        }

        const res = await db.query(
            'DELETE FROM public.plano WHERE id_plano = $1 RETURNING id_plano',
            [id]
        );

        if (!res.rows.length) {
            const err = new Error('Plano não encontrado.');
            err.statusCode = 404;
            throw err;
        }

        return { excluido: true, id_plano: res.rows[0].id_plano };
    }

    return {
        listarPlanos,
        criarPlano,
        atualizarPlano,
        alterarStatusPlano,
        excluirPlano
    };
}