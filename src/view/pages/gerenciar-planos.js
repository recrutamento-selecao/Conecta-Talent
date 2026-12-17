import { criarSidebar } from '../components/sidebar.js';

const API_BASE = '/planos-admin';
const TIPOS_PLANO = ['Gratuito', 'Profissional', 'Empresarial/Educacional'];

function obterTokenAuth() {
    return (
        localStorage.getItem('token') ||
        localStorage.getItem('access_token') ||
        sessionStorage.getItem('token') ||
        sessionStorage.getItem('access_token') ||
        ''
    );
}

async function requisicaoPlanosAdmin(caminho = '', opcoes = {}) {
    const token = obterTokenAuth();
    const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(opcoes.headers || {})
    };

    const resposta = await fetch(`${API_BASE}${caminho}`, {
        ...opcoes,
        headers
    });

    const dados = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
        const mensagem = dados.erro || dados.error || dados.message || `Falha HTTP ${resposta.status}`;
        throw new Error(mensagem);
    }

    return dados;
}

function escaparHtml(texto = '') {
    return String(texto)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function formatarMoedaBRL(valor) {
    if (valor === null || valor === undefined || valor === '') return '—';
    const numero = Number(valor);
    if (Number.isNaN(numero)) return 'R$ 0,00';
    return numero.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });
}

function formatarDataHora(dataRaw) {
    if (!dataRaw) return '—';
    const data = new Date(dataRaw);
    if (Number.isNaN(data.getTime())) return String(dataRaw);
    const dia = data.toLocaleDateString('pt-BR');
    const hora = data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    return `${dia} às ${hora}`;
}

function normalizarLimiteExibicao(valor) {
    if (valor === -1 || valor === 'Ilimitados' || valor === 'Ilimitadas' || valor === 'Ilimitado') {
        return 'Ilimitados';
    }
    const num = Number(valor);
    if (Number.isNaN(num)) return String(valor ?? 0);
    return `${num}`;
}

