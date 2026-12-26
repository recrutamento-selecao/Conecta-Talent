import {api} from '../utils/api.js';
import {confirmarAcao,mostrarMensagem} from '../utils/modais.js';
import {escapar,dataBR,local,opcoes,nomeUsuario} from '../utils/painelDados.js';
import { criarSidebar } from '../components/sidebar.js';
import { criarTabela } from '../components/table.js';
import { obterCandidaturasEnviadas } from './modal-candidatura.js';

const STORAGE_KEY_CANDIDATURAS = 'conecta_talent_minhas_candidaturas_v1';

const ESTILOS_MINHAS_CANDIDATURAS = `
    .mc-conteudo {
        display: flex;
        flex-direction: column;
        gap: 18px;
    }

    .mc-header {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 14px;
    }

    .mc-header .titulo-pagina {
        margin: 0;
        font-size: 26px;
        font-weight: 700;
        color: #0f172a;
        letter-spacing: -0.02em;
    }

    .mc-header .subtitulo-pagina {
        margin: 0;
        font-size: 14px;
        color: #64748b;
    }

    .mc-filtros {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 14px;
        padding: 14px 16px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
    }

    .mc-busca-wrap {
        position: relative;
        flex: 1;
        min-width: 220px;
    }

    .mc-busca-icone {
        position: absolute;
        left: 12px;
        top: 50%;
        transform: translateY(-50%);
        color: #94a3b8;
        display: flex;
        pointer-events: none;
    }

    .mc-input-busca,
    .mc-select {
        border: 1px solid #cbd5e1;
        border-radius: 10px;
        font-size: 13.5px;
        color: #0f172a;
        background: #ffffff;
        transition: border-color 0.18s ease, box-shadow 0.18s ease;
    }

    .mc-input-busca {
        width: 100%;
        padding: 9px 12px 9px 36px;
        box-sizing: border-box;
        outline: none;
    }

    .mc-select {
        padding: 9px 12px;
        min-width: 160px;
        cursor: pointer;
    }

    .mc-input-busca:focus,
    .mc-select:focus {
        border-color: #1d4ed8;
        box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.12);
        outline: none;
    }

    .mc-btn-limpar {
        background: transparent;
        border: none;
        color: #334155;
        font-size: 13.5px;
        font-weight: 500;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 8px 12px;
        border-radius: 9px;
        transition: background-color 0.15s ease, color 0.15s ease;
    }

    .mc-btn-limpar:hover {
        background: #f1f5f9;
        color: #0f172a;
    }

    .mc-tabela-wrap table {
        width: 100%;
        border-collapse: separate;
        border-spacing: 0;
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 14px;
        overflow: hidden;
        box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
    }

    .mc-tabela-wrap thead th {
        background: #f8fafc;
        color: #475569;
        font-size: 12.5px;
        font-weight: 600;
        padding: 12px 16px;
        border-bottom: 1px solid #e2e8f0;
        white-space: nowrap;
    }

    .mc-tabela-wrap tbody tr {
        transition: background-color 0.15s ease;
    }

    .mc-tabela-wrap tbody tr:hover {
        background: #f8fafc;
    }

    .mc-tabela-wrap tbody td {
        padding: 14px 16px;
        border-bottom: 1px solid #f1f5f9;
        vertical-align: middle;
    }

    .mc-tabela-wrap tbody tr:last-child td {
        border-bottom: none;
    }

    .mc-vaga-box {
        display: flex;
        align-items: center;
        gap: 12px;
    }

    .mc-avatar {
        width: 38px;
        height: 38px;
        border-radius: 10px;
        background: #eff6ff;
        border: 1px solid #bfdbfe;
        color: #1d4ed8;
        font-weight: 700;
        font-size: 13px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
    }

    .mc-vaga-titulo {
        font-weight: 600;
        color: #0f172a;
        font-size: 14px;
        line-height: 1.3;
    }

    .mc-vaga-empresa {
        font-size: 12.5px;
        color: #64748b;
        margin-top: 2px;
    }

    .mc-local-primario {
        color: #0f172a;
        font-size: 13.5px;
    }

    .mc-local-secundario {
        color: #64748b;
        font-size: 12px;
        margin-top: 2px;
    }

    .mc-pill-curriculo {
        display: inline-block;
        padding: 4px 10px;
        border-radius: 8px;
        background: #f8fafc;
        border: 1px solid #cbd5e1;
        color: #334155;
        font-size: 12px;
        font-weight: 500;
    }

    .mc-badge-status {
        display: inline-block;
        padding: 4px 12px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 600;
        white-space: nowrap;
    }

    .mc-btn-detalhes {
        white-space: nowrap;
        padding: 8px 14px;
        border-radius: 9px;
        font-size: 13px;
        font-weight: 600;
        color: #0f172a;
        background: #ffffff;
        border: 1px solid #cbd5e1;
        cursor: pointer;
        transition: background-color 0.15s ease, border-color 0.15s ease;
    }

    .mc-btn-detalhes:hover {
        background: #f1f5f9;
        border-color: #94a3b8;
    }

    .mc-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.55);
        backdrop-filter: blur(3px);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 9999;
        padding: 16px;
        animation: mcFadeIn 0.16s ease-out;
    }

    .mc-modal-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 18px;
        width: 100%;
        max-width: 560px;
        max-height: 90vh;
        overflow: auto;
        padding: 24px 26px;
        box-shadow: 0 24px 48px -12px rgba(15, 23, 42, 0.24);
        display: flex;
        flex-direction: column;
        gap: 16px;
    }

    .mc-modal-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        padding-bottom: 14px;
        border-bottom: 1px solid #f1f5f9;
    }

    .mc-modal-titulo {
        margin: 0;
        font-size: 19px;
        color: #0f172a;
    }

    .mc-modal-subtitulo {
        margin: 4px 0 0;
        font-size: 13.5px;
        color: #64748b;
    }

    .mc-btn-fechar-x {
        background: #f1f5f9;
        border: none;
        border-radius: 50%;
        width: 32px;
        height: 32px;
        cursor: pointer;
        font-size: 14px;
        color: #475569;
        flex-shrink: 0;
        transition: background-color 0.15s ease, color 0.15s ease;
    }

    .mc-btn-fechar-x:hover {
        background: #e2e8f0;
        color: #0f172a;
    }

    .mc-modal-grid {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        padding: 14px 16px;
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
        font-size: 13.5px;
        color: #334155;
    }

    .mc-etapas-titulo {
        font-size: 13.5px;
        color: #0f172a;
    }

    .mc-etapas-lista {
        list-style: none;
        counter-reset: etapa;
        margin: 10px 0 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 8px;
    }

    .mc-etapa-item {
        counter-increment: etapa;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 9px 12px;
        border-radius: 10px;
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        font-size: 13.5px;
        color: #334155;
    }

    .mc-etapa-item::before {
        content: counter(etapa);
        width: 22px;
        height: 22px;
        border-radius: 999px;
        background: #e2e8f0;
        color: #334155;
        font-size: 12px;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
    }

    .mc-etapa-item--atual {
        background: #eff6ff;
        border-color: #bfdbfe;
        color: #1e3a8a;
        font-weight: 600;
    }

    .mc-etapa-item--atual::before {
        background: #1d4ed8;
        color: #ffffff;
    }

    .mc-entrevistas-box {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        padding: 12px 14px;
        font-size: 13.5px;
        color: #334155;
    }

    .mc-entrevistas-texto {
        margin: 6px 0 0;
        color: #475569;
        line-height: 1.45;
    }

    .mc-modal-acoes {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 4px;
    }

    .mc-btn-cancelar-cand {
        background: #fff1f2;
        color: #be123c;
        border: 1px solid #fecdd3;
        padding: 9px 14px;
        border-radius: 9px;
        font-weight: 600;
        font-size: 13.5px;
        cursor: pointer;
        transition: background-color 0.15s ease;
    }

    .mc-btn-cancelar-cand:hover {
        background: #ffe4e6;
    }

    .mc-btn-fechar-primario {
        background: #1d4ed8;
        color: #ffffff;
        border: none;
        padding: 9px 18px;
        border-radius: 9px;
        font-weight: 600;
        font-size: 13.5px;
        cursor: pointer;
        transition: background-color 0.15s ease;
    }

    .mc-btn-fechar-primario:hover {
        background: #1e40af;
    }

    @keyframes mcFadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
    }

    @media (max-width: 768px) {
        .mc-modal-grid {
            grid-template-columns: 1fr;
        }
        .mc-select {
            width: 100%;
        }
    }
`;

