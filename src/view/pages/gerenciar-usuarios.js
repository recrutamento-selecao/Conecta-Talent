import { criarSidebar } from '../components/sidebar.js';

const MOTIVOS_BLOQUEIO = [
    'Violação dos termos de uso',
    'Atividade suspeita',
    'Dados inconsistentes',
    'Inadimplência',
    'Outro'
];

const MOTIVOS_EXCLUSAO = [
    'Solicitação do usuário',
    'Violação dos termos de uso',
    'Conta duplicada',
    'Encerramento de atividade',
    'Outro'
];

function obterTokenAuth() {
    return (
        localStorage.getItem('token') ||
        localStorage.getItem('access_token') ||
        sessionStorage.getItem('token') ||
        sessionStorage.getItem('access_token') ||
        ''
    );
}

async function requisicaoApi(url, opcoes = {}) {
    const token = obterTokenAuth();
    const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(opcoes.headers || {})
    };

    const resposta = await fetch(url, {
        ...opcoes,
        headers
    });

    const dados = await resposta.json().catch(() => ({}));
    if (!resposta.ok) {
        throw new Error(dados.erro || dados.error || dados.message || `Erro HTTP ${resposta.status}`);
    }
    return dados;
}

function obterIniciais(nome = '') {
    return (
        nome
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((parte) => parte[0].toUpperCase())
            .join('') || 'US'
    );
}

function formatarData(dataIso) {
    if (!dataIso) return '—';
    const texto = String(dataIso);
    const data = new Date(texto.includes('T') ? texto : `${texto}T00:00:00`);
    if (Number.isNaN(data.getTime())) return texto;
    return data.toLocaleDateString('pt-BR');
}

function formatarDataHora(dataIso) {
    if (!dataIso) return '—';
    const data = new Date(dataIso);
    if (Number.isNaN(data.getTime())) return String(dataIso);
    const dia = data.toLocaleDateString('pt-BR');
    const hora = data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    return `${dia} às ${hora}`;
}

