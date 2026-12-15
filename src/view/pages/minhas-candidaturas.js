import { criarSidebar } from '../components/sidebar.js';
import { criarTabela } from '../components/table.js';

function obterTokenAutenticacao() {
    const chavesPossiveis = [
        'token',
        'access_token',
        'conecta_talent_token',
        'sb-access-token'
    ];

    for (const chave of chavesPossiveis) {
        const valor = localStorage.getItem(chave) || sessionStorage.getItem(chave);
        if (valor) {
            try {
                const parsed = JSON.parse(valor);
                if (typeof parsed === 'string') return parsed;
                if (parsed?.access_token) return parsed.access_token;
                if (parsed?.token) return parsed.token;
            } catch (_) {
                return valor;
            }
        }
    }

    for (let i = 0; i < localStorage.length; i += 1) {
        const k = localStorage.key(i);
        if (k && k.startsWith('sb-') && k.endsWith('-auth-token')) {
            try {
                const sessao = JSON.parse(localStorage.getItem(k) || 'null');
                if (sessao?.access_token) return sessao.access_token;
            } catch (_) {
                // Ignora falhas de parse
            }
        }
    }

    return null;
}

function formatarDataPtBr(dataIso) {
    if (!dataIso) return '-';
    const data = new Date(dataIso);
    if (Number.isNaN(data.getTime())) return String(dataIso);
    return data.toLocaleDateString('pt-BR');
}

function extrairNomeUnidade(item, vaga) {
    const unidade = vaga.unidade || item.unidade || {};
    if (typeof unidade === 'string' && unidade.trim()) {
        return unidade.trim();
    }

    return (
        unidade.nome_unidade ||
        unidade.nome ||
        unidade.razao_social ||
        unidade.nome_fantasia ||
        item.nome_unidade ||
        vaga.nome_unidade ||
        item.empresa ||
        vaga.empresa ||
        'Unidade não informada'
    );
}

function normalizarCandidaturaApi(item) {
    const vaga = item.vaga || {};
    const curriculo = item.curriculo || {};

    return {
        id: item.id_candidatura ?? item.id,
        id_candidatura: item.id_candidatura ?? item.id,
        vagaTitulo: item.vaga_titulo || vaga.titulo_vaga || item.vagaTitulo || 'Vaga sem título',
        empresa: extrairNomeUnidade(item, vaga),
        area: item.area || vaga.area || 'Geral',
        localizacao: item.localizacao || vaga.localizacao || 'Localização não informada',
        modelo: item.modalidade || vaga.modalidade || item.modelo || 'Não informado',
        curriculoTitulo: item.curriculo_nome || curriculo.nome_curriculo || item.curriculoTitulo || 'Currículo',
        dataEnvio: formatarDataPtBr(item.data_candidatura || item.dataEnvio),
        status: item.status_candidatura || item.status || 'Enviada',
        pretensao_salarial: item.pretensao_salarial ?? null,
        disponibilidade: item.disponibilidade || '',
        mensagem: item.mensagem || ''
    };
}

async function buscarCandidaturasDaApi() {
    const token = obterTokenAutenticacao();
    if (!token) {
        return {
            lista: [],
            erro: 'Sessão não encontrada. Faça login para visualizar as suas candidaturas da API.'
        };
    }

    const resposta = await fetch('/candidaturas', {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        }
    });

    const dados = await resposta.json().catch(() => ({}));
    if (!resposta.ok) {
        throw new Error(dados.erro || 'Não foi possível carregar as candidaturas da API.');
    }

    const bruta = Array.isArray(dados)
        ? dados
        : (Array.isArray(dados.candidaturas) ? dados.candidaturas : []);

    return {
        lista: bruta.map(normalizarCandidaturaApi),
        erro: ''
    };
}

async function excluirCandidaturaDaApi(item) {
    const token = obterTokenAutenticacao();
    if (!token) {
        throw new Error('Sessão não encontrada. Faça login novamente.');
    }

    const idAlvo = item.id_candidatura ?? item.id;
    const resposta = await fetch(`/candidaturas/${idAlvo}`, {
        method: 'DELETE',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        }
    });

    const dados = await resposta.json().catch(() => ({}));
    if (!resposta.ok) {
        throw new Error(dados.erro || 'Não foi possível cancelar a candidatura na API.');
    }
}

