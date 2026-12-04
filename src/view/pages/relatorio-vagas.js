import { criarSidebar } from '../components/sidebar.js';
import { criarTabela, criarBotaoMenu } from '../components/table.js';

function obterUsuarioStorage() {
    try {
        const bruto =
            localStorage.getItem('usuarioLogado') ||
            localStorage.getItem('usuario');
        return bruto ? JSON.parse(bruto) : null;
    } catch {
        return null;
    }
}

function formatarDataBr(valorData) {
    if (!valorData) return '-';
    const str = String(valorData);
    const soData = str.includes('T') ? str.split('T')[0] : str.slice(0, 10);
    const partes = soData.split('-');
    if (partes.length === 3) {
        return `${partes[2]}/${partes[1]}/${partes[0]}`;
    }
    return str;
}

function normalizarTexto(valor) {
    return String(valor ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
}

function normalizarVaga(vaga) {
    const rawData = vaga.created_at || vaga.data_abertura || vaga.dataCriacao || '';
    const dataIso = String(rawData).includes('T')
        ? String(rawData).split('T')[0]
        : String(rawData).slice(0, 10);

    const cidadeEstado = [
        vaga.unidade?.endereco?.cidade || vaga.cidade,
        vaga.unidade?.endereco?.estado || vaga.estado
    ]
        .filter(Boolean)
        .join(', ');

    return {
        id: vaga.id ?? vaga.id_vaga,
        cargo: vaga.titulo || vaga.cargo || 'Sem título',
        recrutador:
            vaga.recrutador?.nome ||
            vaga.recrutador_nome ||
            vaga.recrutador ||
            'Não informado',
        area: vaga.area || 'Geral',
        candidatos: vaga.total_candidatos ?? vaga.candidatos ?? 0,
        contratados: vaga.total_contratados ?? vaga.contratados ?? 0,
        status: vaga.status_vaga || vaga.status || 'Em andamento',
        dataCriacao: formatarDataBr(rawData),
        dataIso,
        tipo: vaga.tipo_contrato || vaga.tipo || 'CLT',
        localizacao:
            vaga.modalidade === 'Remoto'
                ? 'Remoto'
                : (cidadeEstado || vaga.localizacao || vaga.modalidade || '-')
    };
}

function exportarCsv(nomeArquivo, cabecalhos, linhas) {
    const escapar = (valor) => {
        const texto = String(valor ?? '').replace(/"/g, '""');
        return `"${texto}"`;
    };

    const conteudoCsv = [
        cabecalhos.map(escapar).join(';'),
        ...linhas.map((linha) => linha.map(escapar).join(';'))
    ].join('\r\n');

    const blob = new Blob(['\uFEFF' + conteudoCsv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = nomeArquivo;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

function exportarPdfImpressao(titulo, subtitulo, cabecalhos, linhas) {
    const janela = window.open('', '_blank', 'width=960,height=700');
    if (!janela) return;

    const linhasHtml = linhas
        .map((linha) => `<tr>${linha.map((cel) => `<td>${cel ?? ''}</td>`).join('')}</tr>`)
        .join('');

    janela.document.write(`
        <!DOCTYPE html>
        <html lang="pt-BR">
        <head>
            <meta charset="UTF-8" />
            <title>${titulo}</title>
            <style>
                body { font-family: 'Inter', Arial, sans-serif; color: #0f172a; padding: 24px; }
                h1 { font-size: 20px; margin: 0 0 4px; }
                p { font-size: 13px; color: #64748b; margin: 0 0 18px; }
                table { width: 100%; border-collapse: collapse; font-size: 12px; }
                th, td { border: 1px solid #e2e8f0; padding: 8px 10px; text-align: left; }
                th { background-color: #f8fafc; font-weight: 700; color: #334155; }
                tr:nth-child(even) td { background-color: #fcfdfe; }
            </style>
        </head>
        <body>
            <h1>${titulo}</h1>
            <p>${subtitulo} • Emitido em ${new Date().toLocaleDateString('pt-BR')}</p>
            <table>
                <thead><tr>${cabecalhos.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
                <tbody>${linhasHtml}</tbody>
            </table>
        </body>
        </html>
    `);
    janela.document.close();
    janela.focus();
    janela.print();
}

export function renderRelatorioVagas() {
    const usuario = obterUsuarioStorage();
    const perfilSidebar = usuario?.perfil_usuario === 'Recrutador' ? 'Recrutador' : 'Empresa';
    const nomeSidebar =
        usuario?.empresa?.nome_fantasia ||
        usuario?.empresa?.razao_social ||
        usuario?.nome ||
        'Twelse LTDA';

    const wrapper = document.createElement('div');
    wrapper.className = 'pagina-relatorio-vagas-wrapper';

    wrapper.appendChild(criarSidebar(perfilSidebar, nomeSidebar));

    const main = document.createElement('main');
    main.className = 'conteudo-principal';

    main.innerHTML = `
        <header class="cabecalho-pagina-padrao">
            <h1 class="titulo-pagina">Relatórios de vagas</h1>
            <p class="subtitulo-pagina">Acompanhe o desempenho das vagas da sua empresa.</p>
        </header>

        <div class="layout-relatorio-vagas-grid">
            <!-- Coluna Esquerda: Filtros do relatório -->
            <aside class="card-filtro-relatorio">
                <div class="filtro-cabecalho">
                    <div class="filtro-topo-linha">
                        <h2>Filtros do relatório</h2>
                        <button type="button" class="btn-limpar-tudo-topo" id="btn-limpar-filtros-vagas">Limpar tudo</button>
                    </div>
                </div>

                <form id="form-filtro-vagas" class="form-filtro-relatorio">
                    <div class="campo-filtro">
                        <label>Período de criação</label>
                        <div class="linha-datas-filtro">
                            <input type="date" id="filtro-vaga-data-inicio" class="input-filtro" />
                            <span>até</span>
                            <input type="date" id="filtro-vaga-data-fim" class="input-filtro" />
                        </div>
                    </div>

                    <div class="campo-filtro">
                        <label for="filtro-status-vaga">Status da vaga</label>
                        <select id="filtro-status-vaga" class="select-filtro-relatorio">
                            <option value="">Todos</option>
                            <option value="Em andamento">Em andamento</option>
                            <option value="Concluída">Concluída</option>
                            <option value="Pausada">Pausada</option>
                            <option value="Cancelada">Cancelada</option>
                        </select>
                    </div>

                    <div class="campo-filtro">
                        <label for="filtro-area-vaga">Área</label>
                        <select id="filtro-area-vaga" class="select-filtro-relatorio">
                            <option value="">Todas</option>
                            <option value="TI">TI</option>
                            <option value="Dados">Dados</option>
                            <option value="Recursos Humanos">Recursos Humanos</option>
                            <option value="Suporte">Suporte</option>
                            <option value="Design">Design</option>
                            <option value="Vendas">Vendas</option>
                            <option value="Marketing">Marketing</option>
                            <option value="Administrativo">Administrativo</option>
                            <option value="Financeiro">Financeiro</option>
                            <option value="Comercial">Comercial</option>
                        </select>
                    </div>

                    <div class="campo-filtro">
                        <label for="filtro-recrutador-vaga">Recrutador</label>
                        <select id="filtro-recrutador-vaga" class="select-filtro-relatorio">
                            <option value="">Todos</option>
                        </select>
                    </div>

                    <div class="campo-filtro">
                        <label for="filtro-tipo-vaga">Tipo de vaga</label>
                        <select id="filtro-tipo-vaga" class="select-filtro-relatorio">
                            <option value="">Todos</option>
                            <option value="CLT">CLT</option>
                            <option value="PJ">PJ</option>
                            <option value="Estágio">Estágio</option>
                        </select>
                    </div>

                    <div class="campo-filtro">
                        <label for="filtro-localizacao-vaga">Localização</label>
                        <select id="filtro-localizacao-vaga" class="select-filtro-relatorio">
                            <option value="">Todas</option>
                            <option value="Sorocaba, SP">Sorocaba, SP</option>
                            <option value="São Paulo, SP">São Paulo, SP</option>
                            <option value="Remoto">Remoto</option>
                        </select>
                    </div>

                    <div class="campo-filtro">
                        <label for="filtro-palavra-chave-vaga">Palavra-chave</label>
                        <input
                            type="text"
                            id="filtro-palavra-chave-vaga"
                            class="input-filtro"
                            placeholder="Título da vaga ou área..."
                        />
                    </div>

                    <button type="submit" class="btn-aplicar-filtro">Aplicar filtros</button>
                </form>
            </aside>

            <!-- Coluna Direita: Resultados do relatório -->
            <section class="coluna-resultados-relatorio">
                <div class="barra-topo-resultados">
                    <div class="info-resultados-titulo">
                        <h2>Resultados do relatório</h2>
                        <span id="contador-vagas">(Carregando...)</span>
                        <span id="indicador-filtros-vagas" style="color:#1d4ed8;font-weight:500;"></span>
                    </div>

                    <div class="acoes-topo-resultados">
                        <input
                            type="search"
                            id="busca-rapida-vaga"
                            class="input-busca-tabela"
                            placeholder="Buscar vaga, recrutador, área..."
                        />

                        <div class="dropdown-baixar-relatorio">
                            <button type="button" class="btn-baixar-relatorio" id="btn-baixar-relatorio-vagas">
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                                    <polyline points="7 10 12 15 17 10"/>
                                    <line x1="12" y1="15" x2="12" y2="3"/>
                                </svg>
                                <span>Baixar relatório</span>
                            </button>
                            <div class="menu-baixar-relatorio" id="menu-baixar-vagas">
                                <button type="button" data-formato="csv">Baixar CSV (Excel)</button>
                                <button type="button" data-formato="pdf">Salvar em PDF</button>
                            </div>
                        </div>
                    </div>
                </div>

                <div id="container-tabela-vagas"></div>
                <div id="estado-vazio-vagas" style="display:none;text-align:center;padding:28px 16px;color:#64748b;font-size:0.85rem;">
                    <p id="mensagem-vazio-vagas" style="margin:0 0 10px;">Nenhuma vaga encontrada com os filtros selecionados.</p>
                    <button type="button" id="btn-resetar-vazio-vagas" style="background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;border-radius:6px;padding:6px 14px;font-size:0.78rem;font-weight:600;cursor:pointer;">
                        Limpar filtros
                    </button>
                </div>
            </section>
        </div>
    `;

    wrapper.appendChild(main);

    let dadosVagas = [];
    let registrosAtuais = [];

    const paginacaoEl = document.createElement('div');
    paginacaoEl.className = 'paginacao-tabela-relatorio';
    paginacaoEl.innerHTML = `
        <button type="button" class="btn-pag-relatorio" disabled>&lt;</button>
        <button type="button" class="btn-pag-relatorio ativa">1</button>
        <span class="texto-pag-relatorio">de 1</span>
        <button type="button" class="btn-pag-relatorio" disabled>&gt;</button>
    `;

    const colunasTabela = [
        {
            chave: 'cargo',
            titulo: 'Cargo',
            render: (valor) => {
                const strong = document.createElement('strong');
                strong.className = 'texto-cargo-vaga';
                strong.textContent = valor;
                return strong;
            }
        },
        { chave: 'recrutador', titulo: 'Recrutador' },
        { chave: 'area', titulo: 'Área' },
        { chave: 'candidatos', titulo: 'Candidatos', alinhamento: 'centro' },
        { chave: 'contratados', titulo: 'Contratados', alinhamento: 'centro' },
        {
            chave: 'status',
            titulo: 'Status',
            alinhamento: 'centro',
            render: (valor) => {
                const mapaClasse = {
                    'Em andamento': 'andamento',
                    'Concluída': 'concluida',
                    'Pausada': 'pausada',
                    'Cancelada': 'cancelada'
                };
                const badge = document.createElement('span');
                badge.className = `badge-status-vaga ${mapaClasse[valor] || 'andamento'}`;
                badge.textContent = valor;
                return badge;
            }
        },
        { chave: 'dataCriacao', titulo: 'Data de criação', alinhamento: 'centro' },
        {
            chave: 'id',
            titulo: 'Ações',
            alinhamento: 'centro',
            render: (_, item) => criarBotaoMenu(() => {
                console.log('Ações da vaga:', item.cargo);
            })
        }
    ];

    const containerTabelaEl = main.querySelector('#container-tabela-vagas');

    let tabela = criarTabela(colunasTabela, registrosAtuais, {
        container: containerTabelaEl,
        variante: 'limpa',
        acoes: false,
        rodape: {
            esquerda: 'Total de registros: 0',
            direita: paginacaoEl
        }
    });

    const contadorEl = main.querySelector('#contador-vagas');
    const indicadorFiltrosEl = main.querySelector('#indicador-filtros-vagas');
    const estadoVazioEl = main.querySelector('#estado-vazio-vagas');
    const mensagemVazioEl = main.querySelector('#mensagem-vazio-vagas');
    const formFiltro = main.querySelector('#form-filtro-vagas');
    const buscaRapidaInput = main.querySelector('#busca-rapida-vaga');

    const inputDataInicio = main.querySelector('#filtro-vaga-data-inicio');
    const inputDataFim = main.querySelector('#filtro-vaga-data-fim');
    const selectStatus = main.querySelector('#filtro-status-vaga');
    const selectArea = main.querySelector('#filtro-area-vaga');
    const selectRecrutador = main.querySelector('#filtro-recrutador-vaga');
    const selectTipo = main.querySelector('#filtro-tipo-vaga');
    const selectLocalizacao = main.querySelector('#filtro-localizacao-vaga');

    function preencherRecrutadoresFiltro(lista) {
        const recrutadoresUnicos = [...new Set(
            lista.map((v) => v.recrutador).filter((nome) => nome && nome !== 'Não informado')
        )];

        selectRecrutador.innerHTML = '<option value="">Todos</option>';
        recrutadoresUnicos.forEach((nome) => {
            const option = document.createElement('option');
            option.value = nome;
            option.textContent = nome;
            selectRecrutador.appendChild(option);
        });
    }

    function atualizarTabelaComDados(lista, qtdFiltrosAtivos, mensagemVaziaCustomizada = '') {
        registrosAtuais = lista;
        const rotulo = lista.length === 1 ? 'vaga encontrada' : 'vagas encontradas';
        contadorEl.textContent = `(${lista.length} ${rotulo})`;
        indicadorFiltrosEl.textContent = qtdFiltrosAtivos > 0 ? `• ${qtdFiltrosAtivos} filtro(s) ativo(s)` : '';

        const semResultados = lista.length === 0;
        if (mensagemVaziaCustomizada) {
            mensagemVazioEl.textContent = mensagemVaziaCustomizada;
        } else {
            mensagemVazioEl.textContent = 'Nenhuma vaga encontrada com os filtros selecionados.';
        }

        estadoVazioEl.style.display = semResultados ? 'block' : 'none';
        containerTabelaEl.style.display = semResultados ? 'none' : 'block';

        tabela.destruir();
        tabela = criarTabela(colunasTabela, lista, {
            container: containerTabelaEl,
            variante: 'limpa',
            acoes: false,
            rodape: {
                esquerda: `Total de registros: ${lista.length}`,
                direita: paginacaoEl
            }
        });
    }

    function aplicarFiltros() {
        const dataInicio = inputDataInicio.value;
        const dataFim = inputDataFim.value;
        const status = selectStatus.value;
        const area = selectArea.value;
        const recrutador = selectRecrutador.value;
        const tipo = selectTipo.value;
        const localizacao = selectLocalizacao.value;
        const palavraChave = normalizarTexto(main.querySelector('#filtro-palavra-chave-vaga')?.value);
        const buscaRapida = normalizarTexto(buscaRapidaInput.value);

        const qtdFiltrosAtivos = [dataInicio, dataFim, status, area, recrutador, tipo, localizacao, palavraChave, buscaRapida]
            .filter(Boolean).length;

        const filtrados = dadosVagas.filter((item) => {
            if (status && item.status !== status) return false;
            if (area && normalizarTexto(item.area) !== normalizarTexto(area)) return false;
            if (recrutador && normalizarTexto(item.recrutador) !== normalizarTexto(recrutador)) return false;
            if (tipo && normalizarTexto(item.tipo) !== normalizarTexto(tipo)) return false;
            if (localizacao && normalizarTexto(item.localizacao) !== normalizarTexto(localizacao)) return false;
            if (dataInicio && item.dataIso < dataInicio) return false;
            if (dataFim && item.dataIso > dataFim) return false;

            if (
                palavraChave &&
                !normalizarTexto(item.cargo).includes(palavraChave) &&
                !normalizarTexto(item.area).includes(palavraChave)
            ) {
                return false;
            }

            if (buscaRapida) {
                const matchCargo = normalizarTexto(item.cargo).includes(buscaRapida);
                const matchRecrutador = normalizarTexto(item.recrutador).includes(buscaRapida);
                const matchArea = normalizarTexto(item.area).includes(buscaRapida);
                const matchTipo = normalizarTexto(item.tipo).includes(buscaRapida);
                const matchLocal = normalizarTexto(item.localizacao).includes(buscaRapida);
                if (!matchCargo && !matchRecrutador && !matchArea && !matchTipo && !matchLocal) return false;
            }

            return true;
        });

        atualizarTabelaComDados(filtrados, qtdFiltrosAtivos);
    }

    function limparTodosFiltros() {
        formFiltro.reset();
        buscaRapidaInput.value = '';
        aplicarFiltros();
    }

    async function carregarVagasRelatorioSupabase() {
        const token = localStorage.getItem('token');
        if (!token) {
            dadosVagas = [];
            atualizarTabelaComDados([], 0, 'Faça login para visualizar os relatórios de vagas do seu perfil.');
            return;
        }

        try {
            const response = await fetch('http://localhost:3000/vagas/relatorio', {
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                }
            });

            const dados = await response.json().catch(() => ({}));

            if (!response.ok) {
                dadosVagas = [];
                atualizarTabelaComDados(
                    [],
                    0,
                    dados.mensagem || dados.erro || 'Não foi possível carregar o relatório para este usuário.'
                );
                return;
            }

            const listaBruta = Array.isArray(dados)
                ? dados
                : (dados.vagas || dados.data || dados.rows || []);

            dadosVagas = listaBruta.map(normalizarVaga);
            preencherRecrutadoresFiltro(dadosVagas);
            aplicarFiltros();
        } catch (erro) {
            console.error('Erro ao carregar relatório de vagas do Supabase:', erro);
            dadosVagas = [];
            atualizarTabelaComDados([], 0, 'Erro ao conectar com o servidor.');
        }
    }

    const btnBaixar = main.querySelector('#btn-baixar-relatorio-vagas');
    const menuBaixar = main.querySelector('#menu-baixar-vagas');

    btnBaixar.addEventListener('click', (e) => {
        e.stopPropagation();
        menuBaixar.classList.toggle('aberto');
    });

    document.addEventListener('click', () => {
        menuBaixar.classList.remove('aberto');
    });

    menuBaixar.addEventListener('click', (e) => {
        const botaoFormato = e.target.closest('button[data-formato]');
        if (!botaoFormato) return;

        const cabecalhos = ['Cargo', 'Recrutador', 'Área', 'Tipo', 'Localização', 'Candidatos', 'Contratados', 'Status', 'Data de criação'];
        const linhas = registrosAtuais.map((v) => [
            v.cargo,
            v.recrutador,
            v.area,
            v.tipo,
            v.localizacao,
            v.candidatos,
            v.contratados,
            v.status,
            v.dataCriacao
        ]);

        if (botaoFormato.dataset.formato === 'csv') {
            exportarCsv('relatorio-vagas.csv', cabecalhos, linhas);
        } else {
            exportarPdfImpressao(
                'Relatório de Vagas — Conecta Talent',
                `Total de registros exportados: ${registrosAtuais.length}`,
                cabecalhos,
                linhas
            );
        }

        menuBaixar.classList.remove('aberto');
    });

    [inputDataInicio, inputDataFim, selectStatus, selectArea, selectRecrutador, selectTipo, selectLocalizacao].forEach((campo) => {
        campo.addEventListener('change', aplicarFiltros);
    });

    formFiltro.addEventListener('submit', (e) => {
        e.preventDefault();
        aplicarFiltros();
    });

    main.querySelector('#btn-limpar-filtros-vagas').addEventListener('click', limparTodosFiltros);
    main.querySelector('#btn-resetar-vazio-vagas').addEventListener('click', limparTodosFiltros);
    buscaRapidaInput.addEventListener('input', aplicarFiltros);

    carregarVagasRelatorioSupabase();

    return wrapper;
}