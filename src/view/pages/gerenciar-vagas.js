import { criarSidebar } from '../components/sidebar.js';
import { criarCard } from '../components/card.js';
import { criarTabela } from '../components/table.js';

const ESTILOS_GERENCIAR_VAGAS = `
  .gv-barra-filtros-linha {
    display: flex;
    align-items: center;
    gap: 10px;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 12px 14px;
    margin-bottom: 18px;
    flex-wrap: nowrap;
    overflow-x: auto;
  }

  .gv-busca-box {
    position: relative;
    display: flex;
    align-items: center;
    flex: 1 1 240px;
    min-width: 190px;
    background: #f8fafc;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    padding: 0 10px;
    height: 38px;
  }

  .gv-busca-box svg {
    flex-shrink: 0;
    color: #64748b;
    margin-right: 8px;
  }

  .gv-busca-box input {
    width: 100%;
    border: none;
    background: transparent;
    outline: none;
    font-size: 0.875rem;
    color: #0f172a;
  }

  .gv-filtros-grupo {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }

  .gv-select {
    height: 38px;
    padding: 0 28px 0 10px;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    background-color: #ffffff;
    color: #1e293b;
    font-size: 0.85rem;
    white-space: nowrap;
    cursor: pointer;
    outline: none;
  }

  .gv-select:focus,
  .gv-busca-box:focus-within {
    border-color: #2563eb;
  }

  .gv-btn-limpar {
    height: 38px;
    padding: 0 12px;
    border: 1px solid transparent;
    border-radius: 8px;
    background: transparent;
    color: #475569;
    font-size: 0.85rem;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    white-space: nowrap;
    cursor: pointer;
    flex-shrink: 0;
  }

  .gv-btn-limpar:hover {
    background: #f1f5f9;
    color: #0f172a;
  }

  .gv-rodape-paginacao {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    padding-top: 12px;
    font-size: 0.875rem;
    color: #475569;
  }

  .gv-paginacao-controles {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: nowrap;
  }

  .gv-paginacao-controles .gv-select {
    height: 32px;
    padding: 0 22px 0 8px;
    width: auto;
    min-width: 58px;
  }

  @media (max-width: 1100px) {
    .gv-barra-filtros-linha {
      flex-wrap: wrap;
    }
    .gv-filtros-grupo {
      flex-wrap: wrap;
    }
  }
`;

function injetarEstiloOnce() {
    if (document.getElementById('gv-estilos-inline')) return;
    const style = document.createElement('style');
    style.id = 'gv-estilos-inline';
    style.textContent = ESTILOS_GERENCIAR_VAGAS;
    document.head.appendChild(style);
}

