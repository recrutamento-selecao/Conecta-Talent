import { criarSidebar } from '../components/sidebar.js';

const API_ASSINATURAS_ADMIN = '/assinaturas-admin';

function obterTokenAuth() {
    return (
        localStorage.getItem('token') ||
        localStorage.getItem('access_token') ||
        sessionStorage.getItem('token') ||
        sessionStorage.getItem('access_token') ||
        ''
    );
}

async function requisicaoAssinaturasAdmin(caminho = '') {
    const token = obterTokenAuth();
    const resposta = await fetch(`${API_ASSINATURAS_ADMIN}${caminho}`, {
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
    });

    const dados = await resposta.json().catch(() => ({}));
    if (!resposta.ok) {
        throw new Error(dados.erro || dados.error || `Falha HTTP ${resposta.status}`);
    }
    return dados;
}

function formatarMoeda(valor) {
    return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function escapar(texto = '') {
    return String(texto)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function obterNomeAdminStorage(nomeParametro) {
    if (nomeParametro && String(nomeParametro).trim()) {
        return String(nomeParametro).trim();
    }
    try {
        const raw =
            localStorage.getItem('usuarioLogado') ||
            localStorage.getItem('user') ||
            localStorage.getItem('usuario');
        if (raw) {
            const u = JSON.parse(raw);
            return (
                u?.user_metadata?.full_name ||
                u?.user_metadata?.name ||
                u?.nome_completo ||
                u?.nome ||
                u?.email ||
                'Administrador'
            );
        }
    } catch {
        // Ignora erro de parse
    }
    return 'Administrador';
}

function estilosLayoutSidebarPadrao() {
    return `
        .pagina-layout-dashboard .sidebar {
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            bottom: 0 !important;
            width: 250px;
            height: 100vh !important;
            max-height: 100vh !important;
            overflow-y: auto !important;
            flex-shrink: 0;
            z-index: 50;
        }
        @media (max-width: 640px) {
            .pagina-layout-dashboard .sidebar {
                position: static !important;
                width: 100% !important;
                height: auto !important;
                max-height: none !important;
            }
            .conteudo-principal {
                width: 100% !important;
                margin-left: 0 !important;
            }
        }
    `;
}

function criarShellComSidebar(nomeAdminParam = null) {
    const containerPagina = document.createElement('div');
    containerPagina.className = 'pagina-layout-dashboard';
    containerPagina.style.cssText = `
        display: flex;
        width: 100%;
        min-height: 100vh;
    `;

    const nomeInicialSidebar = obterNomeAdminStorage(nomeAdminParam);
    const sidebar = criarSidebar('administrador', nomeInicialSidebar);
    containerPagina.appendChild(sidebar);

    const conteudoPrincipal = document.createElement('main');
    conteudoPrincipal.className = 'conteudo-principal';
    conteudoPrincipal.style.cssText = `
        flex: 1 1 auto;
        min-width: 0;
        width: calc(100% - 250px);
        max-width: none !important;
        margin-left: 250px !important;
        margin-right: 0 !important;
        min-height: 100vh;
        box-sizing: border-box;
    `;

    containerPagina.appendChild(conteudoPrincipal);
    return { containerPagina, conteudoPrincipal };
}

export function renderGerenciarAssinaturas(nomeAdminOrCallbacks = {}, maybeCallbacks = {}) {
    const nomePassado = typeof nomeAdminOrCallbacks === 'string' ? nomeAdminOrCallbacks : null;
    const callbacks =
        typeof nomeAdminOrCallbacks === 'object' && nomeAdminOrCallbacks !== null
            ? nomeAdminOrCallbacks
            : maybeCallbacks || {};

    const { containerPagina, conteudoPrincipal } = criarShellComSidebar(
        nomePassado || callbacks.nomeAdmin || null
    );

    const pagina = document.createElement('section');
    pagina.className = 'pagina-gerenciar-assinaturas';

    let listaAssinaturas = [];
    let resumoApi = null;
    let carregando = true;
    let erroApi = '';
    let busca = '';
    let filtroPlano = 'Todos';
    let filtroStatus = 'Todos';
    let filtroCiclo = 'Todos';

    const abrirDetalhes = callbacks.onVisualizar || ((assinatura) => {
        window.location.hash = `#visualizar-assinatura?id=${encodeURIComponent(assinatura.id)}`;
    });

    pagina.innerHTML = `
        <style>
            ${estilosLayoutSidebarPadrao()}
            .ga-breadcrumb { font-size: 0.85rem; color: #64748b; margin-bottom: 0.35rem; }
            .ga-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 1.25rem; }
            .ga-titulo { margin: 0 0 0.25rem; font-size: 1.75rem; font-weight: 700; color: #0f172a; }
            .ga-subtitulo { margin: 0; font-size: 0.92rem; color: #64748b; }
            .ga-kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1rem; margin-bottom: 1.25rem; }
            .ga-kpi { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1.1rem 1.25rem; display: flex; flex-direction: column; gap: 0.35rem; }
            .ga-kpi-label { font-size: 0.8rem; color: #64748b; font-weight: 500; }
            .ga-kpi-valor { font-size: 1.45rem; font-weight: 700; color: #0f172a; }
            .ga-kpi-meta { font-size: 0.74rem; color: #64748b; font-weight: 500; }
            .ga-filtros { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 0.9rem 1.15rem; display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1.25rem; flex-wrap: wrap; }
            .ga-busca { flex: 1 1 240px; padding: 0.55rem 0.85rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.85rem; }
            .ga-select { padding: 0.55rem 0.8rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.84rem; background: #fff; color: #334155; }
            .ga-btn-exportar { margin-left: auto; background: #fff; border: 1px solid #cbd5e1; border-radius: 8px; padding: 0.55rem 0.95rem; font-size: 0.84rem; font-weight: 600; color: #334155; cursor: pointer; }
            .ga-btn-exportar:hover { background: #f8fafc; }
            .ga-tabela-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; }
            .ga-tabela-wrap { overflow-x: auto; }
            .ga-tabela { width: 100%; border-collapse: collapse; font-size: 0.84rem; text-align: left; }
            .ga-tabela th { background: #f8fafc; color: #64748b; font-size: 0.74rem; font-weight: 600; padding: 0.8rem 1rem; border-bottom: 1px solid #e2e8f0; text-transform: uppercase; }
            .ga-tabela td { padding: 0.9rem 1rem; border-bottom: 1px solid #f1f5f9; color: #334155; vertical-align: middle; }
            .ga-linha { cursor: pointer; }
            .ga-linha:hover { background: #f8fafc; }
            .ga-emp-nome { font-weight: 700; color: #0f172a; display: block; }
            .ga-emp-cnpj { font-size: 0.74rem; color: #64748b; display: block; margin-top: 0.1rem; }
            .ga-pill { display: inline-block; padding: 0.2rem 0.65rem; border-radius: 999px; font-size: 0.74rem; font-weight: 600; }
            .ga-pill.ativa { background: #dcfce7; color: #15803d; }
            .ga-pill.cancelada { background: #fee2e2; color: #b91c1c; }
            .ga-pill.pendente { background: #fef9c3; color: #a16207; }
            .ga-btn-detalhes { background: none; border: none; color: #64748b; font-size: 1.05rem; cursor: pointer; padding: 0.25rem 0.45rem; border-radius: 6px; }
            .ga-btn-detalhes:hover { background: #e2e8f0; color: #0f172a; }
            .ga-rodape { display: flex; justify-content: space-between; align-items: center; padding: 0.85rem 1rem; font-size: 0.8rem; color: #64748b; flex-wrap: wrap; gap: 0.5rem; }
            @media (max-width: 1024px) { .ga-kpis { grid-template-columns: repeat(2, 1fr); } }
            @media (max-width: 640px) { .ga-kpis { grid-template-columns: 1fr; } }
        </style>

        <div class="ga-breadcrumb">Assinatura &gt; Gerenciar assinatura</div>
        <header class="ga-header">
            <div>
                <h1 class="ga-titulo">Assinaturas</h1>
                <p class="ga-subtitulo">Acompanhe e gerencie as assinaturas das empresas e instituições cadastradas na plataforma.</p>
            </div>
        </header>

        <section class="ga-kpis" id="ga-kpis"></section>

        <section class="ga-filtros">
            <input type="text" id="ga-busca" class="ga-busca" placeholder="Buscar empresa ou CNPJ..." />
            <select id="ga-plano" class="ga-select">
                <option value="Todos">Todos os planos</option>
                <option value="Gratuito">Gratuito</option>
                <option value="Profissional">Profissional</option>
                <option value="Empresarial/Educacional">Empresarial/Educacional</option>
            </select>
            <select id="ga-status" class="ga-select">
                <option value="Todos">Todos os status</option>
                <option value="Ativa">Ativa</option>
                <option value="Pendente">Pendente</option>
                <option value="Cancelada">Cancelada</option>
            </select>
            <select id="ga-ciclo" class="ga-select">
                <option value="Todos">Todos os ciclos</option>
                <option value="Mensal">Mensal</option>
                <option value="Anual">Anual</option>
                <option value="Gratuito">Gratuito</option>
            </select>
            <button type="button" id="ga-exportar" class="ga-btn-exportar">↓ Exportar</button>
        </section>

        <section class="ga-tabela-card">
            <div class="ga-tabela-wrap">
                <table class="ga-tabela">
                    <thead>
                        <tr>
                            <th>Empresa / Instituição</th>
                            <th>Plano</th>
                            <th>Ciclo</th>
                            <th>Valor</th>
                            <th>Início</th>
                            <th>Próxima cobrança</th>
                            <th>Status</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody id="ga-corpo"></tbody>
                </table>
            </div>
            <div class="ga-rodape" id="ga-rodape"></div>
        </section>
    `;

    function renderizarKpis() {
        const ativas = resumoApi?.ativas ?? listaAssinaturas.filter((a) => a.status === 'Ativa').length;
        const gratuitas =
            resumoApi?.gratuitas ??
            listaAssinaturas.filter((a) => a.ciclo === 'Gratuito' || Number(a.valor) === 0).length;
        const canceladas =
            resumoApi?.canceladas ?? listaAssinaturas.filter((a) => a.status === 'Cancelada').length;
        const mrr =
            resumoApi?.receitaRecorrenteMensal ??
            listaAssinaturas
                .filter((a) => a.status === 'Ativa')
                .reduce((acc, a) => acc + Number(a.valor || 0), 0);

        pagina.querySelector('#ga-kpis').innerHTML = `
            <article class="ga-kpi">
                <span class="ga-kpi-label">Assinaturas ativas</span>
                <strong class="ga-kpi-valor">${escapar(ativas)}</strong>
                <span class="ga-kpi-meta">Dados da API</span>
            </article>
            <article class="ga-kpi">
                <span class="ga-kpi-label">Plano gratuito</span>
                <strong class="ga-kpi-valor">${escapar(gratuitas)}</strong>
                <span class="ga-kpi-meta">Empresas e instituições</span>
            </article>
            <article class="ga-kpi">
                <span class="ga-kpi-label">Assinaturas canceladas</span>
                <strong class="ga-kpi-valor">${escapar(canceladas)}</strong>
                <span class="ga-kpi-meta">Status cancelada</span>
            </article>
            <article class="ga-kpi">
                <span class="ga-kpi-label">Receita recorrente mensal</span>
                <strong class="ga-kpi-valor">${formatarMoeda(mrr)}</strong>
                <span class="ga-kpi-meta">Assinaturas ativas</span>
            </article>
        `;
    }

    function obterFiltrados() {
        return listaAssinaturas.filter((item) => {
            const termo = busca.trim().toLowerCase();
            const matchBusca =
                !termo ||
                String(item.empresa || '').toLowerCase().includes(termo) ||
                String(item.cnpj || '').toLowerCase().includes(termo);
            const matchPlano =
                filtroPlano === 'Todos' ||
                item.plano === filtroPlano ||
                item.tipo_plano === filtroPlano;
            const matchStatus = filtroStatus === 'Todos' || item.status === filtroStatus;
            const matchCiclo = filtroCiclo === 'Todos' || item.ciclo === filtroCiclo;
            return matchBusca && matchPlano && matchStatus && matchCiclo;
        });
    }

    function renderizarTabela() {
        renderizarKpis();
        const tbody = pagina.querySelector('#ga-corpo');

        if (carregando) {
            tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:2rem;color:#64748b;">Carregando assinaturas...</td></tr>`;
            pagina.querySelector('#ga-rodape').innerHTML = `<span>Carregando...</span>`;
            return;
        }

        if (erroApi) {
            tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:2rem;color:#b91c1c;">Erro ao carregar assinaturas: ${escapar(erroApi)}</td></tr>`;
            pagina.querySelector('#ga-rodape').innerHTML = `<span>0 assinaturas</span>`;
            return;
        }

        const filtrados = obterFiltrados();

        if (!filtrados.length) {
            tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:2rem;color:#64748b;">Nenhuma assinatura encontrada.</td></tr>`;
        } else {
            tbody.innerHTML = filtrados
                .map((item) => {
                    const classeStatus =
                        item.status === 'Ativa'
                            ? 'ativa'
                            : item.status === 'Cancelada'
                            ? 'cancelada'
                            : 'pendente';
                    return `
                        <tr class="ga-linha" data-id="${escapar(item.id)}">
                            <td>
                                <span class="ga-emp-nome">${escapar(item.empresa)}</span>
                                <span class="ga-emp-cnpj">CNPJ ${escapar(item.cnpj)}</span>
                            </td>
                            <td><strong style="color:#0f172a;">${escapar(item.plano)}</strong></td>
                            <td>${escapar(item.ciclo)}</td>
                            <td><strong style="color:#0f172a;">${formatarMoeda(item.valor)}</strong></td>
                            <td>${escapar(item.inicio)}</td>
                            <td>${escapar(item.proximaCobranca)}</td>
                            <td><span class="ga-pill ${classeStatus}">${escapar(item.status)}</span></td>
                            <td><button type="button" class="ga-btn-detalhes" data-id="${escapar(item.id)}" title="Visualizar assinatura">⋮</button></td>
                        </tr>
                    `;
                })
                .join('');
        }

        pagina.querySelector('#ga-rodape').innerHTML = `
            <span>Mostrando ${filtrados.length} de ${listaAssinaturas.length} assinatura(s)</span>
        `;

        tbody.querySelectorAll('.ga-linha').forEach((tr) => {
            tr.addEventListener('click', () => {
                const alvo = listaAssinaturas.find((a) => String(a.id) === String(tr.dataset.id));
                if (alvo) abrirDetalhes(alvo);
            });
        });
    }

    async function carregarAssinaturas() {
        carregando = true;
        erroApi = '';
        renderizarTabela();

        try {
            const dados = await requisicaoAssinaturasAdmin('');
            listaAssinaturas = Array.isArray(dados.assinaturas) ? dados.assinaturas : [];
            resumoApi = dados.resumo || null;
        } catch (err) {
            erroApi = err.message;
            listaAssinaturas = [];
            resumoApi = null;
        } finally {
            carregando = false;
            renderizarTabela();
        }
    }

    pagina.querySelector('#ga-busca').addEventListener('input', (e) => {
        busca = e.target.value;
        renderizarTabela();
    });
    pagina.querySelector('#ga-plano').addEventListener('change', (e) => {
        filtroPlano = e.target.value;
        renderizarTabela();
    });
    pagina.querySelector('#ga-status').addEventListener('change', (e) => {
        filtroStatus = e.target.value;
        renderizarTabela();
    });
    pagina.querySelector('#ga-ciclo').addEventListener('change', (e) => {
        filtroCiclo = e.target.value;
        renderizarTabela();
    });
    pagina.querySelector('#ga-exportar').addEventListener('click', () => {
        const linhas = obterFiltrados().map(
            (i) => `${i.empresa};${i.cnpj};${i.plano};${i.ciclo};${formatarMoeda(i.valor)};${i.status}`
        );
        const csv = 'Empresa;CNPJ;Plano;Ciclo;Valor;Status\n' + linhas.join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'assinaturas-conecta-talent.csv';
        a.click();
        URL.revokeObjectURL(url);
    });

    conteudoPrincipal.appendChild(pagina);
    containerPagina.appendChild(conteudoPrincipal);

    carregarAssinaturas();
    return containerPagina;
}

export function renderVisualizarAssinatura(assinaturaId, callbacks = {}) {
    const voltar = callbacks.onVoltar || (() => {
        window.location.hash = '#gerenciar-assinaturas';
    });

    const verEmpresa = callbacks.onVerEmpresa || (() => {
        window.location.hash = '#gerenciar-usuarios';
    });

    const { containerPagina, conteudoPrincipal } = criarShellComSidebar(callbacks.nomeAdmin || null);
    const pagina = document.createElement('section');
    pagina.className = 'pagina-visualizar-assinatura';
    pagina.innerHTML = `
        <style>${estilosLayoutSidebarPadrao()}</style>
        <div style="padding:1.5rem;color:#64748b;">Carregando detalhes da assinatura...</div>
    `;
    conteudoPrincipal.appendChild(pagina);

    function montarConteudo(assinatura) {
        pagina.innerHTML = `
            <style>
                ${estilosLayoutSidebarPadrao()}
                .va-breadcrumb { font-size: 0.85rem; color: #64748b; margin-bottom: 0.35rem; }
                .va-titulo { margin: 0 0 0.25rem; font-size: 1.75rem; font-weight: 700; color: #0f172a; }
                .va-subtitulo { margin: 0 0 1.5rem; font-size: 0.92rem; color: #64748b; }
                .va-grid { display: grid; grid-template-columns: minmax(0, 1.75fr) minmax(290px, 1fr); gap: 1.5rem; align-items: start; }
                .va-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1.4rem; }
                .va-card h2 { margin: 0 0 1rem; font-size: 0.98rem; font-weight: 700; color: #0f172a; }
                .va-emp-topo { display: flex; justify-content: space-between; align-items: center; padding-bottom: 1rem; margin-bottom: 1rem; border-bottom: 1px solid #f1f5f9; gap: 0.75rem; }
                .va-emp-info { display: flex; align-items: center; gap: 0.8rem; }
                .va-sigla { width: 42px; height: 42px; border-radius: 10px; background: #dbeafe; color: #1d4ed8; font-weight: 700; font-size: 0.92rem; display: flex; align-items: center; justify-content: center; }
                .va-emp-nome { font-size: 1rem; font-weight: 700; color: #0f172a; display: block; }
                .va-emp-cnpj { font-size: 0.78rem; color: #64748b; display: block; }
                .va-badge { background: #dcfce7; color: #15803d; padding: 0.22rem 0.65rem; border-radius: 999px; font-size: 0.72rem; font-weight: 700; text-transform: uppercase; }
                .va-badge.cancelada { background: #fee2e2; color: #b91c1c; }
                .va-dados-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem 1.5rem; margin-bottom: 1.15rem; }
                .va-campo small { display: block; font-size: 0.75rem; color: #64748b; margin-bottom: 0.2rem; }
                .va-campo strong { font-size: 0.88rem; color: #0f172a; font-weight: 600; }
                .va-aviso-azul { background: #eff6ff; border: 1px solid #dbeafe; color: #1e40af; border-radius: 8px; padding: 0.75rem 0.95rem; font-size: 0.78rem; margin-bottom: 1.15rem; }
                .va-acoes { display: flex; gap: 0.75rem; flex-wrap: wrap; }
                .va-btn { background: #fff; border: 1px solid #cbd5e1; color: #334155; border-radius: 8px; padding: 0.58rem 1.05rem; font-size: 0.84rem; font-weight: 600; cursor: pointer; }
                .va-btn:hover { background: #f8fafc; }
                .va-col-direita { display: flex; flex-direction: column; gap: 1.25rem; }
                .va-plano-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 1.1rem; }
                .va-plano-box h3 { margin: 0 0 0.2rem; font-size: 1.05rem; color: #0f172a; }
                .va-plano-box p { margin: 0 0 0.85rem; font-size: 0.78rem; color: #64748b; }
                .va-plano-valor { font-size: 1.35rem; font-weight: 800; color: #0f172a; padding-bottom: 0.85rem; margin-bottom: 0.85rem; border-bottom: 1px solid #e2e8f0; }
                .va-plano-valor small { font-size: 0.8rem; font-weight: 500; color: #64748b; }
                .va-recursos { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.45rem; font-size: 0.8rem; color: #334155; }
                .va-recursos li::before { content: "✓ "; color: #16a34a; font-weight: 700; }
                .va-timeline { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.9rem; }
                .va-timeline li { display: flex; align-items: flex-start; gap: 0.65rem; }
                .va-ponto { width: 8px; height: 8px; border-radius: 50%; background: #1d4ed8; margin-top: 0.35rem; flex-shrink: 0; }
                .va-timeline strong { display: block; font-size: 0.84rem; color: #0f172a; }
                .va-timeline small { display: block; font-size: 0.74rem; color: #64748b; }
                @media (max-width: 960px) { .va-grid { grid-template-columns: 1fr; } }
                @media (max-width: 560px) { .va-dados-grid { grid-template-columns: 1fr; } }
            </style>

            <div class="va-breadcrumb">Assinatura &gt; Gerenciar assinatura &gt; Visualizar assinatura</div>
            <h1 class="va-titulo">Visualizar assinatura</h1>
            <p class="va-subtitulo">Consulte os detalhes da assinatura e o plano contratado pela empresa.</p>

            <div class="va-grid">
                <section class="va-card">
                    <h2>Dados da assinatura</h2>
                    <div class="va-emp-topo">
                        <div class="va-emp-info">
                            <span class="va-sigla">${escapar(assinatura.sigla)}</span>
                            <div>
                                <span class="va-emp-nome">${escapar(assinatura.empresa)}</span>
                                <span class="va-emp-cnpj">CNPJ ${escapar(assinatura.cnpj)}</span>
                            </div>
                        </div>
                        <span class="va-badge ${assinatura.status === 'Ativa' ? '' : 'cancelada'}">${escapar(assinatura.status)}</span>
                    </div>

                    <div class="va-dados-grid">
                        <div class="va-campo"><small>Plano contratado</small><strong>${escapar(assinatura.plano)}</strong></div>
                        <div class="va-campo"><small>Ciclo de cobrança</small><strong>${escapar(assinatura.ciclo)}</strong></div>
                        <div class="va-campo"><small>Valor contratado</small><strong>${formatarMoeda(assinatura.valor)}${assinatura.ciclo === 'Anual' ? ' / ano' : ' / mês'}</strong></div>
                        <div class="va-campo"><small>Data de início</small><strong>${escapar(assinatura.inicio)}</strong></div>
                        <div class="va-campo"><small>Data de término</small><strong>${escapar(assinatura.fim)}</strong></div>
                        <div class="va-campo"><small>Responsável</small><strong>${escapar(assinatura.responsavel)}</strong></div>
                        <div class="va-campo"><small>E-mail</small><strong>${escapar(assinatura.email)}</strong></div>
                        <div class="va-campo"><small>Motivo cancelamento</small><strong>${escapar(assinatura.motivo_cancelamento || '—')}</strong></div>
                    </div>

                    <div class="va-aviso-azul">
                        O administrador possui acesso somente para consulta. Alterações ou cancelamento da assinatura são realizados pela empresa responsável pela conta.
                    </div>

                    <div class="va-acoes">
                        <button type="button" class="va-btn" id="va-ver-empresa">Ver empresa</button>
                        <button type="button" class="va-btn" id="va-voltar">Voltar para assinaturas</button>
                    </div>
                </section>

                <div class="va-col-direita">
                    <section class="va-card">
                        <h2>Plano atual</h2>
                        <div class="va-plano-box">
                            <h3>${escapar(assinatura.plano)}</h3>
                            <p>${escapar(assinatura.descricaoPlano)}</p>
                            <div class="va-plano-valor">${formatarMoeda(assinatura.valor)} <small>${assinatura.ciclo === 'Anual' ? '/ano' : '/mês'}</small></div>
                            <ul class="va-recursos">
                                ${(assinatura.recursosPlano || []).map((r) => `<li>${escapar(r)}</li>`).join('')}
                            </ul>
                        </div>
                    </section>

                    <section class="va-card">
                        <h2>Histórico</h2>
                        <ul class="va-timeline">
                            ${(assinatura.historico || [])
                                .map(
                                    (h) => `
                                <li>
                                    <span class="va-ponto"></span>
                                    <div>
                                        <strong>${escapar(h.titulo)}</strong>
                                        <small>${escapar(h.data)}</small>
                                    </div>
                                </li>
                            `
                                )
                                .join('')}
                        </ul>
                    </section>
                </div>
            </div>
        `;

        pagina.querySelector('#va-ver-empresa')?.addEventListener('click', () => verEmpresa(assinatura));
        pagina.querySelector('#va-voltar')?.addEventListener('click', voltar);
    }

    (async () => {
        try {
            if (assinaturaId) {
                const dados = await requisicaoAssinaturasAdmin(`/${encodeURIComponent(assinaturaId)}`);
                if (dados.assinatura) {
                    montarConteudo(dados.assinatura);
                    return;
                }
            }
            const lista = await requisicaoAssinaturasAdmin('');
            const primeira = (lista.assinaturas || [])[0];
            if (primeira) {
                montarConteudo(primeira);
            } else {
                pagina.innerHTML = `<div style="padding:1.5rem;color:#64748b;">Assinatura não encontrada.</div>`;
            }
        } catch (err) {
            pagina.innerHTML = `<div style="padding:1.5rem;color:#b91c1c;">Erro ao carregar assinatura: ${escapar(err.message)}</div>`;
        }
    })();

    return containerPagina;
}
