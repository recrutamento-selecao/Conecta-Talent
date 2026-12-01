import { criarSidebar } from '../components/sidebar.js';
import { criarTabela, criarBotaoMenu } from '../components/table.js';

function normalizarTexto(valor) {
    return String(valor ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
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

export function renderRelatorioRecrutadores() {
    const app = document.getElementById('app');
    app.innerHTML = '';

    const wrapper = document.createElement('div');
    wrapper.className = 'pagina-relatorio-recrutadores-wrapper';

    wrapper.appendChild(criarSidebar('empresa', 'Twelse LTDA'));

    const main = document.createElement('main');
    main.className = 'conteudo-principal';

    main.innerHTML = `
        <header class="cabecalho-pagina-padrao">
            <h1 class="titulo-pagina">Relatórios de Recrutadores</h1>
            <p class="subtitulo-pagina">Acompanhe o desempenho da sua equipe de recrutamento</p>
        </header>

        <div class="layout-relatorio-recrutadores-grid">
            <!-- Coluna Esquerda: Filtros do relatório -->
            <aside class="card-filtro-relatorio">
                <div class="filtro-cabecalho">
                    <div class="filtro-topo-linha">
                        <h2>Filtros do relatório</h2>
                        <button type="button" class="btn-limpar-tudo-topo" id="btn-limpar-filtros-recrutadores">Limpar tudo</button>
                    </div>
                </div>

                <form id="form-filtro-recrutadores" class="form-filtro-relatorio">
                    <div class="campo-filtro">
                        <label>Período de seleção</label>
                        <div class="linha-datas-filtro">
                            <input type="date" id="filtro-data-inicio" class="input-filtro" />
                            <span>até</span>
                            <input type="date" id="filtro-data-fim" class="input-filtro" />
                        </div>
                    </div>

                    <div class="campo-filtro">
                        <label for="filtro-status-recrutador">Status do recrutador</label>
                        <select id="filtro-status-recrutador" class="select-filtro-relatorio">
                            <option value="">Todos</option>
                            <option value="Ativo">Ativo</option>
                            <option value="Inativo">Inativo</option>
                        </select>
                    </div>

                    <div class="campo-filtro">
                        <label for="filtro-area-recrutador">Área</label>
                        <select id="filtro-area-recrutador" class="select-filtro-relatorio">
                            <option value="">Todas</option>
                            <option value="Tecnologia">Tecnologia</option>
                            <option value="Produto">Produto</option>
                            <option value="Comercial">Comercial</option>
                        </select>
                    </div>

                    <div class="campo-filtro">
                        <label for="filtro-localizacao-recrutador">Localização</label>
                        <select id="filtro-localizacao-recrutador" class="select-filtro-relatorio">
                            <option value="">Todas</option>
                            <option value="Sorocaba, SP">Sorocaba, SP</option>
                            <option value="São Paulo, SP">São Paulo, SP</option>
                            <option value="Remoto">Remoto</option>
                        </select>
                    </div>

                    <button type="submit" class="btn-aplicar-filtro">Aplicar filtros</button>
                </form>
            </aside>

            <!-- Coluna Direita: Resultados do relatório (criarTabela) -->
            <section class="coluna-resultados-relatorio">
                <div class="barra-topo-resultados">
                    <div class="info-resultados-titulo">
                        <h2>Resultados do relatório</h2>
                        <span id="contador-recrutadores">(8 recrutadores encontrados)</span>
                        <span id="indicador-filtros-ativos" style="color:#1d4ed8;font-weight:500;"></span>
                    </div>

                    <div class="acoes-topo-resultados">
                        <input
                            type="search"
                            id="busca-rapida-recrutador"
                            class="input-busca-tabela"
                            placeholder="Buscar recrutador..."
                        />

                        <div class="dropdown-baixar-relatorio">
                            <button type="button" class="btn-baixar-relatorio" id="btn-baixar-relatorio-recrutadores">
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                                    <polyline points="7 10 12 15 17 10"/>
                                    <line x1="12" y1="15" x2="12" y2="3"/>
                                </svg>
                                <span>Baixar relatório</span>
                            </button>
                            <div class="menu-baixar-relatorio" id="menu-baixar-recrutadores">
                                <button type="button" data-formato="csv">Baixar CSV (Excel)</button>
                                <button type="button" data-formato="pdf">Salvar em PDF</button>
                            </div>
                        </div>
                    </div>
                </div>

                <div id="container-tabela-recrutadores"></div>
                <div id="estado-vazio-recrutadores" style="display:none;text-align:center;padding:28px 16px;color:#64748b;font-size:0.85rem;">
                    <p style="margin:0 0 10px;">Nenhum recrutador encontrado com os filtros selecionados.</p>
                    <button type="button" id="btn-resetar-vazio-recrutadores" style="background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;border-radius:6px;padding:6px 14px;font-size:0.78rem;font-weight:600;cursor:pointer;">
                        Limpar filtros
                    </button>
                </div>
            </section>
        </div>
    `;

    wrapper.appendChild(main);
    app.appendChild(wrapper);

    const dadosRecrutadores = [
        { id: 1, nome: 'Amanda Ferreira', email: 'amanda.ferreira@empresa.com', vagasCriadas: 8, candidatos: 245, emAndamento: 18, contratados: 12, taxaConversao: '4.9%', status: 'Ativo', ultimaAtividade: 'Há 2 horas', area: 'Tecnologia', localizacao: 'Sorocaba, SP', data: '2026-09-10' },
        { id: 2, nome: 'Rafael Costa', email: 'rafael.costa@empresa.com', vagasCriadas: 6, candidatos: 182, emAndamento: 14, contratados: 8, taxaConversao: '4.4%', status: 'Ativo', ultimaAtividade: 'Há 5 horas', area: 'Produto', localizacao: 'São Paulo, SP', data: '2026-09-08' },
        { id: 3, nome: 'Larissa Souza', email: 'larissa.souza@empresa.com', vagasCriadas: 5, candidatos: 164, emAndamento: 11, contratados: 9, taxaConversao: '5.5%', status: 'Ativo', ultimaAtividade: 'Ontem', area: 'Comercial', localizacao: 'Remoto', data: '2026-09-05' },
        { id: 4, nome: 'Diego Almeida', email: 'diego.almeida@empresa.com', vagasCriadas: 9, candidatos: 312, emAndamento: 22, contratados: 15, taxaConversao: '4.8%', status: 'Ativo', ultimaAtividade: 'Há 1 hora', area: 'Tecnologia', localizacao: 'Sorocaba, SP', data: '2026-09-12' },
        { id: 5, nome: 'Fernanda Lima', email: 'fernanda.lima@empresa.com', vagasCriadas: 4, candidatos: 128, emAndamento: 9, contratados: 5, taxaConversao: '3.9%', status: 'Ativo', ultimaAtividade: 'Há 2 dias', area: 'Produto', localizacao: 'São Paulo, SP', data: '2026-08-29' },
        { id: 6, nome: 'Bruno Mendes', email: 'bruno.mendes@empresa.com', vagasCriadas: 7, candidatos: 219, emAndamento: 16, contratados: 10, taxaConversao: '4.6%', status: 'Ativo', ultimaAtividade: 'Há 3 horas', area: 'Comercial', localizacao: 'Sorocaba, SP', data: '2026-09-02' },
        { id: 7, nome: 'Camila Rocha', email: 'camila.rocha@empresa.com', vagasCriadas: 5, candidatos: 150, emAndamento: 7, contratados: 6, taxaConversao: '4.0%', status: 'Ativo', ultimaAtividade: 'Há 4 dias', area: 'Tecnologia', localizacao: 'Remoto', data: '2026-08-25' },
        { id: 8, nome: 'Thiago Vieira', email: 'thiago.vieira@empresa.com', vagasCriadas: 3, candidatos: 94, emAndamento: 0, contratados: 2, taxaConversao: '2.1%', status: 'Inativo', ultimaAtividade: 'Há 14 dias', area: 'Comercial', localizacao: 'São Paulo, SP', data: '2026-08-10' }
    ];

    let registrosAtuais = [...dadosRecrutadores];

    const paginacaoEl = document.createElement('div');
    paginacaoEl.className = 'paginacao-tabela-relatorio';
    paginacaoEl.innerHTML = `
        <button type="button" class="btn-pag-relatorio" disabled>&lt;</button>
        <button type="button" class="btn-pag-relatorio ativa">1</button>
        <button type="button" class="btn-pag-relatorio" disabled>&gt;</button>
    `;

    const colunasTabela = [
        {
            chave: 'nome',
            titulo: 'Recrutador',
            render: (valor, item) => {
                const box = document.createElement('div');
                box.className = 'celula-recrutador';

                const strong = document.createElement('strong');
                strong.textContent = valor;

                const span = document.createElement('span');
                span.textContent = item.email;

                box.append(strong, span);
                return box;
            }
        },
        { chave: 'vagasCriadas', titulo: 'Vagas criadas', alinhamento: 'centro' },
        { chave: 'candidatos', titulo: 'Candidatos', alinhamento: 'centro' },
        { chave: 'emAndamento', titulo: 'Em andamento', alinhamento: 'centro' },
        { chave: 'contratados', titulo: 'Contratados', alinhamento: 'centro' },
        { chave: 'taxaConversao', titulo: 'Taxa de conversão', alinhamento: 'centro' },
        {
            chave: 'status',
            titulo: 'Status',
            alinhamento: 'centro',
            render: (valor) => {
                const badge = document.createElement('span');
                badge.className = `badge-status-recrutador ${valor === 'Ativo' ? 'ativo' : 'inativo'}`;
                badge.textContent = valor;
                return badge;
            }
        },
        { chave: 'ultimaAtividade', titulo: 'Última atividade' },
        {
            chave: 'id',
            titulo: 'Ações',
            alinhamento: 'centro',
            render: (_, item) => criarBotaoMenu(() => {
                console.log('Ações do recrutador:', item.nome);
            })
        }
    ];

    let tabela = criarTabela(colunasTabela, registrosAtuais, {
        container: 'container-tabela-recrutadores',
        variante: 'limpa',
        acoes: false,
        rodape: {
            esquerda: `Total de registros: ${registrosAtuais.length}`,
            direita: paginacaoEl
        }
    });

    const contadorEl = document.getElementById('contador-recrutadores');
    const indicadorFiltrosEl = document.getElementById('indicador-filtros-ativos');
    const estadoVazioEl = document.getElementById('estado-vazio-recrutadores');
    const containerTabelaEl = document.getElementById('container-tabela-recrutadores');
    const formFiltro = document.getElementById('form-filtro-recrutadores');
    const buscaRapidaInput = document.getElementById('busca-rapida-recrutador');

    const inputDataInicio = document.getElementById('filtro-data-inicio');
    const inputDataFim = document.getElementById('filtro-data-fim');
    const selectStatus = document.getElementById('filtro-status-recrutador');
    const selectArea = document.getElementById('filtro-area-recrutador');
    const selectLocalizacao = document.getElementById('filtro-localizacao-recrutador');

    function atualizarTabelaComDados(lista, qtdFiltrosAtivos) {
        registrosAtuais = lista;
        const rotulo = lista.length === 1 ? 'recrutador encontrado' : 'recrutadores encontrados';
        contadorEl.textContent = `(${lista.length} ${rotulo})`;
        indicadorFiltrosEl.textContent = qtdFiltrosAtivos > 0 ? `• ${qtdFiltrosAtivos} filtro(s) ativo(s)` : '';

        const semResultados = lista.length === 0;
        estadoVazioEl.style.display = semResultados ? 'block' : 'none';
        containerTabelaEl.style.display = semResultados ? 'none' : 'block';

        tabela.destruir();
        tabela = criarTabela(colunasTabela, lista, {
            container: 'container-tabela-recrutadores',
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
        const localizacao = selectLocalizacao.value;
        const nomeFiltro = normalizarTexto(document.getElementById('filtro-nome-recrutador')?.value);
        const buscaRapida = normalizarTexto(buscaRapidaInput.value);

        const qtdFiltrosAtivos = [dataInicio, dataFim, status, area, localizacao, nomeFiltro, buscaRapida]
            .filter(Boolean).length;

        const filtrados = dadosRecrutadores.filter((item) => {
            if (status && item.status !== status) return false;
            if (area && normalizarTexto(item.area) !== normalizarTexto(area)) return false;
            if (localizacao && normalizarTexto(item.localizacao) !== normalizarTexto(localizacao)) return false;
            if (dataInicio && item.data < dataInicio) return false;
            if (dataFim && item.data > dataFim) return false;

            if (nomeFiltro && !normalizarTexto(item.nome).includes(nomeFiltro)) return false;

            if (buscaRapida) {
                const matchNome = normalizarTexto(item.nome).includes(buscaRapida);
                const matchEmail = normalizarTexto(item.email).includes(buscaRapida);
                const matchArea = normalizarTexto(item.area).includes(buscaRapida);
                const matchLocal = normalizarTexto(item.localizacao).includes(buscaRapida);
                if (!matchNome && !matchEmail && !matchArea && !matchLocal) return false;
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

    const btnBaixar = document.getElementById('btn-baixar-relatorio-recrutadores');
    const menuBaixar = document.getElementById('menu-baixar-recrutadores');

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

        const cabecalhos = ['Recrutador', 'E-mail', 'Área', 'Localização', 'Vagas criadas', 'Candidatos', 'Em andamento', 'Contratados', 'Taxa de conversão', 'Status', 'Última atividade'];
        const linhas = registrosAtuais.map((r) => [
            r.nome,
            r.email,
            r.area,
            r.localizacao,
            r.vagasCriadas,
            r.candidatos,
            r.emAndamento,
            r.contratados,
            r.taxaConversao,
            r.status,
            r.ultimaAtividade
        ]);

        if (botaoFormato.dataset.formato === 'csv') {
            exportarCsv('relatorio-recrutadores.csv', cabecalhos, linhas);
        } else {
            exportarPdfImpressao(
                'Relatório de Recrutadores — Conecta Talent',
                `Total de registros exportados: ${registrosAtuais.length}`,
                cabecalhos,
                linhas
            );
        }

        menuBaixar.classList.remove('aberto');
    });

    [inputDataInicio, inputDataFim, selectStatus, selectArea, selectLocalizacao].forEach((campo) => {
        campo.addEventListener('change', aplicarFiltros);
    });

    formFiltro.addEventListener('submit', (e) => {
        e.preventDefault();
        aplicarFiltros();
    });

    document.getElementById('btn-limpar-filtros-recrutadores').addEventListener('click', limparTodosFiltros);
    document.getElementById('btn-resetar-vazio-recrutadores').addEventListener('click', limparTodosFiltros);
    buscaRapidaInput.addEventListener('input', aplicarFiltros);

    return wrapper;
}