function escaparHtml(texto = '') {
    return String(texto)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function obterTokenSessao() {
    const direto =
        localStorage.getItem('token') ||
        localStorage.getItem('access_token') ||
        sessionStorage.getItem('token') ||
        sessionStorage.getItem('access_token');
    if (direto) return direto;

    for (let i = 0; i < localStorage.length; i++) {
        const chave = localStorage.key(i);
        if (chave && chave.includes('auth-token')) {
            try {
                const parsed = JSON.parse(localStorage.getItem(chave));
                if (parsed?.access_token) return parsed.access_token;
            } catch {
                // Ignora entradas inválidas
            }
        }
    }
    return '';
}

function obterUsuarioSessao() {
    try {
        const raw =
            localStorage.getItem('usuarioLogado') ||
            localStorage.getItem('empresaLogada') ||
            localStorage.getItem('user') ||
            localStorage.getItem('usuario');
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function formatarDataBr(dataStr) {
    if (!dataStr) return '—';
    const d = new Date(dataStr);
    if (Number.isNaN(d.getTime())) return String(dataStr);
    return d.toLocaleDateString('pt-PT');
}

function obterVisualArea(area = '') {
    const a = String(area).toLowerCase();
    if (a.includes('dado')) return { iconeEmoji: '📊', corIcone: 'azul' };
    if (a.includes('ti') || a.includes('tech') || a.includes('dev') || a.includes('sistemas')) {
        return { iconeEmoji: '💻', corIcone: 'laranja' };
    }
    if (a.includes('rh') || a.includes('recursos') || a.includes('humano')) {
        return { iconeEmoji: '👥', corIcone: 'rosa' };
    }
    if (a.includes('design') || a.includes('ux') || a.includes('ui')) {
        return { iconeEmoji: '🎨', corIcone: 'roxo' };
    }
    return { iconeEmoji: '💼', corIcone: 'azul' };
}

function obterClasseStatus(status = '') {
    const s = String(status).toLowerCase();
    if (s.includes('pausad')) return 'pausada';
    if (s.includes('conclu') || s.includes('encerrad') || s.includes('fechad')) return 'concluida';
    return 'em-andamento';
}

function extrairListaApi(dados) {
    if (Array.isArray(dados)) return dados;
    if (Array.isArray(dados?.vagas)) return dados.vagas;
    if (Array.isArray(dados?.unidades)) return dados.unidades;
    if (Array.isArray(dados?.recrutadores)) return dados.recrutadores;
    if (Array.isArray(dados?.data)) return dados.data;
    return [];
}

function extrairValoresUnicos(lista, seletor) {
    const mapa = new Map();
    lista.forEach(item => {
        const bruto = seletor(item);
        if (!bruto) return;
        const limpo = String(bruto).trim();
        if (!limpo || limpo === '—') return;
        const chave = limpo.toLowerCase();
        if (!mapa.has(chave)) {
            mapa.set(chave, limpo);
        }
    });
    return Array.from(mapa.values()).sort((a, b) => a.localeCompare(b, 'pt'));
}

function normalizarVagaEmpresa(raw = {}, nomeEmpresaFallback = '') {
    const v = raw && typeof raw === 'object' ? raw : {};
    const unidadeObj = v.unidade || v.unidades || {};
    const empresaObj = unidadeObj.empresa || v.empresa_obj || v.empresas || {};
    const recrutadorObj = v.recrutador_obj || v.recrutadores || v.recrutador_ref || {};
    const enderecoObj = unidadeObj.endereco || v.endereco || {};

    const cidadeUf = [enderecoObj.cidade, enderecoObj.estado ? String(enderecoObj.estado).toUpperCase() : '']
        .filter(Boolean)
        .join(' - ');

    const areaTexto = v.area || 'Geral';
    const visual = obterVisualArea(areaTexto);
    const statusTexto = v.status_vaga || v.status || 'Aberta';

    const etapasBrutas = Array.isArray(v.etapas) && v.etapas.length > 0
        ? v.etapas
        : Array.isArray(v.etapa_processo)
            ? v.etapa_processo
            : [];

    const etapasNormalizadas = etapasBrutas.length > 0
        ? etapasBrutas.map((et, idx) => {
            if (typeof et === 'string') {
                return { nome: et, status: idx === 0 ? 'ativo' : '' };
            }
            return {
                nome: et.nome || et.nome_etapa || `Etapa ${idx + 1}`,
                status: et.status || (idx === 0 ? 'ativo' : '')
            };
        })
        : [
            { nome: 'Inscrição', status: 'ativo' },
            { nome: 'Triagem', status: '' },
            { nome: 'Entrevista', status: '' },
            { nome: 'Contratação', status: '' }
        ];

    const candidaturasBrutas = Array.isArray(v.candidaturas) ? v.candidaturas : [];
    const totalCandidatos =
        typeof v.total_candidatos === 'number'
            ? v.total_candidatos
            : typeof v.candidatos === 'number'
                ? v.candidatos
                : candidaturasBrutas.length;

    const empresaNome =
        empresaObj.nome_fantasia ||
        empresaObj.razao_social ||
        unidadeObj.nome_fantasia ||
        v.nome_empresa ||
        (typeof v.empresa === 'string' ? v.empresa : '') ||
        nomeEmpresaFallback ||
        'Empresa';

    const recrutadorNome =
        recrutadorObj.nome ||
        v.nome_recrutador ||
        (typeof v.recrutador === 'string' ? v.recrutador : '') ||
        'Recrutador';

    return {
        id: v.id_vaga ?? v.id,
        idEmpresa:
            v.id_empresa ??
            unidadeObj.id_empresa ??
            empresaObj.id_empresa ??
            recrutadorObj.id_empresa ??
            null,
        idUnidade: v.id_unidade ?? unidadeObj.id_unidade ?? null,
        idRecrutador: v.id_recrutador ?? recrutadorObj.id_recrutador ?? null,
        recrutadorNome,
        vaga: v.titulo_vaga || v.titulo || v.vaga || 'Vaga sem título',
        contrato: v.tipo_contrato || v.contrato || 'CLT',
        iconeEmoji: visual.iconeEmoji,
        corIcone: visual.corIcone,
        area: areaTexto,
        localizacao: v.localizacao || v.local || cidadeUf || 'Local não informado',
        modalidade: v.modalidade || 'Presencial',
        quantidadeVagas: v.quantidade_vagas ?? v.qtd_vagas ?? 1,
        criadoEm: formatarDataBr(v.created_at || v.data_criacao || v.data_registro),
        atualizadoEm: formatarDataBr(v.updated_at || v.data_atualizacao || v.created_at || v.data_registro),
        candidatos: totalCandidatos,
        processo: `${etapasNormalizadas.length} etapas`,
        status: statusTexto,
        statusClasse: obterClasseStatus(statusTexto),
        empresa: empresaNome,
        descricao: v.descricao || 'Sem descrição informada.',
        etapas: etapasNormalizadas,
        testes: Array.isArray(v.testes) ? v.testes : [],
        candidatosLista: candidaturasBrutas.map(c => ({
            nome: c.candidato?.nome || c.nome_candidato || c.nome || 'Candidato',
            match: c.match ? `${c.match}%` : '—',
            etapa: c.etapa_atual || c.status || 'Inscrição'
        })),
        raw: v
    };
}

export function renderMinhasVagas(perfil = 'empresa') {
    injetarEstiloOnce();

    const tipoPerfil = perfil === 'recrutador' ? 'recrutador' : 'empresa';
    const ehRecrutador = tipoPerfil === 'recrutador';

    const usuarioSessao = obterUsuarioSessao();
    const metaUsuario = usuarioSessao?.user_metadata || {};

    let idEmpresaLogada =
        usuarioSessao?.id_empresa ??
        usuarioSessao?.idEmpresa ??
        metaUsuario.id_empresa ??
        metaUsuario.idEmpresa ??
        null;

    const nomeEmpresaLogada =
        metaUsuario.nome_fantasia ||
        metaUsuario.nomeFantasia ||
        metaUsuario.nomeEmpresa ||
        metaUsuario.full_name ||
        metaUsuario.name ||
        usuarioSessao?.nome_fantasia ||
        usuarioSessao?.nomeFantasia ||
        usuarioSessao?.nomeEmpresa ||
        usuarioSessao?.nome ||
        'Empresa';

    const containerPagina = document.createElement('div');
    containerPagina.className = 'pagina-layout-dashboard';

    const sidebar = criarSidebar(tipoPerfil, nomeEmpresaLogada);
    containerPagina.appendChild(sidebar);

    const conteudoPrincipal = document.createElement('main');
    conteudoPrincipal.className = 'conteudo-principal';

    const subtituloPagina = ehRecrutador
        ? 'Crie, gerencie as suas vagas e acompanhe o andamento dos processos seletivos.'
        : 'Acompanhe e gira todas as vagas publicadas pelos recrutadores da sua empresa.';

    const botaoCriarVagaHtml = ehRecrutador
        ? `<button type="button" class="btn-criar-vaga" id="btn-criar-vaga">+ Criar vaga</button>`
        : '';

    conteudoPrincipal.innerHTML = `
        <div class="cabecalho-pagina-flex">
            <div>
                <h1 class="titulo-pagina">Gerenciar vagas</h1>
                <p class="subtitulo-pagina">${subtituloPagina}</p>
            </div>
            ${botaoCriarVagaHtml}
        </div>

        <div class="cards-estatisticas-grid" id="container-cards-estatisticas"></div>

        <div class="gv-barra-filtros-linha">
            <div class="gv-busca-box">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
                <input type="text" id="input-busca" placeholder="Pesquisar por vaga, recrutador, área ou cidade..." />
            </div>
            <div class="gv-filtros-grupo">
                <select class="gv-select" id="filtro-status" aria-label="Filtrar por estado">
                    <option value="">Estado: Todos</option>
                </select>
                <select class="gv-select" id="filtro-area" aria-label="Filtrar por área">
                    <option value="">Área: Todas</option>
                </select>
                <select class="gv-select" id="filtro-contrato" aria-label="Filtrar por contrato">
                    <option value="">Contrato: Todos</option>
                </select>
                <select class="gv-select" id="filtro-localizacao" aria-label="Filtrar por localização">
                    <option value="">Local: Todos</option>
                </select>
                <button type="button" class="gv-btn-limpar" id="btn-limpar" title="Limpar filtros">↺ Limpar</button>
            </div>
        </div>

        <div class="layout-conteudo-vagas">
            <div id="container-tabela-vagas"></div>

            <div class="painel-detalhes-vaga" id="painel-detalhes" style="display: none;">
                <div class="painel-detalhes-topo">
                    <div class="painel-titulo-empresa">
                        <div class="icone-vaga-mini" id="painel-icone">📊</div>
                        <div>
                            <h3 id="painel-titulo">Selecione uma vaga</h3>
                            <span id="painel-empresa">-</span>
                        </div>
                    </div>
                    <div class="painel-topo-acoes">
                        <span class="badge-status" id="painel-status-badge"></span>
                        <button type="button" class="btn-fechar-painel" id="btn-fechar-painel" title="Fechar detalhes">✕</button>
                    </div>
                </div>

                <div class="painel-abas" id="painel-abas-container">
                    <button type="button" class="aba-item ativo" data-aba="informacoes">Informações</button>
                    <button type="button" class="aba-item" data-aba="processo">Processo seletivo</button>
                    <button type="button" class="aba-item" data-aba="testes">Testes</button>
                    <button type="button" class="aba-item" data-aba="candidaturas">Candidaturas</button>
                </div>

                <div class="painel-conteudo-secao" id="painel-conteudo-corpo"></div>
            </div>
        </div>
    `;

    const menuFlutuante = document.createElement('div');
    menuFlutuante.className = 'menu-acoes-flutuante';
    menuFlutuante.style.display = 'none';
    containerPagina.appendChild(menuFlutuante);

    setTimeout(() => {
        let dadosVagasOriginais = [];
        let carregandoVagas = true;
        let erroCarregamento = '';
        let tabelaInstancia = null;
        let vagaSelecionada = null;
        let abaAtiva = 'informacoes';
        let paginaAtual = 1;
        let itensPorPagina = 6;

        const gridCards = conteudoPrincipal.querySelector('#container-cards-estatisticas');
        const containerTabela = conteudoPrincipal.querySelector('#container-tabela-vagas');
        const painelDetalhes = conteudoPrincipal.querySelector('#painel-detalhes');
        const layoutGrid = conteudoPrincipal.querySelector('.layout-conteudo-vagas');
        const corpoPainel = conteudoPrincipal.querySelector('#painel-conteudo-corpo');

        const inputBusca = conteudoPrincipal.querySelector('#input-busca');
        const selectStatus = conteudoPrincipal.querySelector('#filtro-status');
        const selectArea = conteudoPrincipal.querySelector('#filtro-area');
        const selectContrato = conteudoPrincipal.querySelector('#filtro-contrato');
        const selectLocalizacao = conteudoPrincipal.querySelector('#filtro-localizacao');
        const btnLimpar = conteudoPrincipal.querySelector('#btn-limpar');

        const btnCriarVaga = conteudoPrincipal.querySelector('#btn-criar-vaga');
        if (btnCriarVaga && ehRecrutador) {
            btnCriarVaga.addEventListener('click', () => {
                window.location.hash = '#criar-vaga';
            });
        }

        function preencherSelectDinamico(selectEl, rotuloPadrao, valores) {
            if (!selectEl) return;
            const valorAtual = selectEl.value;
            selectEl.innerHTML = `<option value="">${escaparHtml(rotuloPadrao)}</option>`;
            valores.forEach(val => {
                const opt = document.createElement('option');
                opt.value = val;
                opt.textContent = val;
                if (valorAtual && valorAtual.toLowerCase() === val.toLowerCase()) {
                    opt.selected = true;
                }
                selectEl.appendChild(opt);
            });
        }

        function atualizarOpcoesFiltros() {
            preencherSelectDinamico(
                selectStatus,
                'Estado: Todos',
                extrairValoresUnicos(dadosVagasOriginais, v => v.status)
            );
            preencherSelectDinamico(
                selectArea,
                'Área: Todas',
                extrairValoresUnicos(dadosVagasOriginais, v => v.area)
            );
            preencherSelectDinamico(
                selectContrato,
                'Contrato: Todos',
                extrairValoresUnicos(dadosVagasOriginais, v => v.contrato)
            );
            preencherSelectDinamico(
                selectLocalizacao,
                'Local: Todos',
                extrairValoresUnicos(dadosVagasOriginais, v => v.localizacao)
            );
        }

        function atualizarCards() {
            if (!gridCards) return;
            gridCards.innerHTML = '';

            const total = dadosVagasOriginais.length;
            const ativas = dadosVagasOriginais.filter(v => v.statusClasse === 'em-andamento').length;
            const pausadas = dadosVagasOriginais.filter(v => v.statusClasse === 'pausada').length;
            const concluidas = dadosVagasOriginais.filter(v => v.statusClasse === 'concluida').length;

            gridCards.appendChild(
                criarCard({
                    label: 'VAGAS TOTAIS',
                    valor: String(total),
                    subtituloDestaque: 'Empresa',
                    subtituloTexto: 'registadas'
                })
            );
            gridCards.appendChild(
                criarCard({
                    label: 'EM ANDAMENTO',
                    valor: String(ativas),
                    subtituloDestaque: 'Ativas',
                    subtituloTexto: 'no processo'
                })
            );
            gridCards.appendChild(
                criarCard({
                    label: 'PAUSADAS',
                    valor: String(pausadas),
                    subtituloDestaque: 'Atenção',
                    subtituloTexto: 'necessária'
                })
            );
            gridCards.appendChild(
                criarCard({
                    label: 'CONCLUÍDAS',
                    valor: String(concluidas),
                    subtituloDestaque: 'Finalizadas',
                    subtituloTexto: 'encerradas'
                })
            );
        }

        atualizarCards();

        function fecharMenuAcoes() {
            menuFlutuante.style.display = 'none';
        }

        document.addEventListener('click', (e) => {
            if (!menuFlutuante.contains(e.target) && !e.target.closest('.btn-acoes-linha')) {
                fecharMenuAcoes();
            }
        });

        async function atualizarStatusApi(item, novoStatus) {
            const token = obterTokenSessao();
            const headers = {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {})
            };

            try {
                await fetch(`/vagas/${item.id}`, {
                    method: 'PATCH',
                    headers,
                    body: JSON.stringify({ status_vaga: novoStatus, status: novoStatus })
                });
            } catch {
                // Ignora erro de rede ao atualizar visualmente
            }

            item.status = novoStatus;
            item.statusClasse = obterClasseStatus(novoStatus);
            atualizarOpcoesFiltros();
            atualizarCards();
            aplicarFiltros(false);
            if (vagaSelecionada && vagaSelecionada.id === item.id) {
                abrirPainel(item);
            }
        }

        function alternarPausaVaga(item) {
            const isPausada = item.statusClasse === 'pausada';
            atualizarStatusApi(item, isPausada ? 'Aberta' : 'Pausada');
        }

        async function duplicarVaga(item) {
            const token = obterTokenSessao();
            const headers = {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {})
            };

            const payload = {
                ...(item.raw || {}),
                titulo_vaga: `${item.vaga} (Cópia)`,
                status_vaga: 'Aberta'
            };
            delete payload.id_vaga;
            delete payload.id;

            try {
                const resp = await fetch('/vagas', {
                    method: 'POST',
                    headers,
                    body: JSON.stringify(payload)
                });
                if (resp.ok) {
                    await carregarVagasDaEmpresa();
                    return;
                }
            } catch {
                // Continua atualização local caso POST falhe
            }

            const copia = {
                ...item,
                id: Date.now(),
                vaga: `${item.vaga} (Cópia)`,
                candidatos: 0,
                status: 'Aberta',
                statusClasse: 'em-andamento',
                etapas: item.etapas.map(e => ({ ...e })),
                testes: item.testes.map(t => ({ ...t })),
                candidatosLista: []
            };
            dadosVagasOriginais.unshift(copia);
            atualizarOpcoesFiltros();
            atualizarCards();
            aplicarFiltros(false);
        }

        async function excluirVaga(item) {
            if (!confirm(`Tem a certeza de que pretende eliminar a vaga "${item.vaga}"?`)) return;

            const token = obterTokenSessao();
            const headers = token ? { Authorization: `Bearer ${token}` } : {};

            try {
                await fetch(`/vagas/${item.id}`, {
                    method: 'DELETE',
                    headers
                });
            } catch {
                // Continua atualização da interface
            }

            dadosVagasOriginais = dadosVagasOriginais.filter(v => v.id !== item.id);
            if (vagaSelecionada && vagaSelecionada.id === item.id) {
                atualizarLayoutPainel(false);
            }
            atualizarOpcoesFiltros();
            atualizarCards();
            aplicarFiltros(false);
        }

        async function editarVaga(item) {
            const novoTitulo = prompt('Editar título da vaga:', item.vaga);
            if (!novoTitulo || !novoTitulo.trim()) return;

            const tituloLimpo = novoTitulo.trim();
            const token = obterTokenSessao();
            const headers = {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {})
            };

            try {
                await fetch(`/vagas/${item.id}`, {
                    method: 'PATCH',
                    headers,
                    body: JSON.stringify({ titulo_vaga: tituloLimpo, titulo: tituloLimpo })
                });
            } catch {
                // Continua atualização local
            }

            item.vaga = tituloLimpo;
            aplicarFiltros(false);
            if (vagaSelecionada && vagaSelecionada.id === item.id) {
                abrirPainel(item);
            }
        }

        function abrirMenuAcoes(botaoElemento, item) {
            const rect = botaoElemento.getBoundingClientRect();
            const isPausada = item.statusClasse === 'pausada';

            menuFlutuante.innerHTML = `
                <button type="button" class="menu-acao-item" data-acao="detalhes">
                    <span>👁️</span> Ver detalhes
                </button>
                <button type="button" class="menu-acao-item" data-acao="editar">
                    <span>✏️</span> Editar vaga
                </button>
                <button type="button" class="menu-acao-item" data-acao="duplicar">
                    <span>📋</span> Duplicar vaga
                </button>
                <button type="button" class="menu-acao-item" data-acao="pausar">
                    <span>${isPausada ? '▶️' : '⏸️'}</span> ${isPausada ? 'Reativar vaga' : 'Pausar vaga'}
                </button>
                <div class="menu-acao-divisor"></div>
                <button type="button" class="menu-acao-item perigo" data-acao="excluir">
                    <span>🗑️</span> Remover vaga
                </button>
            `;

            menuFlutuante.style.display = 'flex';
            const larguraMenu = 175;
            const leftPos = Math.min(rect.right - larguraMenu + window.scrollX, window.innerWidth - larguraMenu - 16);
            menuFlutuante.style.top = `${rect.bottom + window.scrollY + 4}px`;
            menuFlutuante.style.left = `${Math.max(16, leftPos)}px`;

            menuFlutuante.querySelector('[data-acao="detalhes"]').onclick = () => {
                fecharMenuAcoes();
                abrirPainel(item);
            };
            menuFlutuante.querySelector('[data-acao="editar"]').onclick = () => {
                fecharMenuAcoes();
                editarVaga(item);
            };
            menuFlutuante.querySelector('[data-acao="duplicar"]').onclick = () => {
                fecharMenuAcoes();
                duplicarVaga(item);
            };
            menuFlutuante.querySelector('[data-acao="pausar"]').onclick = () => {
                fecharMenuAcoes();
                alternarPausaVaga(item);
            };
            menuFlutuante.querySelector('[data-acao="excluir"]').onclick = () => {
                fecharMenuAcoes();
                excluirVaga(item);
            };
        }

        function renderizarConteudoAba() {
            if (!vagaSelecionada) return;
            const isPausada = vagaSelecionada.statusClasse === 'pausada';

            if (abaAtiva === 'informacoes') {
                corpoPainel.innerHTML = `
                    <h4>Dados da vaga</h4>
                    <div class="grid-detalhes-duplo">
                        <div><span>Área</span><strong>${escaparHtml(vagaSelecionada.area)}</strong></div>
                        <div><span>Localização</span><strong>${escaparHtml(vagaSelecionada.localizacao)}</strong></div>
                        <div><span>Modalidade</span><strong>${escaparHtml(vagaSelecionada.modalidade)}</strong></div>
                        <div><span>Tipo de contrato</span><strong>${escaparHtml(vagaSelecionada.contrato)}</strong></div>
                        <div><span>Quantidade de vagas</span><strong>${escaparHtml(String(vagaSelecionada.quantidadeVagas))}</strong></div>
                        <div><span>Recrutador responsável</span><strong>${escaparHtml(vagaSelecionada.recrutadorNome)}</strong></div>
                    </div>
                    <div class="detalhes-linha-simples">
                        <span>Data de criação</span><strong>${escaparHtml(vagaSelecionada.criadoEm)}</strong>
                    </div>

                    <h4 class="mt-4">Descrição</h4>
                    <p class="descricao-vaga-texto">
                        ${escaparHtml(vagaSelecionada.descricao)}
                    </p>

                    <h4 class="mt-4">Processo seletivo</h4>
                    <div class="etapas-processo-mini">
                        ${vagaSelecionada.etapas.map((etapa, idx) => `
                            <div class="etapa-mini ${escaparHtml(etapa.status)}"><span>${idx + 1}</span><small>${escaparHtml(etapa.nome)}</small></div>
                            ${idx < vagaSelecionada.etapas.length - 1 ? `<div class="linha-etapa ${etapa.status === 'concluida' ? 'concluida' : ''}"></div>` : ''}
                        `).join('')}
                    </div>

                    <h4 class="mt-4">Ações</h4>
                    <div class="acoes-painel-grid">
                        <button type="button" class="btn-acao-secundaria" id="painel-btn-editar">Editar vaga</button>
                        <button type="button" class="btn-acao-secundaria" id="painel-btn-duplicar">Duplicar vaga</button>
                        <button type="button" class="btn-acao-principal" id="painel-btn-candidaturas">Candidaturas</button>
                    </div>
                    <button type="button" class="btn-acao-alerta w-100 mt-2" id="painel-btn-pausar">
                        ${isPausada ? 'Reativar vaga' : 'Pausar vaga'}
                    </button>
                `;

                corpoPainel.querySelector('#painel-btn-editar').onclick = () => editarVaga(vagaSelecionada);
                corpoPainel.querySelector('#painel-btn-duplicar').onclick = () => duplicarVaga(vagaSelecionada);
                corpoPainel.querySelector('#painel-btn-pausar').onclick = () => alternarPausaVaga(vagaSelecionada);
                corpoPainel.querySelector('#painel-btn-candidaturas').onclick = () => {
                    conteudoPrincipal.querySelectorAll('.aba-item').forEach(b => b.classList.remove('ativo'));
                    conteudoPrincipal.querySelector('[data-aba="candidaturas"]').classList.add('ativo');
                    abaAtiva = 'candidaturas';
                    renderizarConteudoAba();
                };
            } else if (abaAtiva === 'processo') {
                corpoPainel.innerHTML = `
                    <h4>Etapas do Processo Seletivo</h4>
                    <p class="subtitulo-painel">Acompanhe o fluxo configurado para esta vaga:</p>
                    <div class="lista-cards-painel">
                        ${vagaSelecionada.etapas.map((etapa, idx) => `
                            <div class="item-card-painel">
                                <div class="item-card-esquerda">
                                    <span class="numero-etapa-painel">${idx + 1}</span>
                                    <strong>${escaparHtml(etapa.nome)}</strong>
                                </div>
                                <span class="badge-status ${etapa.status === 'concluida' ? 'concluida' : etapa.status === 'ativo' ? 'em-andamento' : ''}">${escaparHtml(etapa.status || 'Pendente')}</span>
                            </div>
                        `).join('')}
                    </div>
                `;
            } else if (abaAtiva === 'testes') {
                corpoPainel.innerHTML = `
                    <h4>Testes Técnicos e Questionários</h4>
                    <p class="subtitulo-painel">Testes aplicados aos candidatos desta vaga:</p>
                    <div class="lista-cards-painel">
                        ${vagaSelecionada.testes.length > 0 ? vagaSelecionada.testes.map(teste => `
                            <div class="item-card-painel coluna">
                                <div class="item-card-topo">
                                    <strong>${escaparHtml(teste.titulo)}</strong>
                                    <span class="texto-secundario-mini">Prazo: ${escaparHtml(teste.prazo || '—')}</span>
                                </div>
                                <div class="item-card-rodape">
                                    <span class="badge-status em-andamento">${escaparHtml(teste.status || 'Ativo')}</span>
                                    <button type="button" class="btn-acao-secundaria btn-mini">Ver relatórios</button>
                                </div>
                            </div>
                        `).join('') : '<p class="texto-secundario-mini">Nenhum teste registado para esta vaga.</p>'}
                    </div>
                `;
            } else if (abaAtiva === 'candidaturas') {
                corpoPainel.innerHTML = `
                    <h4>Candidatos Inscritos (${vagaSelecionada.candidatos} total)</h4>
                    <p class="subtitulo-painel">Perfis associados a esta vaga:</p>
                    <div class="lista-cards-painel">
                        ${vagaSelecionada.candidatosLista.length > 0 ? vagaSelecionada.candidatosLista.map(cand => `
                            <div class="item-card-painel">
                                <div>
                                    <strong class="nome-candidato-painel">${escaparHtml(cand.nome)}</strong>
                                    <small class="texto-secundario-mini">Etapa atual: ${escaparHtml(cand.etapa)}</small>
                                </div>
                                <span class="badge-match">Match ${escaparHtml(cand.match)}</span>
                            </div>
                        `).join('') : '<p class="texto-secundario-mini">Nenhum candidato inscrito ainda.</p>'}
                    </div>
                `;
            }
        }

        conteudoPrincipal.querySelectorAll('.aba-item').forEach(botaoAba => {
            botaoAba.addEventListener('click', (e) => {
                conteudoPrincipal.querySelectorAll('.aba-item').forEach(b => b.classList.remove('ativo'));
                e.currentTarget.classList.add('ativo');
                abaAtiva = e.currentTarget.getAttribute('data-aba');
                renderizarConteudoAba();
            });
        });

        function atualizarLayoutPainel(aberto) {
            if (aberto) {
                painelDetalhes.style.display = 'block';
                layoutGrid.classList.add('painel-ativo');
            } else {
                painelDetalhes.style.display = 'none';
                layoutGrid.classList.remove('painel-ativo');
                vagaSelecionada = null;
                containerTabela.querySelectorAll('tbody tr').forEach(tr => tr.classList.remove('linha-selecionada'));
            }
        }

        function abrirPainel(item, linhaElemento) {
            vagaSelecionada = item;
            atualizarLayoutPainel(true);

            containerTabela.querySelectorAll('tbody tr').forEach(tr => tr.classList.remove('linha-selecionada'));
            if (linhaElemento) {
                linhaElemento.classList.add('linha-selecionada');
            }

            conteudoPrincipal.querySelector('#painel-icone').textContent = item.iconeEmoji;
            conteudoPrincipal.querySelector('#painel-icone').className = `icone-vaga-mini ${item.corIcone}`;
            conteudoPrincipal.querySelector('#painel-titulo').textContent = item.vaga;
            conteudoPrincipal.querySelector('#painel-empresa').textContent = `${item.empresa} • ${item.recrutadorNome}`;

            const badge = conteudoPrincipal.querySelector('#painel-status-badge');
            badge.className = `badge-status ${item.statusClasse}`;
            badge.textContent = item.status;

            conteudoPrincipal.querySelectorAll('.aba-item').forEach(b => b.classList.remove('ativo'));
            conteudoPrincipal.querySelector('[data-aba="informacoes"]').classList.add('ativo');
            abaAtiva = 'informacoes';

            renderizarConteudoAba();
        }

        function vincularEventosLinhas(listaAtual) {
            const linhasTabela = containerTabela.querySelectorAll('tbody tr');
            linhasTabela.forEach((tr, index) => {
                const item = listaAtual[index];
                if (!item) return;

                tr.style.cursor = 'pointer';
                if (vagaSelecionada && item.id === vagaSelecionada.id) {
                    tr.classList.add('linha-selecionada');
                }

                tr.addEventListener('click', (e) => {
                    if (e.target.type === 'checkbox' || e.target.closest('.btn-acoes-linha')) return;
                    abrirPainel(item, tr);
                });
            });
        }

        conteudoPrincipal.querySelector('#btn-fechar-painel').addEventListener('click', () => {
            atualizarLayoutPainel(false);
        });

        const colunasVagas = [
            {
                chave: 'vaga',
                titulo: 'Vaga',
                ordenavel: true,
                render: (valor, item) => {
                    const div = document.createElement('div');
                    div.className = 'celula-vaga-info';
                    div.innerHTML = `
                        <div class="icone-vaga-mini ${escaparHtml(item.corIcone)}">${escaparHtml(item.iconeEmoji)}</div>
                        <div>
                            <strong>${escaparHtml(item.vaga)}</strong>
                            <span>${escaparHtml(item.contrato)} • ${escaparHtml(item.recrutadorNome)}</span>
                        </div>
                    `;
                    return div;
                }
            },
            { chave: 'area', titulo: 'Área', ordenavel: true },
            {
                chave: 'localizacao',
                titulo: 'Localização',
                render: (valor, item) => {
                    const div = document.createElement('div');
                    div.innerHTML = `${escaparHtml(item.localizacao)}<br/><small>${escaparHtml(item.modalidade)}</small>`;
                    return div;
                }
            },
            { chave: 'candidatos', titulo: 'Candidatos', alinhamento: 'centro', ordenavel: true },
            { chave: 'processo', titulo: 'Processo' },
            {
                chave: 'status',
                titulo: 'Estado',
                render: (valor, item) => {
                    const span = document.createElement('span');
                    span.className = `badge-status ${escaparHtml(item.statusClasse)}`;
                    span.textContent = item.status;
                    return span;
                }
            },
            {
                chave: 'acoesMenu',
                titulo: 'Ações',
                alinhamento: 'centro',
                render: (valor, item) => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'btn-acoes-linha';
                    btn.title = 'Ações da vaga';
                    btn.innerHTML = `
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="12" cy="5" r="1"></circle>
                            <circle cx="12" cy="12" r="1"></circle>
                            <circle cx="12" cy="19" r="1"></circle>
                        </svg>
                    `;
                    btn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        abrirMenuAcoes(btn, item);
                    });
                    return btn;
                }
            }
        ];

        tabelaInstancia = criarTabela(colunasVagas, [], {
            container: containerTabela,
            selecionavel: true,
            acoes: false
        });

        const barraPaginacao = document.createElement('div');
        barraPaginacao.className = 'tabela-rodape gv-rodape-paginacao';
        containerTabela.appendChild(barraPaginacao);

        function renderizarPaginacao(totalItens, totalPaginas, inicio, fim) {
            const inicioTexto = totalItens === 0 ? 0 : inicio + 1;
            const fimTexto = Math.min(fim, totalItens);

            const textoResumo = carregandoVagas
                ? 'A carregar vagas da empresa...'
                : erroCarregamento && totalItens === 0
                    ? erroCarregamento
                    : `A mostrar ${inicioTexto} a ${fimTexto} de ${totalItens} vagas`;

            barraPaginacao.innerHTML = `
                <span>${escaparHtml(textoResumo)}</span>
                <div class="paginacao-botoes gv-paginacao-controles">
                    <span>Itens por página:</span>
                    <select id="gv-select-por-pagina" class="gv-select" aria-label="Itens por página">
                        <option value="6" ${itensPorPagina === 6 ? 'selected' : ''}>6</option>
                        <option value="10" ${itensPorPagina === 10 ? 'selected' : ''}>10</option>
                    </select>
                    <button type="button" data-pag="prev" ${paginaAtual <= 1 ? 'disabled' : ''}>&lt;</button>
                    ${Array.from({ length: totalPaginas }, (_, idx) => idx + 1)
                        .map(
                            num =>
                                `<button type="button" class="${num === paginaAtual ? 'ativo' : ''}" data-pag="${num}">${num}</button>`
                        )
                        .join('')}
                    <button type="button" data-pag="next" ${paginaAtual >= totalPaginas ? 'disabled' : ''}>&gt;</button>
                </div>
            `;

            barraPaginacao.querySelector('#gv-select-por-pagina')?.addEventListener('change', (e) => {
                itensPorPagina = Number(e.target.value) || 6;
                paginaAtual = 1;
                aplicarFiltros(false);
            });

            barraPaginacao.querySelectorAll('button[data-pag]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const acao = btn.getAttribute('data-pag');
                    if (acao === 'prev' && paginaAtual > 1) paginaAtual--;
                    else if (acao === 'next' && paginaAtual < totalPaginas) paginaAtual++;
                    else if (!Number.isNaN(Number(acao))) paginaAtual = Number(acao);
                    aplicarFiltros(false);
                });
            });
        }

        function aplicarFiltros(resetarPagina = true) {
            if (resetarPagina) paginaAtual = 1;

            const termoBusca = inputBusca.value.toLowerCase().trim();
            const statusVal = selectStatus.value;
            const areaVal = selectArea.value;
            const contratoVal = selectContrato.value;
            const localVal = selectLocalizacao.value;

            const dadosFiltrados = dadosVagasOriginais.filter(item => {
                const matchBusca =
                    !termoBusca ||
                    item.vaga.toLowerCase().includes(termoBusca) ||
                    item.area.toLowerCase().includes(termoBusca) ||
                    item.localizacao.toLowerCase().includes(termoBusca) ||
                    item.recrutadorNome.toLowerCase().includes(termoBusca);

                const matchStatus = !statusVal || item.status === statusVal;
                const matchArea = !areaVal || item.area === areaVal;
                const matchContrato = !contratoVal || item.contrato === contratoVal;
                const matchLocal = !localVal || item.localizacao === localVal;

                return matchBusca && matchStatus && matchArea && matchContrato && matchLocal;
            });

            const totalItens = dadosFiltrados.length;
            const totalPaginas = Math.max(1, Math.ceil(totalItens / itensPorPagina));
            if (paginaAtual > totalPaginas) paginaAtual = totalPaginas;

            const inicio = (paginaAtual - 1) * itensPorPagina;
            const fim = inicio + itensPorPagina;
            const paginadas = dadosFiltrados.slice(inicio, fim);

            if (tabelaInstancia) {
                tabelaInstancia.atualizar(paginadas);
                vincularEventosLinhas(paginadas);
            }
            renderizarPaginacao(totalItens, totalPaginas, inicio, fim);
        }

        async function buscarVagasAlternativas(headers, unidadesList, recrutadoresList) {
            const rotasCandidatas = [
                '/vagas/empresa',
                '/vagas/recrutador',
                '/vagas/todas',
                '/minhas-vagas'
            ];

            if (idEmpresaLogada != null) {
                rotasCandidatas.unshift(
                    `/empresas/${idEmpresaLogada}/vagas`,
                    `/vagas?id_empresa=${idEmpresaLogada}`
                );
            }

            for (const u of unidadesList) {
                const idUn = u.id_unidade ?? u.id;
                if (idUn != null) {
                    rotasCandidatas.push(`/unidades/${idUn}/vagas`, `/vagas/unidade/${idUn}`);
                }
            }

            for (const r of recrutadoresList) {
                const idRec = r.id_recrutador ?? r.id;
                if (idRec != null) {
                    rotasCandidatas.push(`/recrutadores/${idRec}/vagas`, `/vagas/recrutador/${idRec}`);
                }
            }

            const acumuladas = [];
            const vistas = new Set();

            for (const url of rotasCandidatas) {
                try {
                    const resp = await fetch(url, { headers });
                    if (!resp.ok) continue;
                    const lista = extrairListaApi(await resp.json());
                    lista.forEach(item => {
                        const chave = JSON.stringify([
                            item.id_vaga ?? item.id ?? '',
                            item.titulo_vaga ?? item.titulo ?? item.vaga ?? '',
                            item.id_unidade ?? '',
                            item.id_recrutador ?? ''
                        ]);
                        if (!vistas.has(chave)) {
                            vistas.add(chave);
                            acumuladas.push(item);
                        }
                    });
                } catch {
                    // Continua tentando outras rotas
                }
            }

            return acumuladas;
        }

        async function carregarVagasDaEmpresa() {
            const token = obterTokenSessao();
            const headers = token ? { Authorization: `Bearer ${token}` } : {};

            try {
                const [respVagas, respUnidades, respRecrutadores] = await Promise.all([
                    fetch('/vagas', { headers }).catch(() => null),
                    fetch('/unidades', { headers }).catch(() => null),
                    fetch('/recrutadores', { headers }).catch(() => null)
                ]);

                const listaUnidades = respUnidades && respUnidades.ok ? extrairListaApi(await respUnidades.json()) : [];
                const listaRecrutadores = respRecrutadores && respRecrutadores.ok ? extrairListaApi(await respRecrutadores.json()) : [];

                if (idEmpresaLogada == null) {
                    idEmpresaLogada =
                        listaUnidades.find(u => u.id_empresa != null)?.id_empresa ??
                        listaRecrutadores.find(r => r.id_empresa != null)?.id_empresa ??
                        null;
                }

                let listaVagas = [];
                let mensagemBloqueio = '';

                if (respVagas && respVagas.ok) {
                    listaVagas = extrairListaApi(await respVagas.json());
                } else {
                    if (respVagas) {
                        const erroBody = await respVagas.json().catch(() => ({}));
                        mensagemBloqueio = erroBody?.erro || `Erro ao carregar vagas (HTTP ${respVagas.status}).`;
                    }
                    listaVagas = await buscarVagasAlternativas(headers, listaUnidades, listaRecrutadores);
                }

                const unidadesDaEmpresa = new Set();
                const recrutadoresDaEmpresa = new Set();
                const mapaRecrutadores = new Map();

                listaRecrutadores.forEach(r => {
                    const idRec = r.id_recrutador ?? r.id;
                    if (idRec != null) {
                        mapaRecrutadores.set(String(idRec), r.nome || r.nome_recrutador || 'Recrutador');
                    }
                    if ((idEmpresaLogada == null || String(r.id_empresa) === String(idEmpresaLogada)) && idRec != null) {
                        recrutadoresDaEmpresa.add(String(idRec));
                    }
                });

                listaUnidades.forEach(u => {
                    const idUn = u.id_unidade ?? u.id;
                    if ((idEmpresaLogada == null || String(u.id_empresa) === String(idEmpresaLogada)) && idUn != null) {
                        unidadesDaEmpresa.add(String(idUn));
                    }
                });

                const normalizadas = listaVagas.map(v => {
                    const norm = normalizarVagaEmpresa(v, nomeEmpresaLogada);
                    if (norm.idRecrutador != null && mapaRecrutadores.has(String(norm.idRecrutador))) {
                        norm.recrutadorNome = mapaRecrutadores.get(String(norm.idRecrutador));
                    }
                    return norm;
                });

                const temRelacaoEmpresa =
                    unidadesDaEmpresa.size > 0 ||
                    recrutadoresDaEmpresa.size > 0 ||
                    (idEmpresaLogada != null && normalizadas.some(v => v.idEmpresa != null));

                dadosVagasOriginais = temRelacaoEmpresa
                    ? normalizadas.filter(v => {
                        if (idEmpresaLogada != null && v.idEmpresa != null && String(v.idEmpresa) === String(idEmpresaLogada)) return true;
                        if (v.idUnidade != null && unidadesDaEmpresa.has(String(v.idUnidade))) return true;
                        if (v.idRecrutador != null && recrutadoresDaEmpresa.has(String(v.idRecrutador))) return true;
                        return false;
                    })
                    : normalizadas;

                erroCarregamento = dadosVagasOriginais.length === 0 ? mensagemBloqueio : '';
            } catch (err) {
                dadosVagasOriginais = [];
                erroCarregamento = err?.message || 'Não foi possível carregar as vagas da empresa.';
            }

            carregandoVagas = false;
            atualizarOpcoesFiltros();
            atualizarCards();
            aplicarFiltros(true);
        }

        inputBusca.addEventListener('input', () => aplicarFiltros(true));
        selectStatus.addEventListener('change', () => aplicarFiltros(true));
        selectArea.addEventListener('change', () => aplicarFiltros(true));
        selectContrato.addEventListener('change', () => aplicarFiltros(true));
        selectLocalizacao.addEventListener('change', () => aplicarFiltros(true));

        btnLimpar.addEventListener('click', () => {
            inputBusca.value = '';
            selectStatus.value = '';
            selectArea.value = '';
            selectContrato.value = '';
            selectLocalizacao.value = '';
            aplicarFiltros(true);
        });

        aplicarFiltros(true);
        carregarVagasDaEmpresa();
    }, 0);

    containerPagina.appendChild(conteudoPrincipal);

    return containerPagina;
}