function garantirEstilosMinhasCandidaturas() {
    if (document.getElementById('estilo-minhas-candidaturas')) return;
    const style = document.createElement('style');
    style.id = 'estilo-minhas-candidaturas';
    style.textContent = ESTILOS_MINHAS_CANDIDATURAS;
    document.head.appendChild(style);
}

// Dados iniciais de exemplo caso o candidato ainda não tenha enviado nenhuma candidatura na sessão
const CANDIDATURAS_EXEMPLO = [
    {
        id: 'cand-demo-1',
        vagaTitulo: 'Analista de Dados Júnior',
        empresa: 'Conecta Talent',
        area: 'Dados',
        localizacao: 'Sorocaba - SP',
        modelo: 'Híbrido',
        curriculoTitulo: 'Currículo Administrativo e Operações',
        dataEnvio: '28/11/2026',
        status: 'Em análise',
        mensagem: 'Tenho experiência com SQL, Excel avançado e dashboards em Power BI.'
    },
    {
        id: 'cand-demo-2',
        vagaTitulo: 'Desenvolvedor Front-End Júnior',
        empresa: 'TechNova Soluções',
        area: 'TI',
        localizacao: 'São Paulo - SP',
        modelo: 'Remoto',
        curriculoTitulo: 'Currículo Tecnologia e Sistemas',
        dataEnvio: '25/11/2026',
        status: 'Entrevista agendada',
        mensagem: 'Disponibilidade imediata para início.'
    },
    {
        id: 'cand-demo-3',
        vagaTitulo: 'Assistente Administrativo',
        empresa: 'Grupo Votorantim',
        area: 'Administrativo',
        localizacao: 'Votorantim - SP',
        modelo: 'Presencial',
        curriculoTitulo: 'Currículo Administrativo e Operações',
        dataEnvio: '18/11/2026',
        status: 'Enviada',
        mensagem: ''
    },
    {
        id: 'cand-demo-4',
        vagaTitulo: 'UX/UI Designer Júnior',
        empresa: 'Estúdio Criativo',
        area: 'Design',
        localizacao: 'Campinas - SP',
        modelo: 'Híbrido',
        curriculoTitulo: 'Currículo Design e Produto',
        dataEnvio: '10/11/2026',
        status: 'Finalizada',
        mensagem: ''
    }
];