function escaparHtml(texto = '') {
    return String(texto)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function classeBadgeTipo(tipo) {
    const mapa = {
        Empresa: 'empresarial',
        Recrutador: 'educacional',
        Candidato: 'profissional',
        Administrador: 'cinza',
        Adm: 'cinza'
    };
    return mapa[tipo] || 'cinza';
}

function classeBadgeStatus(status) {
    const mapa = {
        Ativo: 'ativa',
        Bloqueado: 'bloqueado',
        Inativo: 'inativo',
        'Em análise': 'analise'
    };
    return mapa[status] || 'cinza';
}

function normalizarUsuarioApi(raw = {}) {
    const tipoBruto = String(raw.tipo || raw.perfil_usuario || raw.perfil || 'Candidato').trim();
    const tipoFormatado =
        tipoBruto.charAt(0).toUpperCase() + tipoBruto.slice(1).toLowerCase();

    let statusFormatado = raw.status;
    if (!statusFormatado) {
        if (raw.bloqueado === true) statusFormatado = 'Bloqueado';
        else if (raw.ativo === false) statusFormatado = 'Inativo';
        else statusFormatado = 'Ativo';
    }

    return {
        id: raw.id ?? raw.id_usuario,
        nome: raw.nome || raw.nome_completo || raw.razao_social || raw.email || 'Usuário',
        email: raw.email || '',
        tipo: tipoFormatado,
        empresa: raw.empresa || raw.razao_social || raw.nome_fantasia || null,
        status: statusFormatado,
        dataCadastro: raw.dataCadastro || raw.data_cadastro || raw.data_registro || raw.created_at || '',
        ultimoAcesso: raw.ultimoAcesso || raw.ultimo_acesso || raw.last_sign_in_at || null,
        cnpj: raw.cnpj || null,
        telefone: raw.telefone || null,
        plano: raw.plano || null,
        historico: Array.isArray(raw.historico) ? raw.historico : []
    };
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

export function renderGerenciarUsuarios(nomeAdminParam = null) {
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
    pagina.className = 'pagina-gerenciar-usuarios';

    let listaUsuarios = [];
    let resumoApi = null;
    let carregando = true;
    let erroCarregamento = '';
    let usuarioSelecionadoId = null;
    let abaDetalheAtiva = 'informacoes';
    let paginaAtual = 1;
    const itensPorPagina = 10;

    let filtros = {
        busca: '',
        tipo: 'Todos',
        status: 'Todos',
        empresa: 'Todas',
        data: ''
    };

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
            .pagina-gerenciar-usuarios,
            #minhas-vagas-recrutador .pagina-gerenciar-usuarios {
                font-family: inherit;
                color: #0f172a;
                width: 100%;
                max-width: none !important;
                min-width: 0;
                margin: 0;
                box-sizing: border-box;
            }
            .gu-header {
                display: flex;
                flex-direction: column;
                align-items: flex-start;
                width: 100%;
                background: transparent !important;
                border: none !important;
                box-shadow: none !important;
                padding: 0 0 1.25rem 0 !important;
                margin: 0 !important;
            }
            .gu-header h1 {
                margin: 0 0 0.25rem;
                font-size: 1.75rem;
                font-weight: 700;
                line-height: 1.2;
                color: #0f172a;
                white-space: nowrap;
            }
            .gu-header p {
                margin: 0;
                color: #64748b;
                font-size: 0.92rem;
                line-height: 1.4;
            }
            .gu-resumo-grid {
                display: grid;
                grid-template-columns: repeat(4, minmax(0, 1fr));
                gap: 1rem;
                width: 100%;
                margin-bottom: 1.15rem;
            }
            .gu-resumo-card {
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
            .gu-resumo-topo {
                display: flex;
                align-items: center;
                gap: 0.5rem;
                color: #64748b;
                font-size: 0.82rem;
                font-weight: 500;
            }
            .gu-resumo-valor {
                font-size: 1.45rem;
                font-weight: 700;
                color: #0f172a;
            }
            .gu-resumo-delta {
                font-size: 0.75rem;
                color: #64748b;
                font-weight: 500;
            }
            .gu-filtros-card {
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
            .gu-input-busca {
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
            .gu-select,
            .gu-input-data {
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
            .gu-btn-limpar {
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
            .gu-btn-limpar:hover {
                background: #f1f5f9;
                color: #0f172a;
            }
            .gu-conteudo-grid {
                display: grid;
                grid-template-columns: minmax(0, 1fr);
                gap: 1.25rem;
                width: 100%;
                max-width: none !important;
                align-items: start;
            }
            .gu-conteudo-grid.com-detalhes {
                grid-template-columns: minmax(0, 1.75fr) minmax(310px, 1fr);
            }
            .gu-tabela-card {
                background: #ffffff;
                border: 1px solid #e2e8f0;
                border-radius: 12px;
                overflow: hidden;
                min-width: 0;
                width: 100%;
                max-width: none !important;
                box-sizing: border-box;
            }
            .gu-tabela-wrap {
                overflow-x: auto;
                width: 100%;
            }
            .gu-tabela {
                width: 100%;
                border-collapse: collapse;
                font-size: 0.85rem;
                text-align: left;
            }
            .gu-tabela th {
                background: #f8fafc;
                color: #64748b;
                font-size: 0.75rem;
                font-weight: 600;
                padding: 0.75rem 0.9rem;
                border-bottom: 1px solid #e2e8f0;
                white-space: nowrap;
            }
            .gu-tabela td {
                padding: 0.75rem 0.9rem;
                border-bottom: 1px solid #f1f5f9;
                color: #334155;
                vertical-align: middle;
            }
            .gu-linha-usuario {
                cursor: pointer;
                transition: background-color 0.15s ease;
            }
            .gu-linha-usuario:hover {
                background: #f8fafc;
            }
            .gu-linha-selecionada {
                background: #eff6ff !important;
            }
            .gu-usuario-cell {
                display: flex;
                align-items: center;
                gap: 0.65rem;
            }
            .gu-avatar {
                width: 32px;
                height: 32px;
                border-radius: 50%;
                background: #e0e7ff;
                color: #1d4ed8;
                font-weight: 700;
                font-size: 0.75rem;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                flex-shrink: 0;
            }
            .gu-usuario-nome {
                font-weight: 600;
                color: #0f172a;
                display: block;
            }
            .gu-usuario-email {
                font-size: 0.75rem;
                color: #64748b;
                display: block;
            }
            .gu-pill {
                display: inline-block;
                padding: 0.2rem 0.6rem;
                border-radius: 999px;
                font-size: 0.73rem;
                font-weight: 600;
                white-space: nowrap;
            }
            .gu-pill.empresarial { background: #dbeafe; color: #1d4ed8; }
            .gu-pill.educacional { background: #f3e8ff; color: #7e22ce; }
            .gu-pill.profissional { background: #fef3c7; color: #b45309; }
            .gu-pill.cinza { background: #f1f5f9; color: #475569; }
            .gu-pill.ativa { background: #dcfce7; color: #15803d; }
            .gu-pill.bloqueado { background: #fee2e2; color: #b91c1c; }
            .gu-pill.inativo { background: #f1f5f9; color: #475569; }
            .gu-pill.analise { background: #fef9c3; color: #a16207; }
            .gu-rodape-tabela {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 0.85rem 1rem;
                font-size: 0.8rem;
                color: #64748b;
                flex-wrap: wrap;
                gap: 0.5rem;
            }
            .gu-paginacao {
                display: flex;
                gap: 0.35rem;
                align-items: center;
            }
            .gu-btn-pag {
                border: 1px solid #cbd5e1;
                background: #ffffff;
                color: #334155;
                border-radius: 6px;
                padding: 0.3rem 0.6rem;
                font-size: 0.8rem;
                cursor: pointer;
            }
            .gu-btn-pag.ativa {
                background: #2563eb;
                color: #ffffff;
                border-color: #2563eb;
                font-weight: 600;
            }
            .gu-btn-pag:disabled {
                opacity: 0.45;
                cursor: not-allowed;
            }
            .gu-detalhes-card {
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
            .gu-detalhes-card.visivel {
                display: block;
            }
            .gu-detalhes-topo {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 1rem;
            }
            .gu-detalhes-topo h2 {
                margin: 0;
                font-size: 1rem;
                color: #0f172a;
            }
            .gu-btn-fechar-detalhe {
                background: transparent;
                border: none;
                font-size: 1.1rem;
                color: #64748b;
                cursor: pointer;
            }
            .gu-perfil-destaque {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding-bottom: 0.85rem;
                border-bottom: 1px solid #e2e8f0;
                margin-bottom: 0.85rem;
                gap: 0.5rem;
            }
            .gu-abas {
                display: flex;
                gap: 1.25rem;
                border-bottom: 1px solid #e2e8f0;
                margin-bottom: 1rem;
            }
            .gu-aba-btn {
                background: transparent;
                border: none;
                padding: 0.5rem 0;
                font-size: 0.85rem;
                font-weight: 600;
                color: #64748b;
                cursor: pointer;
                border-bottom: 2px solid transparent;
            }
            .gu-aba-btn.ativa {
                color: #2563eb;
                border-bottom-color: #2563eb;
            }
            .gu-box-info {
                border: 1px solid #e2e8f0;
                border-radius: 10px;
                padding: 0.9rem;
                margin-bottom: 0.9rem;
            }
            .gu-box-info h3 {
                margin: 0 0 0.65rem;
                font-size: 0.85rem;
                color: #0f172a;
            }
            .gu-linha-dado {
                display: flex;
                justify-content: space-between;
                gap: 0.75rem;
                font-size: 0.8rem;
                padding: 0.3rem 0;
            }
            .gu-linha-dado span:first-child { color: #64748b; }
            .gu-linha-dado span:last-child { color: #0f172a; font-weight: 500; text-align: right; }
            .gu-acoes-detalhe {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 0.65rem;
                margin-top: 1rem;
            }
            .gu-btn-bloquear {
                padding: 0.6rem 0.75rem;
                border-radius: 8px;
                border: 1px solid #fca5a5;
                background: #ffffff;
                color: #dc2626;
                font-weight: 600;
                font-size: 0.82rem;
                cursor: pointer;
            }
            .gu-btn-excluir {
                padding: 0.6rem 0.75rem;
                border-radius: 8px;
                border: 1px solid #f87171;
                background: #fff5f5;
                color: #b91c1c;
                font-weight: 600;
                font-size: 0.82rem;
                cursor: pointer;
            }
            .gu-alerta-vermelho {
                display: flex;
                align-items: flex-start;
                gap: 0.75rem;
                background: #fef2f2;
                border: 1px solid #fecaca;
                border-radius: 12px;
                padding: 0.95rem 1rem;
                margin-bottom: 1.15rem;
                text-align: left;
            }
            .gu-alerta-icone {
                width: 24px;
                height: 24px;
                border-radius: 50%;
                border: 1.75px solid #dc2626;
                color: #dc2626;
                font-weight: 700;
                font-size: 0.85rem;
                line-height: 1;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                flex-shrink: 0;
                margin-top: 0.1rem;
            }
            .gu-alerta-titulo {
                margin: 0 0 0.35rem;
                font-size: 0.84rem;
                font-weight: 700;
                color: #b91c1c;
            }
            .gu-alerta-texto {
                margin: 0;
                font-size: 0.8rem;
                line-height: 1.48;
                color: #991b1b;
                font-weight: 500;
            }
            .gu-alerta-lista {
                margin: 0;
                padding: 0;
                list-style: none;
                font-size: 0.8rem;
                line-height: 1.48;
                color: #991b1b;
                font-weight: 500;
            }
            .gu-modal-backdrop { position: fixed !important; inset: 0 !important; background: rgba(15, 23, 42, 0.5) !important; display: flex !important; align-items: center !important; justify-content: center !important; padding: 1rem !important; z-index: 999999 !important; }
            .gu-modal-box { position: relative !important; background: #fff !important; border-radius: 16px !important; max-width: 500px !important; width: 100% !important; padding: 1.75rem 1.85rem !important; box-shadow: 0 24px 48px rgba(15, 23, 42, 0.25) !important; z-index: 1000000 !important; }
            .gu-modal-close { position: absolute; top: 1.1rem; right: 1.15rem; background: transparent; border: none; color: #64748b; font-size: 1.2rem; line-height: 1; cursor: pointer; padding: 0.25rem; border-radius: 6px; }
            .gu-modal-close:hover { background: #f1f5f9; color: #0f172a; }
            .gu-sucesso-topo { display: flex; flex-direction: column; align-items: center; text-align: center; }
            .gu-sucesso-icone-wrap { width: 68px; height: 68px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-bottom: 1rem; }
            .gu-sucesso-icone-wrap.bloqueio { background: #dcfce7; }
            .gu-sucesso-icone-wrap.exclusao { background: #fee2e2; }
            .gu-sucesso-titulo { margin: 0 0 0.45rem; font-size: 1.35rem; font-weight: 700; color: #0f172a; }
            .gu-sucesso-subtitulo { margin: 0 0 1.25rem; font-size: 0.875rem; line-height: 1.45; color: #64748b; max-width: 390px; }
            .gu-sucesso-card { width: 100%; box-sizing: border-box; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1rem 1.15rem; margin-bottom: 1.4rem; text-align: left; }
            .gu-sucesso-card-topo { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; padding-bottom: 0.8rem; margin-bottom: 0.8rem; border-bottom: 1px solid #e2e8f0; }
            .gu-sucesso-entidade { display: flex; align-items: center; gap: 0.75rem; }
            .gu-sucesso-avatar { width: 38px; height: 38px; border-radius: 10px; background: #e0e7ff; color: #1d4ed8; font-weight: 700; font-size: 0.85rem; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
            .gu-sucesso-nome { font-size: 0.92rem; font-weight: 700; color: #0f172a; display: block; }
            .gu-sucesso-tipo { font-size: 0.78rem; color: #64748b; display: block; margin-top: 0.1rem; }
            .gu-sucesso-transicao { display: flex; align-items: center; gap: 0.4rem; flex-shrink: 0; font-size: 0.75rem; color: #64748b; }
            .gu-sucesso-detalhes { display: flex; flex-direction: column; gap: 0.55rem; font-size: 0.82rem; }
            .gu-sucesso-linha { display: grid; grid-template-columns: 120px 1fr; gap: 0.75rem; align-items: start; }
            .gu-sucesso-rotulo { color: #64748b; }
            .gu-sucesso-valor { color: #0f172a; font-weight: 600; line-height: 1.4; white-space: pre-line; }
            .gu-sucesso-acoes { display: flex; justify-content: center; }
            .gu-btn-fechar-modal { min-width: 128px; padding: 0.65rem 1.5rem; border-radius: 8px; border: none; background: #1d4ed8; color: #fff; font-size: 0.875rem; font-weight: 600; cursor: pointer; transition: background-color 0.15s ease; }
            .gu-btn-fechar-modal:hover { background: #1e40af; }
            @media (max-width: 1100px) {
                .gu-resumo-grid { grid-template-columns: repeat(2, 1fr); }
                .gu-conteudo-grid,
                .gu-conteudo-grid.com-detalhes { grid-template-columns: 1fr; }
                .gu-detalhes-card.visivel { position: static; max-height: none; overflow-y: visible; }
                .gu-btn-limpar { margin-left: 0; }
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
                .gu-resumo-grid { grid-template-columns: 1fr; }
                .gu-sucesso-linha { grid-template-columns: 1fr; gap: 0.15rem; }
            }
        </style>

        <header class="gu-header">
            <h1>Gerenciar usuários</h1>
            <p>Visualize, pesquise e gerencie todos os usuários da plataforma.</p>
        </header>

        <section class="gu-resumo-grid" id="gu-resumo-grid"></section>

        <section class="gu-filtros-card">
            <input type="text" id="gu-busca" class="gu-input-busca" placeholder="Buscar por nome, e-mail ou empresa..." />
            <select id="gu-filtro-tipo" class="gu-select">
                <option value="Todos">Tipo: Todos</option>
                <option value="Empresa">Empresa</option>
                <option value="Recrutador">Recrutador</option>
                <option value="Candidato">Candidato</option>
                <option value="Administrador">Administrador</option>
            </select>
            <select id="gu-filtro-status" class="gu-select">
                <option value="Todos">Status: Todos</option>
                <option value="Ativo">Ativo</option>
                <option value="Bloqueado">Bloqueado</option>
                <option value="Inativo">Inativo</option>
                <option value="Em análise">Em análise</option>
            </select>
            <select id="gu-filtro-empresa" class="gu-select">
                <option value="Todas">Empresa: Todas</option>
            </select>
            <input type="date" id="gu-filtro-data" class="gu-input-data" title="Filtrar por data de cadastro" />
            <button type="button" id="gu-limpar-filtros" class="gu-btn-limpar">↻ Limpar filtros</button>
        </section>

        <section class="gu-conteudo-grid">
            <div class="gu-tabela-card">
                <div class="gu-tabela-wrap">
                    <table class="gu-tabela">
                        <thead>
                            <tr>
                                <th style="width: 34px;"><input type="checkbox" id="gu-selecionar-todos" /></th>
                                <th>Usuário ↕</th>
                                <th>Tipo</th>
                                <th>Empresa</th>
                                <th>Status</th>
                                <th>Data de cadastro ↕</th>
                                <th>Último acesso ↕</th>
                                <th>Ações</th>
                            </tr>
                        </thead>
                        <tbody id="gu-corpo-tabela"></tbody>
                    </table>
                </div>
                <div class="gu-rodape-tabela" id="gu-rodape-tabela"></div>
            </div>

            <aside class="gu-detalhes-card" id="gu-painel-detalhes"></aside>
        </section>
    `;

    function montarModal(conteudoEl, aoFechar) {
        document.querySelectorAll('.gu-modal-backdrop').forEach((el) => el.remove());

        const backdrop = document.createElement('div');
        backdrop.className = 'gu-modal-backdrop';

        const box = document.createElement('div');
        box.className = 'gu-modal-box';

        const btnTopo = document.createElement('button');
        btnTopo.type = 'button';
        btnTopo.className = 'gu-modal-close';
        btnTopo.setAttribute('aria-label', 'Fechar modal');
        btnTopo.textContent = '✕';

        const fechar = () => {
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
        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) fechar();
        });

        document.body.append(backdrop);
        return fechar;
    }

    function abrirModalBloqueio(usuario) {
        let fechar = () => {};
        const aoCancelar = () => fechar();
        const wrap = document.createElement('div');
        wrap.innerHTML = `
            <h3 style="margin:0 0 0.35rem;color:#0f172a;font-size:1.35rem;font-weight:700;">Bloquear usuário</h3>
            <p style="margin:0 0 0.25rem;font-size:0.88rem;font-weight:600;color:#334155;">Tem certeza que deseja bloquear este usuário?</p>
            <p style="margin:0 0 1.1rem;font-size:0.84rem;line-height:1.45;color:#64748b;">O usuário não poderá mais acessar a plataforma, mas seus dados serão mantidos no sistema. Você poderá desbloqueá-lo a qualquer momento.</p>

            <div class="gu-alerta-vermelho">
                <span class="gu-alerta-icone" aria-hidden="true">!</span>
                <div>
                    <div class="gu-alerta-titulo">O que acontece ao bloquear esta conta?</div>
                    <ul class="gu-alerta-lista">
                        <li>• O usuário será desconectado imediatamente.</li>
                        <li>• Não poderá acessar a plataforma.</li>
                        <li>• Todos os recursos ficarão indisponíveis para ele.</li>
                        <li>• Os dados e histórico serão mantidos no sistema.</li>
                    </ul>
                </div>
            </div>

            <label for="fb-motivo" style="display:block;font-size:0.82rem;font-weight:700;margin-bottom:0.35rem;color:#0f172a;">Motivo do bloqueio <span style="color:#dc2626;">*</span></label>
            <select id="fb-motivo" style="width:100%;padding:0.6rem 0.7rem;margin-bottom:0.9rem;border:1px solid #cbd5e1;border-radius:8px;font-size:0.85rem;background:#fff;color:#334155;">
                <option value="" selected disabled>Selecione um motivo</option>
                ${MOTIVOS_BLOQUEIO.map((m) => `<option value="${escaparHtml(m)}">${escaparHtml(m)}</option>`).join('')}
            </select>

            <label for="fb-obs" style="display:block;font-size:0.82rem;font-weight:700;margin-bottom:0.35rem;color:#0f172a;">Observações <span style="font-weight:400;color:#64748b;">(opcional)</span></label>
            <textarea id="fb-obs" rows="3" placeholder="Digite uma observação..." style="width:100%;box-sizing:border-box;padding:0.6rem 0.7rem;margin-bottom:1.2rem;border:1px solid #cbd5e1;border-radius:8px;font-size:0.85rem;font-family:inherit;color:#0f172a;"></textarea>

            <div style="display:flex;justify-content:flex-end;gap:0.65rem;">
                <button type="button" id="fb-cancelar" style="padding:0.58rem 1.15rem;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#334155;font-weight:600;font-size:0.85rem;cursor:pointer;">Cancelar</button>
                <button type="button" id="fb-confirmar" style="padding:0.58rem 1.15rem;border-radius:8px;border:none;background:#dc2626;color:#fff;font-weight:600;font-size:0.85rem;cursor:pointer;">🔒 Bloquear usuário</button>
            </div>
        `;
        fechar = montarModal(wrap, aoCancelar);
        wrap.querySelector('#fb-cancelar').addEventListener('click', aoCancelar);
        wrap.querySelector('#fb-confirmar').addEventListener('click', async (e) => {
            e.preventDefault();
            e.stopPropagation();
            const motivo = wrap.querySelector('#fb-motivo').value;
            if (!motivo) {
                alert('Selecione um motivo do bloqueio para prosseguir.');
                return;
            }
            const statusAnterior = usuario.status;
            const observacoes = wrap.querySelector('#fb-obs').value.trim() || '—';
            const dataBloqueio = formatarDataHora(new Date().toISOString());

            try {
                await requisicaoApi(`/usuarios/${usuario.id}/bloquear`, {
                    method: 'PATCH',
                    body: JSON.stringify({ motivo, observacoes })
                });
                await carregarUsuariosDaApi();
            } catch (err) {
                alert(`Erro ao bloquear usuário na API: ${err.message}`);
                return;
            }

            abrirModalBloqueioSucesso(usuario, {
                statusAnterior,
                dataBloqueio,
                motivo,
                observacoes
            });
        });
    }

    function abrirModalBloqueioSucesso(usuario, dadosBloqueio = {}) {
        let fechar = () => {};
        const aoFechar = () => fechar();
        const wrap = document.createElement('div');
        wrap.className = 'gu-sucesso-topo';

        const statusAntes = dadosBloqueio.statusAnterior || 'Ativo';
        const dataBloqueio = dadosBloqueio.dataBloqueio || formatarDataHora(new Date().toISOString());
        const motivo = dadosBloqueio.motivo || '—';
        const observacoes = dadosBloqueio.observacoes || '—';

        wrap.innerHTML = `
            <div class="gu-sucesso-icone-wrap bloqueio" aria-hidden="true">
                <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#15803d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                    <circle cx="9" cy="7" r="4"></circle>
                    <circle cx="18" cy="15" r="4" fill="#dcfce7" stroke="#15803d"></circle>
                    <path d="m16.5 15 1 1 2-2"></path>
                </svg>
            </div>
            <h3 class="gu-sucesso-titulo">Usuário bloqueado com sucesso!</h3>
            <p class="gu-sucesso-subtitulo">O usuário não poderá mais acessar a plataforma. Você pode desbloqueá-lo a qualquer momento.</p>

            <div class="gu-sucesso-card">
                <div class="gu-sucesso-card-topo">
                    <div class="gu-sucesso-entidade">
                        <span class="gu-sucesso-avatar">${escaparHtml(obterIniciais(usuario.nome))}</span>
                        <div>
                            <span class="gu-sucesso-nome">${escaparHtml(usuario.nome)}</span>
                            <span class="gu-sucesso-tipo">${escaparHtml(usuario.tipo)}</span>
                        </div>
                    </div>
                    <div class="gu-sucesso-transicao">
                        <span class="gu-pill ${classeBadgeStatus(statusAntes)}">${escaparHtml(statusAntes)}</span>
                        <span>→</span>
                        <span class="gu-pill bloqueado">Bloqueado</span>
                    </div>
                </div>

                <div class="gu-sucesso-detalhes">
                    <div class="gu-sucesso-linha">
                        <span class="gu-sucesso-rotulo">Data do bloqueio</span>
                        <span class="gu-sucesso-valor">${escaparHtml(dataBloqueio)}</span>
                    </div>
                    <div class="gu-sucesso-linha">
                        <span class="gu-sucesso-rotulo">Motivo</span>
                        <span class="gu-sucesso-valor">${escaparHtml(motivo)}</span>
                    </div>
                    <div class="gu-sucesso-linha">
                        <span class="gu-sucesso-rotulo">Observações</span>
                        <span class="gu-sucesso-valor">${escaparHtml(observacoes)}</span>
                    </div>
                </div>
            </div>

            <div class="gu-sucesso-acoes">
                <button type="button" id="fbs-fechar" class="gu-btn-fechar-modal">Fechar</button>
            </div>
        `;

        fechar = montarModal(wrap, aoFechar);
        wrap.querySelector('#fbs-fechar').addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            aoFechar();
        });
    }

    function abrirModalExclusao(usuario) {
        let fechar = () => {};
        const aoCancelar = () => fechar();
        const wrap = document.createElement('div');
        wrap.innerHTML = `
            <h3 style="margin:0 0 0.35rem;color:#0f172a;font-size:1.35rem;font-weight:700;">Excluir usuário</h3>
            <p style="margin:0 0 0.25rem;font-size:0.88rem;font-weight:600;color:#334155;">Tem certeza que deseja excluir este usuário?</p>
            <p style="margin:0 0 1.1rem;font-size:0.84rem;line-height:1.45;color:#64748b;">Esta ação é permanente e não poderá ser desfeita. A conta será removida da plataforma conforme as regras de retenção de dados do sistema.</p>

            <div class="gu-alerta-vermelho">
                <span class="gu-alerta-icone" aria-hidden="true">!</span>
                <div>
                    <div class="gu-alerta-titulo">Atenção: esta ação é permanente</div>
                    <p class="gu-alerta-texto">A exclusão poderá remover ou desvincular os dados relacionados à conta, incluindo acesso à plataforma, informações do perfil e histórico associado ao usuário.</p>
                </div>
            </div>

            <label for="fe-motivo" style="display:block;font-size:0.82rem;font-weight:700;margin-bottom:0.35rem;color:#0f172a;">Motivo da exclusão <span style="color:#dc2626;">*</span></label>
            <select id="fe-motivo" style="width:100%;padding:0.6rem 0.7rem;margin-bottom:0.9rem;border:1px solid #cbd5e1;border-radius:8px;font-size:0.85rem;background:#fff;color:#334155;">
                <option value="" selected disabled>Selecione um motivo</option>
                ${MOTIVOS_EXCLUSAO.map((m) => `<option value="${escaparHtml(m)}">${escaparHtml(m)}</option>`).join('')}
            </select>

            <label for="fe-texto" style="display:block;font-size:0.82rem;font-weight:700;margin-bottom:0.35rem;color:#0f172a;">Confirmação <span style="color:#dc2626;">*</span></label>
            <input type="text" id="fe-texto" placeholder="Digite EXCLUIR para confirmar" style="width:100%;box-sizing:border-box;padding:0.6rem 0.7rem;margin-bottom:0.85rem;border:1px solid #cbd5e1;border-radius:8px;font-size:0.85rem;color:#0f172a;" />

            <label style="display:flex;align-items:flex-start;gap:0.5rem;font-size:0.82rem;color:#334155;margin-bottom:1.25rem;cursor:pointer;">
                <input type="checkbox" id="fe-check" style="margin-top:0.15rem;" />
                <span>Estou ciente de que a exclusão da conta é uma ação permanente e desejo prosseguir.</span>
            </label>

            <div style="display:flex;justify-content:flex-end;gap:0.65rem;">
                <button type="button" id="fe-cancelar" style="padding:0.58rem 1.15rem;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#334155;font-weight:600;font-size:0.85rem;cursor:pointer;">Cancelar</button>
                <button type="button" id="fe-confirmar" style="padding:0.58rem 1.15rem;border-radius:8px;border:none;background:#dc2626;color:#fff;font-weight:600;font-size:0.85rem;cursor:pointer;">🗑️ Excluir usuário</button>
            </div>
        `;
        fechar = montarModal(wrap, aoCancelar);
        wrap.querySelector('#fe-cancelar').addEventListener('click', aoCancelar);
        wrap.querySelector('#fe-confirmar').addEventListener('click', async (e) => {
            e.preventDefault();
            e.stopPropagation();
            const motivo = wrap.querySelector('#fe-motivo').value;
            const digitado = wrap.querySelector('#fe-texto').value.trim();
            const marcado = wrap.querySelector('#fe-check').checked;
            if (!motivo || digitado !== 'EXCLUIR' || !marcado) {
                alert('Selecione um motivo, digite EXCLUIR e marque a caixa de confirmação para prosseguir.');
                return;
            }
            const dataExclusao = formatarDataHora(new Date().toISOString());
            const removido = { ...usuario };

            try {
                await requisicaoApi(`/usuarios/${usuario.id}`, {
                    method: 'DELETE',
                    body: JSON.stringify({ motivo })
                });
                if (usuarioSelecionadoId === usuario.id) {
                    usuarioSelecionadoId = null;
                }
                await carregarUsuariosDaApi();
            } catch (err) {
                alert(`Erro ao excluir usuário na API: ${err.message}`);
                return;
            }

            abrirModalExclusaoSucesso(removido, {
                dataExclusao,
                motivo,
                observacoes: `Exclusão solicitada (${motivo.toLowerCase()}).`
            });
        });
    }

    function abrirModalExclusaoSucesso(usuario, dadosExclusao = {}) {
        let fechar = () => {};
        const aoFechar = () => fechar();
        const wrap = document.createElement('div');
        wrap.className = 'gu-sucesso-topo';

        const dataExclusao = dadosExclusao.dataExclusao || formatarDataHora(new Date().toISOString());
        const motivo = dadosExclusao.motivo || '—';
        const observacoes = dadosExclusao.observacoes || '—';

        wrap.innerHTML = `
            <div class="gu-sucesso-icone-wrap exclusao" aria-hidden="true">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#dc2626" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
            </div>
            <h3 class="gu-sucesso-titulo">Usuário excluído com sucesso!</h3>
            <p class="gu-sucesso-subtitulo">A conta do usuário foi removida permanentemente da plataforma. Essa ação não pode ser desfeita.</p>

            <div class="gu-sucesso-card">
                <div class="gu-sucesso-card-topo">
                    <div class="gu-sucesso-entidade">
                        <span class="gu-sucesso-avatar">${escaparHtml(obterIniciais(usuario.nome))}</span>
                        <div>
                            <span class="gu-sucesso-nome">${escaparHtml(usuario.nome)}</span>
                            <span class="gu-sucesso-tipo">${escaparHtml(usuario.tipo)}</span>
                        </div>
                    </div>
                </div>

                <div class="gu-sucesso-detalhes">
                    <div class="gu-sucesso-linha">
                        <span class="gu-sucesso-rotulo">Data da exclusão</span>
                        <span class="gu-sucesso-valor">${escaparHtml(dataExclusao)}</span>
                    </div>
                    <div class="gu-sucesso-linha">
                        <span class="gu-sucesso-rotulo">Motivo</span>
                        <span class="gu-sucesso-valor">${escaparHtml(motivo)}</span>
                    </div>
                    <div class="gu-sucesso-linha">
                        <span class="gu-sucesso-rotulo">Observações</span>
                        <span class="gu-sucesso-valor">${escaparHtml(observacoes)}</span>
                    </div>
                </div>
            </div>

            <div class="gu-sucesso-acoes">
                <button type="button" id="fes-fechar" class="gu-btn-fechar-modal">Fechar</button>
            </div>
        `;

        fechar = montarModal(wrap, aoFechar);
        wrap.querySelector('#fes-fechar').addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            aoFechar();
        });
    }

    function atualizarOpcoesFiltroEmpresa() {
        const selectEmpresa = pagina.querySelector('#gu-filtro-empresa');
        const valorAtual = filtros.empresa;
        const empresasUnicas = [...new Set(listaUsuarios.map((u) => u.empresa).filter(Boolean))].sort((a, b) =>
            a.localeCompare(b, 'pt-BR')
        );

        selectEmpresa.innerHTML = `
            <option value="Todas">Empresa: Todas</option>
            ${empresasUnicas.map((emp) => `<option value="${escaparHtml(emp)}">${escaparHtml(emp)}</option>`).join('')}
        `;

        if (empresasUnicas.includes(valorAtual)) {
            selectEmpresa.value = valorAtual;
        } else {
            filtros.empresa = 'Todas';
            selectEmpresa.value = 'Todas';
        }
    }

    function obterFiltrados() {
        return listaUsuarios.filter((u) => {
            const termo = filtros.busca.trim().toLowerCase();
            const matchBusca =
                !termo ||
                u.nome.toLowerCase().includes(termo) ||
                u.email.toLowerCase().includes(termo) ||
                (u.empresa && u.empresa.toLowerCase().includes(termo));
            const matchTipo = filtros.tipo === 'Todos' || u.tipo === filtros.tipo;
            const matchStatus = filtros.status === 'Todos' || u.status === filtros.status;
            const matchEmpresa = filtros.empresa === 'Todas' || u.empresa === filtros.empresa;
            const matchData =
                !filtros.data || String(u.dataCadastro || '').startsWith(filtros.data);
            return matchBusca && matchTipo && matchStatus && matchEmpresa && matchData;
        });
    }

    function renderizarResumo() {
        const grid = pagina.querySelector('#gu-resumo-grid');
        const totalUsuarios = resumoApi?.totalUsuarios ?? listaUsuarios.length;
        const totalEmpresas =
            resumoApi?.totalEmpresas ?? listaUsuarios.filter((u) => u.tipo === 'Empresa').length;
        const totalRecrutadores =
            resumoApi?.totalRecrutadores ?? listaUsuarios.filter((u) => u.tipo === 'Recrutador').length;
        const totalCandidatos =
            resumoApi?.totalCandidatos ?? listaUsuarios.filter((u) => u.tipo === 'Candidato').length;

        const cards = [
            { titulo: 'Total de usuários', valor: String(totalUsuarios), delta: resumoApi?.deltaUsuarios || 'Dados da API' },
            { titulo: 'Empresas', valor: String(totalEmpresas), delta: resumoApi?.deltaEmpresas || 'Dados da API' },
            { titulo: 'Recrutadores', valor: String(totalRecrutadores), delta: resumoApi?.deltaRecrutadores || 'Dados da API' },
            { titulo: 'Candidatos', valor: String(totalCandidatos), delta: resumoApi?.deltaCandidatos || 'Dados da API' }
        ];

        grid.innerHTML = cards
            .map(
                (c) => `
                <article class="gu-resumo-card">
                    <div class="gu-resumo-topo"><span>${escaparHtml(c.titulo)}</span></div>
                    <strong class="gu-resumo-valor">${escaparHtml(c.valor)}</strong>
                    <span class="gu-resumo-delta">${escaparHtml(c.delta)}</span>
                </article>
            `
            )
            .join('');
    }

    function renderizarTabela() {
        const tbody = pagina.querySelector('#gu-corpo-tabela');
        const rodape = pagina.querySelector('#gu-rodape-tabela');

        if (carregando) {
            tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:2rem;color:#64748b;">Carregando usuários da API...</td></tr>`;
            rodape.innerHTML = '';
            return;
        }

        if (erroCarregamento) {
            tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:2rem;color:#b91c1c;">${escaparHtml(erroCarregamento)}</td></tr>`;
            rodape.innerHTML = '';
            return;
        }

        const filtrados = obterFiltrados();
        const totalPaginas = Math.max(1, Math.ceil(filtrados.length / itensPorPagina));
        if (paginaAtual > totalPaginas) paginaAtual = totalPaginas;

        const inicio = (paginaAtual - 1) * itensPorPagina;
        const itensPagina = filtrados.slice(inicio, inicio + itensPorPagina);

        if (itensPagina.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:2rem;color:#64748b;">Nenhum usuário encontrado.</td></tr>`;
        } else {
            tbody.innerHTML = itensPagina
                .map((u) => {
                    const selecionada = u.id === usuarioSelecionadoId ? 'gu-linha-selecionada' : '';
                    return `
                        <tr class="gu-linha-usuario ${selecionada}" data-id="${escaparHtml(u.id)}">
                            <td onclick="event.stopPropagation()"><input type="checkbox" class="gu-check-linha" data-id="${escaparHtml(u.id)}" /></td>
                            <td>
                                <div class="gu-usuario-cell">
                                    <span class="gu-avatar">${escaparHtml(obterIniciais(u.nome))}</span>
                                    <div>
                                        <span class="gu-usuario-nome">${escaparHtml(u.nome)}</span>
                                        <span class="gu-usuario-email">${escaparHtml(u.email)}</span>
                                    </div>
                                </div>
                            </td>
                            <td><span class="gu-pill ${classeBadgeTipo(u.tipo)}">${escaparHtml(u.tipo)}</span></td>
                            <td>${escaparHtml(u.empresa || '—')}</td>
                            <td><span class="gu-pill ${classeBadgeStatus(u.status)}">${escaparHtml(u.status)}</span></td>
                            <td>${formatarData(u.dataCadastro)}</td>
                            <td>${formatarDataHora(u.ultimoAcesso)}</td>
                            <td onclick="event.stopPropagation()">
                                <button type="button" class="gu-btn-acao-linha" data-acao="bloquear" data-id="${escaparHtml(u.id)}" title="Bloquear" style="background:none;border:none;cursor:pointer;">🚫</button>
                                <button type="button" class="gu-btn-acao-linha" data-acao="excluir" data-id="${escaparHtml(u.id)}" title="Excluir" style="background:none;border:none;cursor:pointer;">🗑️</button>
                            </td>
                        </tr>
                    `;
                })
                .join('');
        }

        const exibindoInicio = filtrados.length === 0 ? 0 : inicio + 1;
        const exibindoFim = inicio + itensPagina.length;
        rodape.innerHTML = `
            <span>Mostrando ${exibindoInicio} a ${exibindoFim} de ${filtrados.length} usuários filtrados (${listaUsuarios.length} carregados)</span>
            <div class="gu-paginacao">
                <button type="button" class="gu-btn-pag" id="gu-pag-prev" ${paginaAtual <= 1 ? 'disabled' : ''}>&lt;</button>
                <button type="button" class="gu-btn-pag ativa">${paginaAtual}</button>
                <button type="button" class="gu-btn-pag" id="gu-pag-next" ${paginaAtual >= totalPaginas ? 'disabled' : ''}>&gt;</button>
            </div>
        `;

        tbody.querySelectorAll('.gu-linha-usuario').forEach((tr) => {
            tr.addEventListener('click', () => {
                usuarioSelecionadoId = tr.dataset.id;
                renderizarTabela();
                renderizarDetalhes();
            });
        });

        tbody.querySelectorAll('.gu-btn-acao-linha').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const alvo = listaUsuarios.find((item) => String(item.id) === String(btn.dataset.id));
                if (!alvo) return;
                usuarioSelecionadoId = alvo.id;
                renderizarTabela();
                renderizarDetalhes();
                if (btn.dataset.acao === 'bloquear') abrirModalBloqueio(alvo);
                if (btn.dataset.acao === 'excluir') abrirModalExclusao(alvo);
            });
        });

        rodape.querySelector('#gu-pag-prev')?.addEventListener('click', () => {
            if (paginaAtual > 1) {
                paginaAtual -= 1;
                renderizarTabela();
            }
        });
        rodape.querySelector('#gu-pag-next')?.addEventListener('click', () => {
            if (paginaAtual < totalPaginas) {
                paginaAtual += 1;
                renderizarTabela();
            }
        });
    }

    function renderizarDetalhes() {
        const painel = pagina.querySelector('#gu-painel-detalhes');
        const gridConteudo = pagina.querySelector('.gu-conteudo-grid');
        const usuario = listaUsuarios.find((u) => String(u.id) === String(usuarioSelecionadoId));

        if (!usuario) {
            painel.classList.remove('visivel');
            gridConteudo?.classList.remove('com-detalhes');
            painel.innerHTML = '';
            return;
        }

        painel.classList.add('visivel');
        gridConteudo?.classList.add('com-detalhes');

        const historicoLista = Array.isArray(usuario.historico) ? usuario.historico : [];

        painel.innerHTML = `
            <div class="gu-detalhes-topo">
                <h2>Detalhes do usuário</h2>
                <button type="button" class="gu-btn-fechar-detalhe" id="gu-fechar-detalhe" title="Fechar detalhes">✕</button>
            </div>

            <div class="gu-perfil-destaque">
                <div class="gu-usuario-cell">
                    <span class="gu-avatar">${escaparHtml(obterIniciais(usuario.nome))}</span>
                    <div>
                        <span class="gu-usuario-nome">${escaparHtml(usuario.nome)}</span>
                        <span class="gu-pill ${classeBadgeTipo(usuario.tipo)}">${escaparHtml(usuario.tipo)}</span>
                    </div>
                </div>
                <span class="gu-pill ${classeBadgeStatus(usuario.status)}">${escaparHtml(usuario.status)}</span>
            </div>

            <div class="gu-abas">
                <button type="button" class="gu-aba-btn ${abaDetalheAtiva === 'informacoes' ? 'ativa' : ''}" data-aba="informacoes">Informações</button>
                <button type="button" class="gu-aba-btn ${abaDetalheAtiva === 'historico' ? 'ativa' : ''}" data-aba="historico">Histórico</button>
            </div>

            ${
                abaDetalheAtiva === 'informacoes'
                    ? `
                        <div class="gu-box-info">
                            <h3>Dados cadastrais</h3>
                            <div class="gu-linha-dado"><span>Nome</span><span>${escaparHtml(usuario.nome)}</span></div>
                            <div class="gu-linha-dado"><span>E-mail</span><span>${escaparHtml(usuario.email || '—')}</span></div>
                            <div class="gu-linha-dado"><span>Empresa vinculada</span><span>${escaparHtml(usuario.empresa || '—')}</span></div>
                            <div class="gu-linha-dado"><span>Status</span><span><span class="gu-pill ${classeBadgeStatus(usuario.status)}">${escaparHtml(usuario.status)}</span></span></div>
                            <div class="gu-linha-dado"><span>Data de cadastro</span><span>${formatarData(usuario.dataCadastro)}</span></div>
                            <div class="gu-linha-dado"><span>Último acesso</span><span>${formatarDataHora(usuario.ultimoAcesso)}</span></div>
                        </div>

                        <div class="gu-box-info">
                            <h3>Plano e assinatura</h3>
                            <div class="gu-linha-dado"><span>Plano atual</span><span>${escaparHtml(usuario.plano?.nome || '—')}</span></div>
                            <div class="gu-linha-dado"><span>Status da assinatura</span><span>${escaparHtml(usuario.plano?.status || '—')}</span></div>
                            <div class="gu-linha-dado"><span>Próxima cobrança</span><span>${escaparHtml(usuario.plano?.proximaCobranca || '—')}</span></div>
                        </div>
                    `
                    : `
                        <div class="gu-box-info">
                            <h3>Histórico de atividades</h3>
                            ${
                                historicoLista.length
                                    ? historicoLista
                                          .map(
                                              (item) => `
                                              <div class="gu-linha-dado">
                                                  <span>${escaparHtml(item.data || '—')}</span>
                                                  <span>${escaparHtml(item.acao || '—')}</span>
                                              </div>
                                          `
                                          )
                                          .join('')
                                    : `<p style="font-size:0.8rem;color:#64748b;margin:0;">Nenhum registro de histórico retornado pela API.</p>`
                            }
                        </div>
                    `
            }

            <div class="gu-acoes-detalhe">
                <button type="button" class="gu-btn-bloquear" id="gu-btn-bloquear-detalhe">🚫 Bloquear usuário</button>
                <button type="button" class="gu-btn-excluir" id="gu-btn-excluir-detalhe">🗑️ Excluir conta</button>
            </div>
        `;

        painel.querySelector('#gu-fechar-detalhe')?.addEventListener('click', () => {
            usuarioSelecionadoId = null;
            renderizarTabela();
            renderizarDetalhes();
        });

        painel.querySelectorAll('.gu-aba-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                abaDetalheAtiva = btn.dataset.aba;
                renderizarDetalhes();
            });
        });

        painel.querySelector('#gu-btn-bloquear-detalhe')?.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            abrirModalBloqueio(usuario);
        });

        painel.querySelector('#gu-btn-excluir-detalhe')?.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            abrirModalExclusao(usuario);
        });
    }

    function renderizarTudo() {
        atualizarOpcoesFiltroEmpresa();
        renderizarResumo();
        renderizarTabela();
        renderizarDetalhes();
    }

    async function carregarUsuariosDaApi() {
        carregando = true;
        erroCarregamento = '';
        renderizarTudo();

        try {
            const dados = await requisicaoApi('/usuarios');
            const listaBruta = Array.isArray(dados)
                ? dados
                : Array.isArray(dados.usuarios)
                ? dados.usuarios
                : Array.isArray(dados.data)
                ? dados.data
                : [];

            listaUsuarios = listaBruta.map(normalizarUsuarioApi);
            resumoApi = dados.resumo || null;

            if (
                usuarioSelecionadoId != null &&
                !listaUsuarios.some((u) => String(u.id) === String(usuarioSelecionadoId))
            ) {
                usuarioSelecionadoId = null;
            }
        } catch (err) {
            listaUsuarios = [];
            resumoApi = null;
            erroCarregamento = `Não foi possível carregar os usuários da API (${err.message}).`;
        } finally {
            carregando = false;
            renderizarTudo();
        }
    }

    pagina.querySelector('#gu-busca').addEventListener('input', (e) => {
        filtros.busca = e.target.value;
        paginaAtual = 1;
        renderizarTabela();
    });

    pagina.querySelector('#gu-filtro-tipo').addEventListener('change', (e) => {
        filtros.tipo = e.target.value;
        paginaAtual = 1;
        renderizarTabela();
    });

    pagina.querySelector('#gu-filtro-status').addEventListener('change', (e) => {
        filtros.status = e.target.value;
        paginaAtual = 1;
        renderizarTabela();
    });

    pagina.querySelector('#gu-filtro-empresa').addEventListener('change', (e) => {
        filtros.empresa = e.target.value;
        paginaAtual = 1;
        renderizarTabela();
    });

    pagina.querySelector('#gu-filtro-data').addEventListener('change', (e) => {
        filtros.data = e.target.value;
        paginaAtual = 1;
        renderizarTabela();
    });

    pagina.querySelector('#gu-limpar-filtros').addEventListener('click', () => {
        filtros = { busca: '', tipo: 'Todos', status: 'Todos', empresa: 'Todas', data: '' };
        pagina.querySelector('#gu-busca').value = '';
        pagina.querySelector('#gu-filtro-tipo').value = 'Todos';
        pagina.querySelector('#gu-filtro-status').value = 'Todos';
        pagina.querySelector('#gu-filtro-empresa').value = 'Todas';
        pagina.querySelector('#gu-filtro-data').value = '';
        paginaAtual = 1;
        renderizarTabela();
    });

    conteudoPrincipal.appendChild(pagina);
    containerPagina.appendChild(conteudoPrincipal);

    carregarUsuariosDaApi();

    return containerPagina;
}