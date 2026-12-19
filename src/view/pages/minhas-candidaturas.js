import {api} from '../utils/api.js';
import {confirmarAcao,mostrarMensagem} from '../utils/modais.js';
import {escapar,dataBR,local,opcoes,nomeUsuario} from '../utils/painelDados.js';
import { criarSidebar } from '../components/sidebar.js';
import { criarTabela } from '../components/table.js';
import { obterCandidaturasEnviadas } from './modal-candidatura.js';

const STORAGE_KEY_CANDIDATURAS = 'conecta_talent_minhas_candidaturas_v1';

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

    // Mescla candidaturas enviadas em memória pelo modal-candidatura.js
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
    const antigo = document.getElementById('modal-detalhes-candidatura-backdrop');
    if (antigo) antigo.remove();

    const backdrop = document.createElement('div');
    backdrop.id = 'modal-detalhes-candidatura-backdrop';
    backdrop.style.cssText = `
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.55);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 9999;
        padding: 16px;
    `;

    backdrop.innerHTML = `
        <div style="
            background: #ffffff;
            border-radius: 16px;
            width: 100%;
            max-width: 560px; max-height: 90vh; overflow: auto;
            padding: 24px;
            box-shadow: 0 20px 25px -5px rgba(15, 23, 42, 0.15);
            display: flex;
            flex-direction: column;
            gap: 16px;
        " onclick="event.stopPropagation()">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
                <div>
                    <h2 style="margin:0;font-size:19px;color:#0f172a;">${escapar(item.vagaTitulo)}</h2>
                    <p style="margin:4px 0 0;font-size:13.5px;color:#64748b;">
                        ${escapar(item.empresa)} • ${escapar(item.localizacao)} (${escapar(item.modelo)})
                    </p>
                </div>
                <button type="button" id="btn-fechar-detalhe-cand" style="
                    background:#f1f5f9;border:none;border-radius:50%;width:32px;height:32px;
                    cursor:pointer;font-size:14px;color:#475569;
                ">✕</button>
            </div>

            <div style="
                background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;
                padding:14px 16px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;
                font-size:13.5px;color:#334155;
            ">
                <div><strong>Status atual:</strong><br>
                    <span style="display:inline-block;margin-top:4px;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:600;${obterEstiloBadgeStatus(item.status)}">
                        ${escapar(item.status)}
                    </span>
                </div>
                <div><strong>Data de envio:</strong><br><span style="color:#0f172a;">${escapar(item.dataEnvio)}</span></div>
                <div><strong>Área:</strong><br><span style="color:#0f172a;">${escapar(item.area)}</span></div>
                <div><strong>Currículo enviado:</strong><br><span style="color:#0f172a;">${escapar(item.curriculoTitulo)}</span></div>
            </div>

            <div><strong>Etapas do processo</strong><ol>${item.etapas.map(e=>`<li>${escapar(e.nome_etapa)}${e.id_etapa===item.etapaAtual?" — etapa atual":""}</li>`).join("")||"<li>Nenhuma etapa definida</li>"}</ol></div>
            ${
                item.mensagem
                    ? `<div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:12px 14px;font-size:13.5px;color:#334155;">
                        <strong>Entrevistas agendadas:</strong>
                        <p style="margin:6px 0 0;color:#475569;line-height:1.45;">${escapar(item.mensagem)}</p>
                       </div>`
                    : ''
            }

            <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:4px;">
                <button type="button" id="btn-cancelar-candidatura-modal" ${['Em processo','Aprovada'].includes(item.status)?'':'hidden'} style="
                    background:#fff1f2;color:#be123c;border:1px solid #fecdd3;
                    padding:9px 14px;border-radius:8px;font-weight:600;font-size:13.5px;cursor:pointer;
                ">Cancelar candidatura</button>
                <button type="button" id="btn-ok-detalhe-cand" style="
                    background:#1d4ed8;color:#ffffff;border:none;
                    padding:9px 18px;border-radius:8px;font-weight:600;font-size:13.5px;cursor:pointer;
                ">Fechar</button>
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
    const nomeCandidato = nomeUsuario();

    const containerPagina = document.createElement('div');
    containerPagina.className = 'pagina-layout-dashboard';

    const sidebar = criarSidebar('candidato', nomeCandidato);
    containerPagina.appendChild(sidebar);

    const conteudoPrincipal = document.createElement('main');
    conteudoPrincipal.className = 'conteudo-principal';

    let todasCandidaturas = registros.map(c=>({id:c.id_candidatura,vagaTitulo:c.vaga?.titulo_vaga||'Vaga',empresa:c.vaga?.unidade?.nome_fantasia||'',area:c.vaga?.area||'',localizacao:local(c.vaga?.unidade?.endereco),modelo:c.vaga?.modalidade||'',curriculoTitulo:c.curriculo?.nome_curriculo||'',dataEnvio:dataBR(c.data_candidatura),status:c.status_candidatura,etapas:(c.vaga?.etapa_processo||[]).sort((a,b)=>a.ordem_etapa-b.ordem_etapa),etapaAtual:c.id_etapa,mensagem:(c.entrevista||[]).filter(e=>e.status==='Agendada').map(e=>`Entrevista: ${new Date(e.inicio).toLocaleString('pt-BR')} — ${e.local}`).join(' | ')}));

    const filtros = {
        busca: '',
        status: '',
        modelo: '',
        area: ''
    };

    // Cabeçalho no mesmo padrão do Banco de Talentos
    const headerDiv = document.createElement('div');
    headerDiv.style.cssText = 'display:flex;flex-wrap:wrap;align-items:baseline;gap:16px;margin-bottom:20px;';
    headerDiv.innerHTML = `
        <h1 class="titulo-pagina" style="margin:0;">Minhas candidaturas</h1>
        <p class="subtitulo-pagina" style="margin:0;color:#64748b;">Acompanhe o status das vagas para as quais você se candidatou.</p>
    `;
    conteudoPrincipal.appendChild(headerDiv);

    // Barra de filtros (Card branco com borda arredondada igual ao Banco de Talentos)
    const barraFiltros = document.createElement('section');
    barraFiltros.style.cssText = `
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 14px;
        padding: 14px 16px;
        margin-bottom: 20px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
    `;

    const areasDisponiveis = [...new Set(todasCandidaturas.map(c => c.area).filter(Boolean))];

    barraFiltros.innerHTML = `
        <div style="position:relative;flex:1;min-width:220px;">
            <span style="position:absolute;left:12px;top:50%;transform:translateY(-50%);color:#94a3b8;display:flex;">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
            </span>
            <input
                type="text"
                id="filtro-busca-candidatura"
                placeholder="Buscar por vaga, empresa ou cidade..."
                style="width:100%;padding:9px 12px 9px 34px;border:1px solid #cbd5e1;border-radius:10px;font-size:13.5px;color:#0f172a;outline:none;box-sizing:border-box;"
            />
        </div>

        <select id="filtro-status-candidatura" style="padding:9px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:13.5px;color:#0f172a;background:#ffffff;min-width:165px;cursor:pointer;">
            <option value="">Status: Todos</option>
            <option value="Enviada">Enviada</option>
            <option value="Em análise">Em análise</option>
            <option value="Entrevista agendada">Entrevista agendada</option>
            <option value="Finalizada">Finalizada</option>
        </select>

        <select id="filtro-modelo-candidatura" style="padding:9px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:13.5px;color:#0f172a;background:#ffffff;min-width:155px;cursor:pointer;">
            <option value="">Modalidade: Todas</option>
            <option value="Híbrido">Híbrido</option>
            <option value="Remoto">Remoto</option>
            <option value="Presencial">Presencial</option>
        </select>

        <select id="filtro-area-candidatura" style="padding:9px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:13.5px;color:#0f172a;background:#ffffff;min-width:155px;cursor:pointer;">
            <option value="">Área: Todas</option>
            ${areasDisponiveis.map(a => `<option value="${a}">${a}</option>`).join('')}
        </select>

        <button type="button" id="btn-limpar-filtros-cand" style="
            background:transparent;border:none;color:#334155;font-size:13.5px;font-weight:500;
            cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:8px 10px;border-radius:8px;
        ">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path>
                <path d="M3 3v5h5"></path>
            </svg>
            Limpar
        </button>
    `;
    conteudoPrincipal.appendChild(barraFiltros);

    // Container da tabela
    const containerTabela = document.createElement('div');
    containerTabela.id = 'container-tabela-minhas-candidaturas';
    conteudoPrincipal.appendChild(containerTabela);

    const colunas = [
        {
            chave: 'vagaTitulo',
            titulo: 'Vaga / Empresa',
            ordenavel: true,
            render: (_, item) => {
                const box = document.createElement('div');
                box.style.cssText = 'display:flex;align-items:center;gap:12px;';

                const avatar = document.createElement('div');
                avatar.style.cssText = `
                    width:38px;height:38px;border-radius:10px;background:#eff6ff;border:1px solid #bfdbfe;
                    color:#1d4ed8;font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center;flex-shrink:0;
                `;
                avatar.textContent = obterIniciaisEmpresa(item.empresa);

                const textos = document.createElement('div');
                textos.innerHTML = `
                    <div style="font-weight:600;color:#0f172a;font-size:14px;line-height:1.3;">${escapar(item.vagaTitulo)}</div>
                    <div style="font-size:12.5px;color:#64748b;margin-top:2px;">${escapar(item.empresa)}</div>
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
                    <div style="color:#0f172a;font-size:13.5px;">${escapar(item.localizacao)}</div>
                    <div style="color:#64748b;font-size:12px;margin-top:2px;">${escapar(item.modelo)}</div>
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
                pill.style.cssText = `
                    display:inline-block;padding:4px 10px;border-radius:8px;
                    background:#f8fafc;border:1px solid #cbd5e1;color:#334155;font-size:12px;font-weight:500;
                `;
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
                badge.style.cssText = `
                    display:inline-block;padding:4px 12px;border-radius:999px;font-size:12px;font-weight:600;
                    ${obterEstiloBadgeStatus(valor)}
                `;
                badge.textContent = valor;
                return badge;
            }
        }
        ,{chave:'id',titulo:'Ações',render:(_,item)=>{const b=document.createElement('button');b.type='button';b.className='btn-secundario';b.textContent='Ver detalhes';b.onclick=()=>abrirModalDetalhesCandidatura(item,removerCandidatura);return b;}}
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

    // Eventos dos filtros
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