function carregarCandidaturas() {
    let salvas = [];
    try {
        const bruto = localStorage.getItem(STORAGE_KEY_CANDIDATURAS);
        if (bruto) {
            salvas = JSON.parse(bruto) || [];
        }
    } catch (_) {
        salvas = [];
    }

    const emMemoria = typeof obterCandidaturasEnviadas === 'function' ? obterCandidaturasEnviadas() : [];
    const idsExistentes = new Set(salvas.map(c => c.id));

    emMemoria.forEach(item => {
        if (!idsExistentes.has(item.id)) {
            salvas.unshift({
                id: item.id,
                vagaTitulo: item.vaga?.titulo || 'Vaga disponível',
                empresa: item.vaga?.empresa || 'Conecta Talent',
                area: item.vaga?.area || 'Geral',
                localizacao: item.vaga?.localidade || 'Sorocaba - SP',
                modelo: item.vaga?.modelo || 'Híbrido',
                curriculoTitulo: item.curriculo?.titulo || 'Currículo Padrão',
                dataEnvio: item.enviadaEm || new Date().toLocaleDateString('pt-BR'),
                status: 'Enviada',
                mensagem: item.mensagem || ''
            });
            idsExistentes.add(item.id);
        }
    });

    if (salvas.length === 0) {
        salvas = [...CANDIDATURAS_EXEMPLO];
    }

    try {
        localStorage.setItem(STORAGE_KEY_CANDIDATURAS, JSON.stringify(salvas));
    } catch (_) {
        // Ignora falhas de storage
    }

    return salvas;
}

function salvarCandidaturas(lista) {
    try {
        localStorage.setItem(STORAGE_KEY_CANDIDATURAS, JSON.stringify(lista));
    } catch (_) {
        // Ignora falhas de storage
    }
}

function obterIniciaisEmpresa(nome = '') {
    const partes = nome.trim().split(/\s+/).filter(Boolean);
    if (partes.length === 0) return 'CT';
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return (partes[0][0] + partes[1][0]).toUpperCase();
}