function obterIniciaisEmpresa(nome = '') {
    const partes = nome.trim().split(/\s+/).filter(Boolean);
    if (partes.length === 0) return 'UN';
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
            max-width: 560px;
            padding: 24px;
            box-shadow: 0 20px 25px -5px rgba(15, 23, 42, 0.15);
            display: flex;
            flex-direction: column;
            gap: 16px;
        " onclick="event.stopPropagation()">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
                <div>
                    <h2 style="margin:0;font-size:19px;color:#0f172a;">${item.vagaTitulo}</h2>
                    <p style="margin:4px 0 0;font-size:13.5px;color:#64748b;">
                        ${item.empresa} • ${item.localizacao} (${item.modelo})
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
                        ${item.status}
                    </span>
                </div>
                <div><strong>Data de envio:</strong><br><span style="color:#0f172a;">${item.dataEnvio}</span></div>
                <div><strong>Área:</strong><br><span style="color:#0f172a;">${item.area}</span></div>
                <div><strong>Currículo enviado:</strong><br><span style="color:#0f172a;">${item.curriculoTitulo}</span></div>
            </div>

            ${
                item.mensagem
                    ? `<div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:12px 14px;font-size:13.5px;color:#334155;">
                        <strong>Mensagem enviada ao recrutador:</strong>
                        <p style="margin:6px 0 0;color:#475569;line-height:1.45;">${item.mensagem}</p>
                       </div>`
                    : ''
            }

            <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:4px;">
                <button type="button" id="btn-cancelar-candidatura-modal" style="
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

export function renderMinhasCandidaturas() {
    const nomeCandidato = window.perfilCandidatoState?.dadosPessoais?.nome || 'Candidato';

    const containerPagina = document.createElement('div');
    containerPagina.className = 'pagina-layout-dashboard';

    const sidebar = criarSidebar('candidato', nomeCandidato);
    containerPagina.appendChild(sidebar);

    const conteudoPrincipal = document.createElement('main');
    conteudoPrincipal.className = 'conteudo-principal';

    let todasCandidaturas = [];
    let carregando = true;
    let erroApi = '';

    const filtros = {
        busca: '',
        status: '',
        modelo: '',
        area: ''
    };

    const headerDiv = document.createElement('div');
    headerDiv.style.cssText = 'display:flex;flex-wrap:wrap;align-items:baseline;gap:16px;margin-bottom:20px;';
    headerDiv.innerHTML = `
        <h1 class="titulo-pagina" style="margin:0;">Minhas candidaturas</h1>
        <p class="subtitulo-pagina" style="margin:0;color:#64748b;">Acompanhe o status das vagas para as quais você se candidatou.</p>
    `;
    conteudoPrincipal.appendChild(headerDiv);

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

    function popularSelectAreas() {
        const selAreaEl = barraFiltros.querySelector('#filtro-area-candidatura');
        if (!selAreaEl) return;
        const valorAtual = selAreaEl.value;
        const areasDisponiveis = [...new Set(todasCandidaturas.map(c => c.area).filter(Boolean))];
        selAreaEl.innerHTML = `
            <option value="">Área: Todas</option>
            ${areasDisponiveis.map(a => `<option value="${a}">${a}</option>`).join('')}
        `;
        if (areasDisponiveis.includes(valorAtual)) {
            selAreaEl.value = valorAtual;
        }
    }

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
                placeholder="Buscar por vaga, unidade ou cidade..."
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
            <option value="Hibrido">Hibrido</option>
            <option value="Remoto">Remoto</option>
            <option value="Presencial">Presencial</option>
            <option value="Trabalho externo">Trabalho externo</option>
        </select>

        <select id="filtro-area-candidatura" style="padding:9px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:13.5px;color:#0f172a;background:#ffffff;min-width:155px;cursor:pointer;">
            <option value="">Área: Todas</option>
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

    const avisoEstado = document.createElement('div');
    avisoEstado.style.cssText = 'display:none;margin-bottom:16px;padding:12px 16px;border-radius:12px;font-size:13.5px;';
    conteudoPrincipal.appendChild(avisoEstado);

    const containerTabela = document.createElement('div');
    containerTabela.id = 'container-tabela-minhas-candidaturas';
    conteudoPrincipal.appendChild(containerTabela);

    const colunas = [
        {
            chave: 'vagaTitulo',
            titulo: 'Vaga / Unidade',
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
                    <div style="font-weight:600;color:#0f172a;font-size:14px;line-height:1.3;">${item.vagaTitulo}</div>
                    <div style="font-size:12.5px;color:#64748b;margin-top:2px;">${item.empresa}</div>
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
                    <div style="color:#0f172a;font-size:13.5px;">${item.localizacao}</div>
                    <div style="color:#64748b;font-size:12px;margin-top:2px;">${item.modelo}</div>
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

    function atualizarVisao() {
        const filtrados = filtrarDados();
        tabelaInstancia.atualizar(filtrados);

        if (erroApi) {
            avisoEstado.style.display = 'block';
            avisoEstado.style.background = '#fef2f2';
            avisoEstado.style.border = '1px solid #fecaca';
            avisoEstado.style.color = '#991b1b';
            avisoEstado.textContent = erroApi;
            return;
        }

        if (!carregando && filtrados.length === 0) {
            avisoEstado.style.display = 'block';
            avisoEstado.style.background = '#f8fafc';
            avisoEstado.style.border = '1px solid #e2e8f0';
            avisoEstado.style.color = '#475569';
            avisoEstado.textContent = todasCandidaturas.length === 0
                ? 'Você ainda não possui candidaturas cadastradas na API.'
                : 'Nenhuma candidatura encontrada com os filtros selecionados.';
            return;
        }

        avisoEstado.style.display = 'none';
        avisoEstado.textContent = '';
    }

    async function removerCandidatura(item) {
        try {
            await excluirCandidaturaDaApi(item);
            todasCandidaturas = todasCandidaturas.filter(c => c.id !== item.id);
            popularSelectAreas();
            atualizarVisao();
        } catch (err) {
            alert(err.message || 'Erro ao cancelar candidatura.');
        }
    }

    const tabelaInstancia = criarTabela(colunas, [], {
        container: containerTabela,
        selecionavel: true,
        acoes: true,
        aoEditar: (item) => {
            abrirModalDetalhesCandidatura(item, removerCandidatura);
        },
        aoExcluir: (item) => {
            removerCandidatura(item);
        }
    });

    buscarCandidaturasDaApi()
        .then(({ lista, erro }) => {
            carregando = false;
            todasCandidaturas = lista;
            erroApi = erro;
            popularSelectAreas();
            atualizarVisao();
        })
        .catch((err) => {
            carregando = false;
            todasCandidaturas = [];
            erroApi = err.message || 'Erro ao buscar candidaturas na API.';
            popularSelectAreas();
            atualizarVisao();
        });

    const inputBusca = barraFiltros.querySelector('#filtro-busca-candidatura');
    const selStatus = barraFiltros.querySelector('#filtro-status-candidatura');
    const selModelo = barraFiltros.querySelector('#filtro-modelo-candidatura');
    const selArea = barraFiltros.querySelector('#filtro-area-candidatura');
    const btnLimpar = barraFiltros.querySelector('#btn-limpar-filtros-cand');

    inputBusca?.addEventListener('input', (e) => {
        filtros.busca = e.target.value;
        atualizarVisao();
    });

    selStatus?.addEventListener('change', (e) => {
        filtros.status = e.target.value;
        atualizarVisao();
    });

    selModelo?.addEventListener('change', (e) => {
        filtros.modelo = e.target.value;
        atualizarVisao();
    });

    selArea?.addEventListener('change', (e) => {
        filtros.area = e.target.value;
        atualizarVisao();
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
        atualizarVisao();
    });

    containerPagina.appendChild(conteudoPrincipal);
    return containerPagina;
}