function normalizarRecursos(raw) {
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

function extrairPercentualDesconto(raw) {
    if (raw === null || raw === undefined) return null;
    const limpo = String(raw).replace('%', '').replace(',', '.').trim();
    if (!limpo) return null;
    const num = Number(limpo);
    return Number.isNaN(num) ? null : num;
}

function calcularValorAnualPorMensalEDesconto(valorMensal, descontoRaw) {
    const mensal = Number(valorMensal);
    if (Number.isNaN(mensal) || mensal < 0) return '';
    const pct = extrairPercentualDesconto(descontoRaw);
    const totalBase = mensal * 12;
    const totalFinal = pct !== null ? totalBase * (1 - pct / 100) : totalBase;
    return Math.max(0, Number(totalFinal.toFixed(2))).toFixed(2);
}

export function renderGerenciarPlanos(nomeAdminParam = null) {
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

    const pagina = document.createElement('section');
    pagina.className = 'pagina-gerenciar-planos';

    let planos = [];
    let resumoApi = null;
    let termoBusca = '';
    let filtroStatus = 'todos';
    let erroCarregamento = '';
    let carregando = false;
    let planoSelecionadoId = null;

    pagina.innerHTML = `
        <style>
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
            .pagina-gerenciar-planos {
                font-family: inherit;
                color: #0f172a;
                width: 100%;
                max-width: none !important;
                min-width: 0;
                margin: 0;
                box-sizing: border-box;
            }
            .gp-header {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 1rem;
                width: 100%;
                background: transparent !important;
                border: none !important;
                box-shadow: none !important;
                padding: 0 0 1.25rem 0 !important;
                margin: 0 !important;
            }
            .gp-header h1 {
                margin: 0 0 0.25rem;
                font-size: 1.75rem;
                font-weight: 700;
                line-height: 1.2;
                color: #0f172a;
            }
            .gp-header p {
                margin: 0;
                color: #64748b;
                font-size: 0.92rem;
                line-height: 1.4;
            }
            .gp-header-acoes {
                display: flex;
                gap: 0.65rem;
                flex-wrap: wrap;
            }
            .gp-btn {
                height: 38px;
                padding: 0 14px;
                border-radius: 8px;
                font-size: 0.85rem;
                font-weight: 600;
                cursor: pointer;
                border: 1px solid transparent;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 0.35rem;
                white-space: nowrap;
            }
            .gp-btn:disabled {
                opacity: 0.55;
                cursor: not-allowed;
            }
            .gp-btn-primario {
                background: #2563eb;
                color: #ffffff;
                border-color: #2563eb;
            }
            .gp-btn-primario:hover:not(:disabled) {
                background: #1d4ed8;
            }
            .gp-btn-secundario {
                background: #ffffff;
                color: #1e293b;
                border-color: #cbd5e1;
            }
            .gp-btn-secundario:hover:not(:disabled) {
                background: #f8fafc;
            }
            .gp-btn-perigo {
                background: #ffffff;
                color: #dc2626;
                border-color: #fca5a5;
            }
            .gp-btn-perigo:hover:not(:disabled) {
                background: #fef2f2;
            }
            .gp-btn-perigo-solido {
                background: #dc2626;
                color: #ffffff;
                border-color: #dc2626;
            }
            .gp-btn-perigo-solido:hover:not(:disabled) {
                background: #b91c1c;
            }
            .gp-resumo-grid {
                display: grid;
                grid-template-columns: repeat(4, minmax(0, 1fr));
                gap: 1rem;
                width: 100%;
                margin-bottom: 1.15rem;
            }
            .gp-resumo-card {
                background: #ffffff;
                border: 1px solid #e2e8f0;
                border-radius: 12px;
                padding: 1rem 1.25rem;
                display: flex;
                flex-direction: column;
                gap: 0.35rem;
                min-width: 0;
                width: 100%;
                box-sizing: border-box;
            }
            .gp-resumo-topo {
                display: flex;
                align-items: center;
                gap: 0.5rem;
                color: #64748b;
                font-size: 0.82rem;
                font-weight: 500;
            }
            .gp-resumo-valor {
                font-size: 1.45rem;
                font-weight: 700;
                color: #0f172a;
            }
            .gp-resumo-delta {
                font-size: 0.75rem;
                color: #64748b;
                font-weight: 500;
            }
            .gp-filtros-card {
                background: #ffffff;
                border: 1px solid #e2e8f0;
                border-radius: 12px;
                padding: 12px 14px;
                display: flex;
                align-items: center;
                gap: 10px;
                flex-wrap: wrap;
                width: 100%;
                max-width: none !important;
                margin-bottom: 1.15rem;
                box-sizing: border-box;
            }
            .gp-input-busca {
                flex: 1 1 220px;
                min-width: 180px;
                height: 38px;
                padding: 0 12px;
                border: 1px solid #cbd5e1;
                border-radius: 8px;
                font-size: 0.875rem;
                background: #f8fafc;
                color: #0f172a;
                outline: none;
                box-sizing: border-box;
            }
            .gp-select {
                height: 38px;
                padding: 0 10px;
                border: 1px solid #cbd5e1;
                border-radius: 8px;
                font-size: 0.85rem;
                background: #ffffff;
                color: #1e293b;
                white-space: nowrap;
                flex-shrink: 0;
                box-sizing: border-box;
            }
            .gp-btn-limpar {
                height: 38px;
                padding: 0 12px;
                border: 1px solid transparent;
                border-radius: 8px;
                background: transparent;
                color: #475569;
                font-weight: 500;
                font-size: 0.85rem;
                cursor: pointer;
                white-space: nowrap;
                flex-shrink: 0;
                margin-left: auto;
            }
            .gp-btn-limpar:hover {
                background: #f1f5f9;
                color: #0f172a;
            }
            .gp-conteudo-grid {
                display: grid;
                grid-template-columns: minmax(0, 1fr);
                gap: 1.25rem;
                width: 100%;
                max-width: none !important;
                align-items: start;
            }
            .gp-conteudo-grid.com-detalhes {
                grid-template-columns: minmax(0, 1.75fr) minmax(310px, 1fr);
            }
            .gp-tabela-card {
                background: #ffffff;
                border: 1px solid #e2e8f0;
                border-radius: 12px;
                overflow: hidden;
                min-width: 0;
                width: 100%;
                max-width: none !important;
                box-sizing: border-box;
            }
            .gp-tabela-wrap {
                overflow-x: auto;
                width: 100%;
            }
            .gp-tabela {
                width: 100%;
                border-collapse: collapse;
                font-size: 0.85rem;
                text-align: left;
            }
            .gp-tabela th {
                background: #f8fafc;
                color: #64748b;
                font-size: 0.75rem;
                font-weight: 600;
                padding: 0.75rem 0.9rem;
                border-bottom: 1px solid #e2e8f0;
                white-space: nowrap;
            }
            .gp-tabela td {
                padding: 0.75rem 0.9rem;
                border-bottom: 1px solid #f1f5f9;
                color: #334155;
                vertical-align: middle;
            }
            .gp-linha-plano {
                cursor: pointer;
                transition: background-color 0.15s ease;
            }
            .gp-linha-plano:hover {
                background: #f8fafc;
            }
            .gp-linha-selecionada {
                background: #eff6ff !important;
            }
            .gp-plano-nome {
                font-weight: 600;
                color: #0f172a;
                display: block;
            }
            .gp-plano-desc {
                font-size: 0.78rem;
                color: #64748b;
                display: block;
                margin-top: 0.15rem;
            }
            .gp-pill {
                display: inline-block;
                padding: 0.2rem 0.6rem;
                border-radius: 999px;
                font-size: 0.73rem;
                font-weight: 600;
                white-space: nowrap;
            }
            .gp-pill.tipo { background: #dbeafe; color: #1d4ed8; }
            .gp-pill.ativa { background: #dcfce7; color: #15803d; }
            .gp-pill.inativo { background: #fee2e2; color: #b91c1c; }
            .gp-acoes-td {
                display: flex;
                gap: 0.4rem;
                flex-wrap: wrap;
            }
            .gp-btn-acao {
                padding: 0.32rem 0.6rem;
                border-radius: 6px;
                border: 1px solid #cbd5e1;
                background: #ffffff;
                color: #1e293b;
                font-size: 0.78rem;
                font-weight: 600;
                cursor: pointer;
            }
            .gp-btn-acao:hover {
                background: #f1f5f9;
            }
            .gp-btn-acao.primario {
                border-color: #bfdbfe;
                background: #eff6ff;
                color: #1d4ed8;
            }
            .gp-btn-acao.excluir {
                border-color: #fca5a5;
                background: #fff5f5;
                color: #dc2626;
            }
            .gp-btn-acao.excluir:hover {
                background: #fee2e2;
            }
            .gp-detalhes-card {
                display: none;
                background: #ffffff;
                border: 1px solid #e2e8f0;
                border-radius: 12px;
                padding: 1.25rem;
                position: sticky;
                top: 20px;
                align-self: start;
                max-height: calc(100vh - 40px);
                overflow-y: auto;
                box-sizing: border-box;
            }
            .gp-detalhes-card.visivel {
                display: block;
            }
            .gp-detalhes-topo {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 1rem;
            }
            .gp-detalhes-topo h2 {
                margin: 0;
                font-size: 1rem;
                color: #0f172a;
            }
            .gp-btn-fechar-detalhe {
                background: transparent;
                border: none;
                font-size: 1.1rem;
                color: #64748b;
                cursor: pointer;
            }
            .gp-perfil-destaque {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding-bottom: 0.85rem;
                border-bottom: 1px solid #e2e8f0;
                margin-bottom: 0.85rem;
                gap: 0.5rem;
            }
            .gp-box-info {
                border: 1px solid #e2e8f0;
                border-radius: 10px;
                padding: 0.9rem;
                margin-bottom: 0.9rem;
            }
            .gp-box-info h3 {
                margin: 0 0 0.65rem;
                font-size: 0.85rem;
                color: #0f172a;
            }
            .gp-linha-dado {
                display: flex;
                justify-content: space-between;
                gap: 0.75rem;
                font-size: 0.8rem;
                padding: 0.3rem 0;
            }
            .gp-linha-dado span:first-child { color: #64748b; }
            .gp-linha-dado span:last-child { color: #0f172a; font-weight: 500; text-align: right; }
            .gp-recursos-lista {
                margin: 0.35rem 0 0;
                padding-left: 1.1rem;
                font-size: 0.8rem;
                color: #334155;
            }
            .gp-acoes-detalhe {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 0.65rem;
                margin-top: 1rem;
            }
            .gp-acoes-detalhe .gp-btn-excluir-cheio {
                grid-column: 1 / -1;
            }
            .gp-modal-backdrop {
                position: fixed !important;
                inset: 0 !important;
                background: rgba(15, 23, 42, 0.5) !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                padding: 1rem !important;
                z-index: 999999 !important;
            }
            .gp-modal-box {
                position: relative !important;
                background: #ffffff !important;
                border-radius: 16px !important;
                max-width: 580px !important;
                width: 100% !important;
                max-height: 90vh !important;
                overflow-y: auto !important;
                padding: 1.65rem 1.8rem !important;
                box-shadow: 0 24px 48px rgba(15, 23, 42, 0.25) !important;
                z-index: 1000000 !important;
                box-sizing: border-box;
            }
            .gp-modal-close {
                position: absolute;
                top: 1.1rem;
                right: 1.15rem;
                background: transparent;
                border: none;
                color: #64748b;
                font-size: 1.2rem;
                line-height: 1;
                cursor: pointer;
                padding: 0.25rem;
                border-radius: 6px;
            }
            .gp-modal-close:hover {
                background: #f1f5f9;
                color: #0f172a;
            }
            .gp-form-grid {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 0.85rem;
                margin-top: 1rem;
            }
            .gp-form-grupo {
                display: flex;
                flex-direction: column;
                gap: 0.3rem;
            }
            .gp-form-grupo.cheio {
                grid-column: 1 / -1;
            }
            .gp-form-grupo label {
                font-size: 0.8rem;
                font-weight: 600;
                color: #334155;
            }
            .gp-campo-form,
            .gp-select-form,
            .gp-textarea-form {
                border: 1px solid #cbd5e1;
                border-radius: 8px;
                padding: 0.55rem 0.7rem;
                font-size: 0.85rem;
                color: #0f172a;
                background: #ffffff;
                font-family: inherit;
                box-sizing: border-box;
            }
            .gp-textarea-form {
                min-height: 82px;
                resize: vertical;
            }
            .gp-modal-rodape {
                display: flex;
                justify-content: flex-end;
                gap: 0.65rem;
                margin-top: 1.25rem;
            }
            @media (max-width: 1100px) {
                .gp-resumo-grid { grid-template-columns: repeat(2, 1fr); }
                .gp-conteudo-grid,
                .gp-conteudo-grid.com-detalhes { grid-template-columns: 1fr; }
                .gp-detalhes-card.visivel { position: static; max-height: none; overflow-y: visible; }
                .gp-btn-limpar { margin-left: 0; }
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
                .gp-resumo-grid { grid-template-columns: 1fr; }
                .gp-form-grid { grid-template-columns: 1fr; }
            }
        </style>

        <header class="gp-header">
            <div>
                <h1>Gerenciar planos</h1>
                <p>Crie, edite e altere o status dos planos disponíveis na plataforma.</p>
            </div>
            <div class="gp-header-acoes">
                <button type="button" class="gp-btn gp-btn-secundario" id="gp-btn-atualizar">Atualizar</button>
                <button type="button" class="gp-btn gp-btn-primario" id="gp-btn-novo-plano">+ Novo plano</button>
            </div>
        </header>

        <section class="gp-resumo-grid" id="gp-resumo-grid"></section>

        <section class="gp-filtros-card">
            <input
                type="text"
                id="gp-filtro-busca"
                class="gp-input-busca"
                placeholder="Buscar por nome, tipo ou descrição do plano..."
            />
            <select id="gp-filtro-status" class="gp-select">
                <option value="todos">Status: Todos</option>
                <option value="Ativo">Ativo</option>
                <option value="Inativo">Inativo</option>
            </select>
            <button type="button" id="gp-btn-limpar-filtros" class="gp-btn-limpar">↻ Limpar filtros</button>
        </section>

        <section class="gp-conteudo-grid" id="gp-conteudo-grid">
            <div class="gp-tabela-card">
                <div class="gp-tabela-wrap" id="gp-tabela-container"></div>
            </div>

            <aside class="gp-detalhes-card" id="gp-painel-detalhes"></aside>
        </section>
    `;

    function montarModal(conteudoEl, aoFechar) {
        document.querySelectorAll('.gp-modal-backdrop').forEach((el) => el.remove());

        const backdrop = document.createElement('div');
        backdrop.className = 'gp-modal-backdrop';

        const box = document.createElement('div');
        box.className = 'gp-modal-box';

        const btnTopo = document.createElement('button');
        btnTopo.type = 'button';
        btnTopo.className = 'gp-modal-close';
        btnTopo.setAttribute('aria-label', 'Fechar modal');
        btnTopo.textContent = '✕';

        let encerrado = false;
        const fechar = () => {
            if (encerrado) return;
            encerrado = true;
            backdrop.remove();
            if (typeof aoFechar === 'function') aoFechar();
        };

        btnTopo.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            fechar();
        });

        box.append(btnTopo, conteudoEl);
        backdrop.append(box);
        document.body.append(backdrop);

        return fechar;
    }

    function calcularResumo() {
        if (resumoApi && typeof resumoApi === 'object') {
            return {
                totalPlanos: Number(resumoApi.totalPlanos ?? planos.length),
                ativos: Number(
                    resumoApi.ativos ?? planos.filter((p) => p.status === 'Ativo' || p.status_plano === true).length
                ),
                inativos: Number(
                    resumoApi.inativos ?? planos.filter((p) => p.status === 'Inativo' || p.status_plano === false).length
                ),
                assinaturasAtivas: Number(resumoApi.assinaturasAtivas ?? resumoApi.empresasAtivas ?? 0),
                receitaMensal: Number(resumoApi.receitaMensal ?? 0)
            };
        }

        const ativos = planos.filter((p) => p.status === 'Ativo' || p.status_plano === true).length;
        return {
            totalPlanos: planos.length,
            ativos,
            inativos: planos.length - ativos,
            assinaturasAtivas: 0,
            receitaMensal: 0
        };
    }

    function renderizarResumo() {
        const resumo = calcularResumo();
        const grid = pagina.querySelector('#gp-resumo-grid');
        const cards = [
            {
                titulo: 'Total de planos',
                valor: String(resumo.totalPlanos),
                delta: `${resumo.ativos} ativos e ${resumo.inativos} inativos`
            },
            {
                titulo: 'Planos ativos',
                valor: String(resumo.ativos),
                delta: 'Disponíveis para contratação'
            },
            {
                titulo: 'Assinaturas ativas',
                valor: String(resumo.assinaturasAtivas),
                delta: 'Dados da API'
            },
            {
                titulo: 'Receita mensal estimada',
                valor: formatarMoedaBRL(resumo.receitaMensal),
                delta: 'Baseada nos planos ativos'
            }
        ];

        grid.innerHTML = cards
            .map(
                (c) => `
                <article class="gp-resumo-card">
                    <div class="gp-resumo-topo"><span>${escaparHtml(c.titulo)}</span></div>
                    <strong class="gp-resumo-valor">${escaparHtml(c.valor)}</strong>
                    <span class="gp-resumo-delta">${escaparHtml(c.delta)}</span>
                </article>
            `
            )
            .join('');
    }

    function obterPlanosFiltrados() {
        const busca = termoBusca.trim().toLowerCase();
        return planos.filter((plano) => {
            const ativo = plano.status === 'Ativo' || plano.status_plano === true;
            const statusAtual = ativo ? 'Ativo' : 'Inativo';

            if (filtroStatus !== 'todos' && statusAtual !== filtroStatus) {
                return false;
            }

            if (!busca) return true;

            const nome = String(plano.nome ?? plano.nome_plano ?? '').toLowerCase();
            const tipo = String(plano.tipo_plano ?? plano.tipo ?? '').toLowerCase();
            const desc = String(plano.descricao ?? plano.descricao_plano ?? '').toLowerCase();
            return nome.includes(busca) || tipo.includes(busca) || desc.includes(busca);
        });
    }

    function abrirFormularioPlano(planoExistente = null) {
        const editando = Boolean(planoExistente);
        const idPlano = planoExistente?.id ?? planoExistente?.id_plano ?? null;
        const nomeInicial = planoExistente?.nome ?? planoExistente?.nome_plano ?? '';
        const tipoBruto = String(planoExistente?.tipo_plano ?? planoExistente?.tipo ?? 'Gratuito').trim();
        const tipoInicial = TIPOS_PLANO.includes(tipoBruto) ? tipoBruto : 'Gratuito';
        const descInicial = planoExistente?.descricao ?? planoExistente?.descricao_plano ?? '';
        const valorInicial = Number(planoExistente?.precoMensal ?? planoExistente?.valor ?? 0);
        const descontoAnualInicial = planoExistente?.desconto_anual ?? planoExistente?.descontoAnual ?? '';
        const valorAnualInicial =
            planoExistente?.valor_anual !== null && planoExistente?.valor_anual !== undefined
                ? String(planoExistente.valor_anual)
                : planoExistente?.precoAnual !== null && planoExistente?.precoAnual !== undefined
                ? String(planoExistente.precoAnual)
                : '';
        const periodicidadeInicial = planoExistente?.periodicidade === 'anual' ? 'anual' : 'mensal';
        const ativoInicial = planoExistente
            ? planoExistente.status === 'Ativo' || planoExistente.status_plano === true
            : true;

        const recrInicial =
            planoExistente?.limite_recrutadores === -1 || planoExistente?.recrutadores === 'Ilimitados'
                ? '-1'
                : String(planoExistente?.limite_recrutadores ?? planoExistente?.recrutadores ?? 0);
        const vagasInicial =
            planoExistente?.limite_vagas === -1 || planoExistente?.vagas === 'Ilimitadas'
                ? '-1'
                : String(planoExistente?.limite_vagas ?? planoExistente?.vagas ?? 0);
        const usuariosInicial =
            planoExistente?.limite_usuarios === -1 || planoExistente?.candidatos === 'Ilimitados'
                ? '-1'
                : String(planoExistente?.limite_usuarios ?? planoExistente?.candidatos ?? 0);
        const recursosInicial = normalizarRecursos(planoExistente?.recursos).join('\n');

        const formWrap = document.createElement('div');
        formWrap.innerHTML = `
            <h2 style="margin:0 0 0.25rem;font-size:1.25rem;font-weight:700;color:#0f172a;">${editando ? 'Editar plano' : 'Novo plano'}</h2>
            <form id="gp-form-plano">
                <div class="gp-form-grid">
                    <div class="gp-form-grupo">
                        <label for="plano-nome">Nome do plano *</label>
                        <input type="text" id="plano-nome" class="gp-campo-form" maxlength="100" required value="${escaparHtml(nomeInicial)}" />
                    </div>
                    <div class="gp-form-grupo">
                        <label for="plano-tipo">Tipo do plano *</label>
                        <select id="plano-tipo" class="gp-select-form" required>
                            ${TIPOS_PLANO.map(
                                (opcao) =>
                                    `<option value="${escaparHtml(opcao)}" ${tipoInicial === opcao ? 'selected' : ''}>${escaparHtml(opcao)}</option>`
                            ).join('')}
                        </select>
                    </div>
                    <div class="gp-form-grupo cheio">
                        <label for="plano-descricao">Descrição *</label>
                        <input type="text" id="plano-descricao" class="gp-campo-form" required value="${escaparHtml(descInicial)}" />
                    </div>
                    <div class="gp-form-grupo">
                        <label for="plano-valor">Valor mensal (R$) *</label>
                        <input type="number" id="plano-valor" class="gp-campo-form" step="0.01" min="0" required value="${valorInicial}" />
                    </div>
                    <div class="gp-form-grupo">
                        <label for="plano-periodicidade">Periodicidade *</label>
                        <select id="plano-periodicidade" class="gp-select-form">
                            <option value="mensal" ${periodicidadeInicial === 'mensal' ? 'selected' : ''}>mensal</option>
                            <option value="anual" ${periodicidadeInicial === 'anual' ? 'selected' : ''}>anual</option>
                        </select>
                    </div>
                    <div class="gp-form-grupo">
                        <label for="plano-desconto-anual">Desconto anual (%)</label>
                        <input type="text" id="plano-desconto-anual" class="gp-campo-form" maxlength="20" value="${escaparHtml(descontoAnualInicial)}" placeholder="Ex: 20%" />
                    </div>
                    <div class="gp-form-grupo">
                        <label for="plano-valor-anual">Valor anual (R$)</label>
                        <input type="number" id="plano-valor-anual" class="gp-campo-form" step="0.01" min="0" value="${escaparHtml(valorAnualInicial)}" placeholder="Calculado automaticamente" />
                    </div>
                    <div class="gp-form-grupo">
                        <label for="plano-vagas">Limite de vagas *</label>
                        <input type="number" id="plano-vagas" class="gp-campo-form" min="-1" required value="${escaparHtml(vagasInicial)}" />
                    </div>
                    <div class="gp-form-grupo">
                        <label for="plano-recrutadores">Limite de recrutadores *</label>
                        <input type="number" id="plano-recrutadores" class="gp-campo-form" min="-1" required value="${escaparHtml(recrInicial)}" />
                    </div>
                    <div class="gp-form-grupo">
                        <label for="plano-usuarios">Limite de usuários *</label>
                        <input type="number" id="plano-usuarios" class="gp-campo-form" min="-1" required value="${escaparHtml(usuariosInicial)}" />
                    </div>
                    <div class="gp-form-grupo">
                        <label for="plano-status">Status</label>
                        <select id="plano-status" class="gp-select-form">
                            <option value="true" ${ativoInicial ? 'selected' : ''}>Ativo</option>
                            <option value="false" ${!ativoInicial ? 'selected' : ''}>Inativo</option>
                        </select>
                    </div>
                    <div class="gp-form-grupo cheio">
                        <label for="plano-recursos">Recursos (um por linha) *</label>
                        <textarea id="plano-recursos" class="gp-textarea-form" required>${escaparHtml(recursosInicial)}</textarea>
                    </div>
                </div>
                <div class="gp-modal-rodape">
                    <button type="button" class="gp-btn gp-btn-secundario" id="form-cancelar">Cancelar</button>
                    <button type="submit" class="gp-btn gp-btn-primario" id="form-salvar">Salvar plano</button>
                </div>
            </form>
        `;

        const fecharModal = montarModal(formWrap);

        const inputValorMensal = formWrap.querySelector('#plano-valor');
        const inputDescontoAnual = formWrap.querySelector('#plano-desconto-anual');
        const inputValorAnual = formWrap.querySelector('#plano-valor-anual');

        let valorAnualEditadoManualmente = Boolean(valorAnualInicial);

        const atualizarValorAnualAutomatico = () => {
            if (valorAnualEditadoManualmente) return;
            const temMensal = Number(inputValorMensal.value) > 0;
            const temPct = extrairPercentualDesconto(inputDescontoAnual.value) !== null;
            if (!temMensal && !temPct) {
                inputValorAnual.value = '';
                return;
            }
            inputValorAnual.value = calcularValorAnualPorMensalEDesconto(
                inputValorMensal.value,
                inputDescontoAnual.value
            );
        };

        inputDescontoAnual.addEventListener('input', () => {
            valorAnualEditadoManualmente = false;
            atualizarValorAnualAutomatico();
        });

        inputValorMensal.addEventListener('input', () => {
            atualizarValorAnualAutomatico();
        });

        inputValorAnual.addEventListener('input', () => {
            valorAnualEditadoManualmente = inputValorAnual.value.trim() !== '';
        });

        formWrap.querySelector('#form-cancelar').addEventListener('click', (e) => {
            e.preventDefault();
            fecharModal();
        });

        const form = formWrap.querySelector('#gp-form-plano');
        const btnSalvar = formWrap.querySelector('#form-salvar');

        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const nome_plano = formWrap.querySelector('#plano-nome').value.trim();
            const tipo_plano = formWrap.querySelector('#plano-tipo').value;
            const descricao_plano = formWrap.querySelector('#plano-descricao').value.trim();
            const valor = Number(inputValorMensal.value);
            const periodicidade = formWrap.querySelector('#plano-periodicidade').value;
            const rawDescontoAnual = inputDescontoAnual.value.trim();
            const desconto_anual = rawDescontoAnual === '' ? null : rawDescontoAnual;
            const rawValorAnual = inputValorAnual.value.trim();
            const valor_anual = rawValorAnual === '' ? null : Number(rawValorAnual);
            const limite_vagas = Number(formWrap.querySelector('#plano-vagas').value);
            const limite_recrutadores = Number(formWrap.querySelector('#plano-recrutadores').value);
            const limite_usuarios = Number(formWrap.querySelector('#plano-usuarios').value);
            const status_plano = formWrap.querySelector('#plano-status').value === 'true';
            const recursos = normalizarRecursos(formWrap.querySelector('#plano-recursos').value);

            if (!nome_plano || !descricao_plano) {
                alert('Preencha o nome e a descrição do plano.');
                return;
            }

            const payload = {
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
                status_plano,
                recursos
            };

            btnSalvar.disabled = true;
            btnSalvar.textContent = 'Salvando...';

            try {
                if (editando && idPlano !== null && idPlano !== undefined) {
                    await requisicaoPlanosAdmin(`/${idPlano}`, {
                        method: 'PUT',
                        body: JSON.stringify(payload)
                    });
                } else {
                    await requisicaoPlanosAdmin('', {
                        method: 'POST',
                        body: JSON.stringify(payload)
                    });
                }

                fecharModal();
                await buscarPlanos();
            } catch (err) {
                alert(`Erro ao salvar plano: ${err.message}`);
            } finally {
                if (btnSalvar.isConnected) {
                    btnSalvar.disabled = false;
                    btnSalvar.textContent = 'Salvar plano';
                }
            }
        });
    }

    function abrirModalExcluirPlano(plano) {
        const idPlano = plano.id ?? plano.id_plano;
        if (idPlano === null || idPlano === undefined) return;

        const nome = plano.nome ?? plano.nome_plano ?? 'Plano';
        const wrap = document.createElement('div');
        wrap.innerHTML = `
            <h2 style="margin:0 0 0.35rem;font-size:1.25rem;font-weight:700;color:#0f172a;">Excluir plano</h2>
            <p style="margin:0 0 1rem;font-size:0.88rem;line-height:1.5;color:#475569;">
                Tem certeza que deseja excluir o plano <strong>${escaparHtml(nome)}</strong>? Essa ação removerá o plano permanentemente.
            </p>
            <div class="gp-modal-rodape">
                <button type="button" class="gp-btn gp-btn-secundario" id="excluir-cancelar">Cancelar</button>
                <button type="button" class="gp-btn gp-btn-perigo-solido" id="excluir-confirmar">Excluir plano</button>
            </div>
        `;

        const fecharModal = montarModal(wrap);

        wrap.querySelector('#excluir-cancelar').addEventListener('click', (e) => {
            e.preventDefault();
            fecharModal();
        });

        const btnConfirmar = wrap.querySelector('#excluir-confirmar');
        btnConfirmar.addEventListener('click', async (e) => {
            e.preventDefault();
            btnConfirmar.disabled = true;
            btnConfirmar.textContent = 'Excluindo...';

            try {
                await requisicaoPlanosAdmin(`/${idPlano}`, {
                    method: 'DELETE'
                });

                if (String(planoSelecionadoId) === String(idPlano)) {
                    planoSelecionadoId = null;
                }

                fecharModal();
                await buscarPlanos();
            } catch (err) {
                alert(`Erro ao excluir plano: ${err.message}`);
            } finally {
                if (btnConfirmar.isConnected) {
                    btnConfirmar.disabled = false;
                    btnConfirmar.textContent = 'Excluir plano';
                }
            }
        });
    }

    async function alternarStatusPlano(plano) {
        const idPlano = plano.id ?? plano.id_plano;
        if (idPlano === null || idPlano === undefined) return;

        const ativoAtual = plano.status === 'Ativo' || plano.status_plano === true;
        const novoStatus = !ativoAtual;

        try {
            await requisicaoPlanosAdmin(`/${idPlano}/status`, {
                method: 'PATCH',
                body: JSON.stringify({ status_plano: novoStatus })
            });
            await buscarPlanos();
        } catch (err) {
            alert(`Erro ao alterar status do plano: ${err.message}`);
        }
    }

    function renderizarDetalhes() {
        const painel = pagina.querySelector('#gp-painel-detalhes');
        const gridConteudo = pagina.querySelector('#gp-conteudo-grid');
        const plano = planos.find((p) => String(p.id ?? p.id_plano) === String(planoSelecionadoId));

        if (!plano) {
            painel.classList.remove('visivel');
            gridConteudo?.classList.remove('com-detalhes');
            painel.innerHTML = '';
            return;
        }

        painel.classList.add('visivel');
        gridConteudo?.classList.add('com-detalhes');

        const recursos = normalizarRecursos(plano.recursos);
        const ativo = plano.status === 'Ativo' || plano.status_plano === true;
        const nome = plano.nome ?? plano.nome_plano ?? 'Plano';
        const tipo = plano.tipo_plano ?? plano.tipo ?? 'Gratuito';
        const desc = plano.descricao ?? plano.descricao_plano ?? '';
        const valorMensal = plano.precoMensal ?? plano.valor ?? 0;
        const valorAnual = plano.valor_anual ?? plano.precoAnual;
        const descontoAnual = plano.desconto_anual ?? plano.descontoAnual;

        painel.innerHTML = `
            <div class="gp-detalhes-topo">
                <h2>Detalhes do plano</h2>
                <button type="button" class="gp-btn-fechar-detalhe" id="gp-fechar-detalhe" title="Fechar detalhes">✕</button>
            </div>

            <div class="gp-perfil-destaque">
                <div>
                    <span class="gp-plano-nome">${escaparHtml(nome)}</span>
                    <span class="gp-pill tipo" style="margin-top:0.25rem;">${escaparHtml(tipo)}</span>
                </div>
                <span class="gp-pill ${ativo ? 'ativa' : 'inativo'}">${ativo ? 'Ativo' : 'Inativo'}</span>
            </div>

            <div class="gp-box-info">
                <h3>Informações gerais</h3>
                <div class="gp-linha-dado"><span>Descrição</span><span>${escaparHtml(desc || '—')}</span></div>
                <div class="gp-linha-dado"><span>Valor mensal</span><span>${escaparHtml(formatarMoedaBRL(valorMensal))} (${escaparHtml(plano.periodicidade || 'mensal')})</span></div>
                <div class="gp-linha-dado"><span>Desconto anual</span><span>${escaparHtml(descontoAnual || '—')}</span></div>
                <div class="gp-linha-dado"><span>Valor anual</span><span>${valorAnual !== null && valorAnual !== undefined && valorAnual !== '' ? escaparHtml(formatarMoedaBRL(valorAnual)) : '—'}</span></div>
                <div class="gp-linha-dado"><span>Criado em</span><span>${escaparHtml(formatarDataHora(plano.data_criacao ?? plano.dataCriacao))}</span></div>
                <div class="gp-linha-dado"><span>Atualizado em</span><span>${escaparHtml(formatarDataHora(plano.data_atualizacao ?? plano.dataAtualizacao))}</span></div>
            </div>

            <div class="gp-box-info">
                <h3>Limites e recursos</h3>
                <div class="gp-linha-dado"><span>Limite de vagas</span><span>${escaparHtml(normalizarLimiteExibicao(plano.vagas ?? plano.limite_vagas))}</span></div>
                <div class="gp-linha-dado"><span>Limite de recrutadores</span><span>${escaparHtml(normalizarLimiteExibicao(plano.recrutadores ?? plano.limite_recrutadores))}</span></div>
                <div class="gp-linha-dado"><span>Limite de usuários</span><span>${escaparHtml(normalizarLimiteExibicao(plano.candidatos ?? plano.limite_usuarios))}</span></div>
                <div style="margin-top:0.5rem;font-size:0.8rem;color:#64748b;">Recursos (${recursos.length}):</div>
                ${
                    recursos.length
                        ? `<ul class="gp-recursos-lista">${recursos.map((r) => `<li>${escaparHtml(r)}</li>`).join('')}</ul>`
                        : `<p style="font-size:0.8rem;color:#64748b;margin:0.25rem 0 0;">Nenhum recurso informado.</p>`
                }
            </div>

            <div class="gp-acoes-detalhe">
                <button type="button" class="gp-btn gp-btn-secundario" id="gp-btn-editar-detalhe">Editar plano</button>
                <button type="button" class="gp-btn gp-btn-primario" id="gp-btn-status-detalhe">${ativo ? 'Desativar' : 'Ativar'}</button>
                <button type="button" class="gp-btn gp-btn-perigo gp-btn-excluir-cheio" id="gp-btn-excluir-detalhe">Excluir plano</button>
            </div>
        `;

        painel.querySelector('#gp-fechar-detalhe')?.addEventListener('click', () => {
            planoSelecionadoId = null;
            renderizarTabela();
            renderizarDetalhes();
        });

        painel.querySelector('#gp-btn-editar-detalhe')?.addEventListener('click', () => {
            abrirFormularioPlano(plano);
        });

        painel.querySelector('#gp-btn-status-detalhe')?.addEventListener('click', () => {
            alternarStatusPlano(plano);
        });

        painel.querySelector('#gp-btn-excluir-detalhe')?.addEventListener('click', () => {
            abrirModalExcluirPlano(plano);
        });
    }

    function renderizarTabela() {
        const tabelaContainer = pagina.querySelector('#gp-tabela-container');

        if (carregando) {
            tabelaContainer.innerHTML = '<div style="text-align:center;padding:2rem;color:#64748b;">Carregando planos...</div>';
            return;
        }

        if (erroCarregamento) {
            tabelaContainer.innerHTML = `<div style="text-align:center;padding:2rem;color:#b91c1c;">Erro ao carregar planos: ${escaparHtml(erroCarregamento)}</div>`;
            return;
        }

        const lista = obterPlanosFiltrados();

        if (!lista.length) {
            tabelaContainer.innerHTML = '<div style="text-align:center;padding:2rem;color:#64748b;">Nenhum plano encontrado com os filtros atuais.</div>';
            return;
        }

        const tabela = document.createElement('table');
        tabela.className = 'gp-tabela';
        tabela.innerHTML = `
            <thead>
                <tr>
                    <th>Plano</th>
                    <th>Valor</th>
                    <th>Limites</th>
                    <th>Recursos</th>
                    <th>Status</th>
                    <th>Ações</th>
                </tr>
            </thead>
            <tbody></tbody>
        `;

        const tbody = tabela.querySelector('tbody');

        lista.forEach((plano) => {
            const idPlano = plano.id ?? plano.id_plano;
            const selecionada = String(idPlano) === String(planoSelecionadoId) ? 'gp-linha-selecionada' : '';
            const ativo = plano.status === 'Ativo' || plano.status_plano === true;
            const recursos = normalizarRecursos(plano.recursos);
            const nome = plano.nome ?? plano.nome_plano ?? 'Plano';
            const tipo = plano.tipo_plano ?? plano.tipo ?? 'Gratuito';
            const desc = plano.descricao ?? plano.descricao_plano ?? '';
            const recr = normalizarLimiteExibicao(plano.recrutadores ?? plano.limite_recrutadores);
            const vagas = normalizarLimiteExibicao(plano.vagas ?? plano.limite_vagas);
            const usuarios = normalizarLimiteExibicao(plano.candidatos ?? plano.limite_usuarios);
            const valorMensal = plano.precoMensal ?? plano.valor ?? 0;
            const valorAnual = plano.valor_anual ?? plano.precoAnual;
            const descontoAnual = plano.desconto_anual ?? plano.descontoAnual;

            const tr = document.createElement('tr');
            tr.className = `gp-linha-plano ${selecionada}`;
            tr.innerHTML = `
                <td>
                    <div>
                        <span class="gp-plano-nome">${escaparHtml(nome)}</span>
                        <span class="gp-pill tipo" style="margin-top:0.2rem;">${escaparHtml(tipo)}</span>
                    </div>
                    <span class="gp-plano-desc">${escaparHtml(desc)}</span>
                </td>
                <td>
                    <strong>${escaparHtml(formatarMoedaBRL(valorMensal))}</strong>
                    <div class="gp-plano-desc">${escaparHtml(plano.periodicidade || 'mensal')}</div>
                    ${
                        valorAnual !== null && valorAnual !== undefined && valorAnual !== ''
                            ? `<div class="gp-plano-desc">Anual: ${escaparHtml(formatarMoedaBRL(valorAnual))}${descontoAnual ? ` (${escaparHtml(descontoAnual)})` : ''}</div>`
                            : ''
                    }
                </td>
                <td>
                    <div class="gp-plano-desc">Recrutadores: <strong>${escaparHtml(recr)}</strong></div>
                    <div class="gp-plano-desc">Vagas: <strong>${escaparHtml(vagas)}</strong></div>
                    <div class="gp-plano-desc">Usuários: <strong>${escaparHtml(usuarios)}</strong></div>
                </td>
                <td>
                    <span>${recursos.length} recurso(s)</span>
                </td>
                <td>
                    <span class="gp-pill ${ativo ? 'ativa' : 'inativo'}">
                        ${ativo ? 'Ativo' : 'Inativo'}
                    </span>
                </td>
                <td onclick="event.stopPropagation()">
                    <div class="gp-acoes-td">
                        <button type="button" class="gp-btn-acao primario" data-acao="ver">Detalhes</button>
                        <button type="button" class="gp-btn-acao" data-acao="editar">Editar</button>
                        <button type="button" class="gp-btn-acao" data-acao="status">
                            ${ativo ? 'Desativar' : 'Ativar'}
                        </button>
                        <button type="button" class="gp-btn-acao excluir" data-acao="excluir">Excluir</button>
                    </div>
                </td>
            `;

            tr.addEventListener('click', () => {
                planoSelecionadoId = idPlano;
                renderizarTabela();
                renderizarDetalhes();
            });

            tr.querySelector('[data-acao="ver"]').addEventListener('click', () => {
                planoSelecionadoId = idPlano;
                renderizarTabela();
                renderizarDetalhes();
            });

            tr.querySelector('[data-acao="editar"]').addEventListener('click', () => abrirFormularioPlano(plano));
            tr.querySelector('[data-acao="status"]').addEventListener('click', () => alternarStatusPlano(plano));
            tr.querySelector('[data-acao="excluir"]').addEventListener('click', () => abrirModalExcluirPlano(plano));

            tbody.appendChild(tr);
        });

        tabelaContainer.innerHTML = '';
        tabelaContainer.appendChild(tabela);
    }

    async function buscarPlanos() {
        carregando = true;
        erroCarregamento = '';
        renderizarResumo();
        renderizarTabela();
        renderizarDetalhes();

        try {
            const dados = await requisicaoPlanosAdmin('');
            planos = Array.isArray(dados.planos) ? dados.planos : Array.isArray(dados) ? dados : [];
            resumoApi = dados.resumo || null;

            if (
                planoSelecionadoId != null &&
                !planos.some((p) => String(p.id ?? p.id_plano) === String(planoSelecionadoId))
            ) {
                planoSelecionadoId = null;
            }
        } catch (err) {
            planos = [];
            resumoApi = null;
            erroCarregamento = err.message;
        } finally {
            carregando = false;
            renderizarResumo();
            renderizarTabela();
            renderizarDetalhes();
        }
    }

    pagina.querySelector('#gp-btn-atualizar').addEventListener('click', () => buscarPlanos());
    pagina.querySelector('#gp-btn-novo-plano').addEventListener('click', () => abrirFormularioPlano(null));

    pagina.querySelector('#gp-filtro-busca').addEventListener('input', (e) => {
        termoBusca = e.target.value;
        renderizarTabela();
    });

    pagina.querySelector('#gp-filtro-status').addEventListener('change', (e) => {
        filtroStatus = e.target.value;
        renderizarTabela();
    });

    pagina.querySelector('#gp-btn-limpar-filtros').addEventListener('click', () => {
        termoBusca = '';
        filtroStatus = 'todos';
        pagina.querySelector('#gp-filtro-busca').value = '';
        pagina.querySelector('#gp-filtro-status').value = 'todos';
        renderizarTabela();
    });

    conteudoPrincipal.appendChild(pagina);
    containerPagina.appendChild(conteudoPrincipal);

    buscarPlanos();

    return containerPagina;
}