function obterEstiloBadgeStatus(status) {
    switch (status) {
        case 'Entrevista agendada':
            return 'background:#dcfce7;color:#15803d;border:1px solid #bbf7d0;';
        case 'Em análise':
            return 'background:#fef3c7;color:#b45309;border:1px solid #fde68a;';
        case 'Finalizada':
            return 'background:#f1f5f9;color:#475569;border:1px solid #e2e8f0;';
        case 'Enviada':
        default:
            return 'background:#eff6ff;color:#1d4ed8;border:1px solid #dbeafe;';
    }
}

function abrirModalDetalhesCandidatura(item, onDesistir) {
    garantirEstilosMinhasCandidaturas();

    const antigo = document.getElementById('modal-detalhes-candidatura-backdrop');
    if (antigo) antigo.remove();

    const etapasHtml = (item.etapas || []).map(e => {
        const atual = e.id_etapa === item.etapaAtual;
        return `<li class="mc-etapa-item ${atual ? 'mc-etapa-item--atual' : ''}">${escapar(e.nome_etapa)}${atual ? ' — etapa atual' : ''}</li>`;
    }).join('') || '<li class="mc-etapa-item">Nenhuma etapa definida</li>';

    const backdrop = document.createElement('div');
    backdrop.id = 'modal-detalhes-candidatura-backdrop';
    backdrop.className = 'mc-modal-backdrop';

    backdrop.innerHTML = `
        <div class="mc-modal-card" onclick="event.stopPropagation()">
            <div class="mc-modal-header">
                <div>
                    <h2 class="mc-modal-titulo">${escapar(item.vagaTitulo)}</h2>
                    <p class="mc-modal-subtitulo">
                        ${escapar(item.empresa)} • ${escapar(item.localizacao)} (${escapar(item.modelo)})
                    </p>
                </div>
                <button type="button" id="btn-fechar-detalhe-cand" class="mc-btn-fechar-x">✕</button>
            </div>

            <div class="mc-modal-grid">
                <div><strong>Status atual:</strong><br>
                    <span class="mc-badge-status" style="margin-top:4px;${obterEstiloBadgeStatus(item.status)}">
                        ${escapar(item.status)}
                    </span>
                </div>
                <div><strong>Data de envio:</strong><br><span style="color:#0f172a;">${escapar(item.dataEnvio)}</span></div>
                <div><strong>Área:</strong><br><span style="color:#0f172a;">${escapar(item.area)}</span></div>
                <div><strong>Currículo enviado:</strong><br><span style="color:#0f172a;">${escapar(item.curriculoTitulo)}</span></div>
            </div>

            <div>
                <strong class="mc-etapas-titulo">Etapas do processo</strong>
                <ol class="mc-etapas-lista">${etapasHtml}</ol>
            </div>

            ${
                item.mensagem
                    ? `<div class="mc-entrevistas-box">
                        <strong>Entrevistas agendadas:</strong>
                        <p class="mc-entrevistas-texto">${escapar(item.mensagem)}</p>
                       </div>`
                    : ''
            }

            <div class="mc-modal-acoes">
                <button type="button" id="btn-cancelar-candidatura-modal" class="mc-btn-cancelar-cand" ${['Em processo','Aprovada'].includes(item.status)?'':'hidden'}>Cancelar candidatura</button>
                <button type="button" id="btn-ok-detalhe-cand" class="mc-btn-fechar-primario">Fechar</button>
            </div>
        </div>
    `;

    const fechar = () => backdrop.remove();
    backdrop.addEventListener('click', fechar);
    backdrop.querySelector('#btn-fechar-detalhe-cand')?.addEventListener('click', fechar);
    backdrop.querySelector('#btn-ok-detalhe-cand')?.addEventListener('click', fechar);
    backdrop.querySelector('#btn-cancelar-candidatura-modal')?.addEventListener('click', () => {
        fechar();
        if (typeof onDesistir === 'function') onDesistir(item);
    });

    document.body.appendChild(backdrop);
}

export function renderMinhasCandidaturas(registros=[]) {
    garantirEstilosMinhasCandidaturas();

    const nomeCandidato = nomeUsuario();

    const containerPagina = document.createElement('div');
    containerPagina.className = 'pagina-layout-dashboard';

    const sidebar = criarSidebar('candidato', nomeCandidato);
    containerPagina.appendChild(sidebar);

    const conteudoPrincipal = document.createElement('main');
    conteudoPrincipal.className = 'conteudo-principal mc-conteudo';

    let todasCandidaturas = registros.map(c=>({id:c.id_candidatura,vagaTitulo:c.vaga?.titulo_vaga||'Vaga',empresa:c.vaga?.unidade?.nome_fantasia||'',area:c.vaga?.area||'',localizacao:local(c.vaga?.unidade?.endereco),modelo:c.vaga?.modalidade||'',curriculoTitulo:c.curriculo?.nome_curriculo||'',dataEnvio:dataBR(c.data_candidatura),status:c.status_candidatura,etapas:(c.vaga?.etapa_processo||[]).sort((a,b)=>a.ordem_etapa-b.ordem_etapa),etapaAtual:c.id_etapa,mensagem:(c.entrevista||[]).filter(e=>e.status==='Agendada').map(e=>`Entrevista: ${new Date(e.inicio).toLocaleString('pt-BR')} — ${e.local}`).join(' | ')}));

    const filtros = {
        busca: '',
        status: '',
        modelo: '',
        area: ''
    };

    const headerDiv = document.createElement('div');
    headerDiv.className = 'mc-header';
    headerDiv.innerHTML = `
        <h1 class="titulo-pagina">Minhas candidaturas</h1>
        <p class="subtitulo-pagina">Acompanhe o status das vagas para as quais você se candidatou.</p>
    `;
    conteudoPrincipal.appendChild(headerDiv);

    const barraFiltros = document.createElement('section');
    barraFiltros.className = 'mc-filtros';

    const areasDisponiveis = [...new Set(todasCandidaturas.map(c => c.area).filter(Boolean))];

    barraFiltros.innerHTML = `
        <div class="mc-busca-wrap">
            <span class="mc-busca-icone">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
            </span>
            <input
                type="text"
                id="filtro-busca-candidatura"
                class="mc-input-busca"
                placeholder="Buscar por vaga, empresa ou cidade..."
            />
        </div>

        <select id="filtro-status-candidatura" class="mc-select">
            <option value="">Status: Todos</option>
            <option value="Enviada">Enviada</option>
            <option value="Em análise">Em análise</option>
            <option value="Entrevista agendada">Entrevista agendada</option>
            <option value="Finalizada">Finalizada</option>
        </select>

        <select id="filtro-modelo-candidatura" class="mc-select">
            <option value="">Modalidade: Todas</option>
            <option value="Híbrido">Híbrido</option>
            <option value="Remoto">Remoto</option>
            <option value="Presencial">Presencial</option>
        </select>

        <select id="filtro-area-candidatura" class="mc-select">
            <option value="">Área: Todas</option>
            ${areasDisponiveis.map(a => `<option value="${a}">${a}</option>`).join('')}
        </select>

        <button type="button" id="btn-limpar-filtros-cand" class="mc-btn-limpar">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path>
                <path d="M3 3v5h5"></path>
            </svg>
            Limpar
        </button>
    `;
    conteudoPrincipal.appendChild(barraFiltros);

    const containerTabela = document.createElement('div');
    containerTabela.id = 'container-tabela-minhas-candidaturas';
    containerTabela.className = 'mc-tabela-wrap';
    conteudoPrincipal.appendChild(containerTabela);

    const colunas = [
        {
            chave: 'vagaTitulo',
            titulo: 'Vaga / Empresa',
            ordenavel: true,
            render: (_, item) => {
                const box = document.createElement('div');
                box.className = 'mc-vaga-box';

                const avatar = document.createElement('div');
                avatar.className = 'mc-avatar';
                avatar.textContent = obterIniciaisEmpresa(item.empresa);

                const textos = document.createElement('div');
                textos.innerHTML = `
                    <div class="mc-vaga-titulo">${escapar(item.vagaTitulo)}</div>
                    <div class="mc-vaga-empresa">${escapar(item.empresa)}</div>
                `;

                box.appendChild(avatar);
                box.appendChild(textos);
                return box;
            }
        },
        {
            chave: 'area',
            titulo: 'Área',
            ordenavel: true
        },
        {
            chave: 'localizacao',
            titulo: 'Localização',
            ordenavel: true,
            render: (_, item) => {
                const div = document.createElement('div');
                div.innerHTML = `
                    <div class="mc-local-primario">${escapar(item.localizacao)}</div>
                    <div class="mc-local-secundario">${escapar(item.modelo)}</div>
                `;
                return div;
            }
        },
        {
            chave: 'curriculoTitulo',
            titulo: 'Currículo enviado',
            ordenavel: true,
            render: (valor) => {
                const pill = document.createElement('span');
                pill.className = 'mc-pill-curriculo';
                pill.textContent = valor;
                return pill;
            }
        },
        {
            chave: 'dataEnvio',
            titulo: 'Data de envio',
            ordenavel: true
        },
        {
            chave: 'status',
            titulo: 'Status',
            ordenavel: true,
            render: (valor) => {
                const badge = document.createElement('span');
                badge.className = 'mc-badge-status';
                badge.style.cssText = obterEstiloBadgeStatus(valor);
                badge.textContent = valor;
                return badge;
            }
        },
        {
            chave: 'id',
            titulo: 'Ações',
            render: (_, item) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'mc-btn-detalhes';
                b.textContent = 'Ver detalhes';
                b.onclick = () => abrirModalDetalhesCandidatura(item, removerCandidatura);
                return b;
            }
        }
    ];

    function filtrarDados() {
        return todasCandidaturas.filter(item => {
            const termo = filtros.busca.toLowerCase().trim();
            const bateBusca = !termo ||
                item.vagaTitulo.toLowerCase().includes(termo) ||
                item.empresa.toLowerCase().includes(termo) ||
                item.localizacao.toLowerCase().includes(termo) ||
                item.area.toLowerCase().includes(termo);

            const bateStatus = !filtros.status || item.status === filtros.status;
            const bateModelo = !filtros.modelo || item.modelo === filtros.modelo;
            const bateArea = !filtros.area || item.area === filtros.area;

            return bateBusca && bateStatus && bateModelo && bateArea;
        });
    }

    async function removerCandidatura(item) {
        if(!['Em processo','Aprovada'].includes(item.status))return mostrarMensagem('Esta candidatura já foi encerrada.');
        if(!await confirmarAcao('Deseja desistir desta candidatura?'))return;
        try{await api('/api/candidatos/candidaturas/'+item.id+'/desistir',{method:'POST'});item.status='Desistência';item.mensagem='';tabelaInstancia.atualizar(filtrarDados());opcoes(selStatus,todasCandidaturas.map(c=>c.status));}catch(e){mostrarMensagem(e.message);}
    }

    const tabelaInstancia = criarTabela(colunas, filtrarDados(), {
        container: containerTabela,
        selecionavel: false,
        acoes: false,
        aoEditar: (item) => {
            abrirModalDetalhesCandidatura(item, removerCandidatura);
        },
        aoExcluir: (item) => {
            removerCandidatura(item);
        }
    });

    const inputBusca = barraFiltros.querySelector('#filtro-busca-candidatura');
    const selStatus = barraFiltros.querySelector('#filtro-status-candidatura');
    const selModelo = barraFiltros.querySelector('#filtro-modelo-candidatura');
    const selArea = barraFiltros.querySelector('#filtro-area-candidatura');
    const btnLimpar = barraFiltros.querySelector('#btn-limpar-filtros-cand');

    opcoes(selStatus,todasCandidaturas.map(c=>c.status));opcoes(selModelo,todasCandidaturas.map(c=>c.modelo));opcoes(selArea,todasCandidaturas.map(c=>c.area));
    inputBusca?.addEventListener('input', (e) => {
        filtros.busca = e.target.value;
        tabelaInstancia.atualizar(filtrarDados());
    });

    selStatus?.addEventListener('change', (e) => {
        filtros.status = e.target.value;
        tabelaInstancia.atualizar(filtrarDados());
    });

    selModelo?.addEventListener('change', (e) => {
        filtros.modelo = e.target.value;
        tabelaInstancia.atualizar(filtrarDados());
    });

    selArea?.addEventListener('change', (e) => {
        filtros.area = e.target.value;
        tabelaInstancia.atualizar(filtrarDados());
    });

    btnLimpar?.addEventListener('click', () => {
        filtros.busca = '';
        filtros.status = '';
        filtros.modelo = '';
        filtros.area = '';
        if (inputBusca) inputBusca.value = '';
        if (selStatus) selStatus.value = '';
        if (selModelo) selModelo.value = '';
        if (selArea) selArea.value = '';
        tabelaInstancia.atualizar(filtrarDados());
    });

    containerPagina.appendChild(conteudoPrincipal);
    return containerPagina;
}