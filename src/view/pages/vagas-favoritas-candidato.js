import {nomeUsuario,escapar} from '../utils/painelDados.js';
import {mostrarMensagem} from '../utils/modais.js';
import { criarSidebar } from '../components/sidebar.js';
import {
    mapearVagas,
    alternarFavoritoVaga,
    obterIdsVagasFavoritadas
} from './candidato-vagas.js';

const ESTILOS_VAGAS_FAVORITAS = `
    .page-vagas-favoritas-candidato .fav-candidato-page {
        display: flex;
        flex-direction: column;
        gap: 20px;
    }

    .page-vagas-favoritas-candidato .fav-cabecalho {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
        margin-bottom: 0;
    }

    .page-vagas-favoritas-candidato .fav-titulo {
        margin: 0;
        font-size: 28px;
        font-weight: 700;
        color: #0f172a;
        letter-spacing: -0.02em;
        line-height: 1.2;
    }

    .page-vagas-favoritas-candidato .fav-subtitulo {
        margin: 6px 0 0;
        font-size: 14px;
        color: #64748b;
    }

    .page-vagas-favoritas-candidato .fav-filtros-card,
    .page-vagas-favoritas-candidato .fav-tabela-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 14px;
        box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
    }

    .page-vagas-favoritas-candidato .fav-filtros-card {
        padding: 14px 16px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
    }

    .page-vagas-favoritas-candidato .fav-busca-box {
        position: relative;
        flex: 1;
        min-width: 240px;
    }

    .page-vagas-favoritas-candidato .fav-busca-icone {
        position: absolute;
        left: 12px;
        top: 50%;
        transform: translateY(-50%);
        color: #64748b;
        font-size: 13px;
        pointer-events: none;
        line-height: 1;
    }

    .page-vagas-favoritas-candidato .fav-input-busca,
    .page-vagas-favoritas-candidato .fav-select {
        border: 1px solid #cbd5e1;
        border-radius: 10px;
        background: #ffffff;
        color: #0f172a;
        font-size: 13.5px;
        transition: border-color 0.16s ease, box-shadow 0.16s ease;
    }

    .page-vagas-favoritas-candidato .fav-input-busca {
        width: 100%;
        padding: 9px 14px;
        box-sizing: border-box;
    }

    .page-vagas-favoritas-candidato .fav-select {
        padding: 9px 12px;
        min-width: 165px;
        cursor: pointer;
    }

    .page-vagas-favoritas-candidato .fav-input-busca:focus,
    .page-vagas-favoritas-candidato .fav-select:focus {
        outline: none;
        border-color: #1d4ed8;
        box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.14);
    }

    .page-vagas-favoritas-candidato .fav-btn-limpar {
        background: #ffffff;
        border: 1px solid #cbd5e1;
        color: #334155;
        font-size: 13.5px;
        font-weight: 600;
        padding: 9px 14px;
        border-radius: 10px;
        cursor: pointer;
        white-space: nowrap;
        transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
    }

    .page-vagas-favoritas-candidato .fav-btn-limpar:hover {
        background: #f8fafc;
        border-color: #94a3b8;
        color: #0f172a;
    }

    .page-vagas-favoritas-candidato .fav-tabela-responsiva {
        width: 100%;
        overflow-x: auto;
    }

    .page-vagas-favoritas-candidato .fav-tabela {
        width: 100%;
        border-collapse: separate;
        border-spacing: 0;
    }

    .page-vagas-favoritas-candidato .fav-tabela thead th {
        background: #f8fafc;
        color: #475569;
        font-size: 12px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        padding: 13px 16px;
        border-bottom: 1px solid #e2e8f0;
        text-align: left;
        white-space: nowrap;
    }

    .page-vagas-favoritas-candidato .fav-tabela thead th:first-child {
        border-top-left-radius: 14px;
    }

    .page-vagas-favoritas-candidato .fav-tabela thead th:last-child {
        border-top-right-radius: 14px;
    }

    .page-vagas-favoritas-candidato .fav-tabela tbody td {
        padding: 14px 16px;
        border-bottom: 1px solid #f1f5f9;
        color: #334155;
        font-size: 13.5px;
        vertical-align: middle;
    }

    .page-vagas-favoritas-candidato .fav-tabela tbody tr {
        transition: background-color 0.15s ease;
    }

    .page-vagas-favoritas-candidato .fav-tabela tbody tr:hover {
        background: #f8fafc;
    }

    .page-vagas-favoritas-candidato .col-check {
        width: 44px;
        text-align: center !important;
    }

    .page-vagas-favoritas-candidato .text-right {
        text-align: right !important;
    }

    .page-vagas-favoritas-candidato .fav-vaga-cell {
        display: flex;
        align-items: center;
        gap: 12px;
    }

    .page-vagas-favoritas-candidato .fav-avatar {
        width: 38px;
        height: 38px;
        border-radius: 10px;
        background: #eff6ff;
        border: 1px solid #bfdbfe;
        color: #1d4ed8;
        font-size: 12.5px;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
    }

    .page-vagas-favoritas-candidato .fav-vaga-info {
        display: flex;
        flex-direction: column;
        gap: 2px;
    }

    .page-vagas-favoritas-candidato .fav-vaga-titulo {
        font-weight: 600;
        color: #0f172a;
        font-size: 14px;
    }

    .page-vagas-favoritas-candidato .fav-vaga-empresa {
        font-size: 12.5px;
        color: #64748b;
    }

    .page-vagas-favoritas-candidato .fav-local-col {
        display: flex;
        flex-direction: column;
        gap: 2px;
    }

    .page-vagas-favoritas-candidato .fav-local-cidade {
        color: #0f172a;
        font-size: 13.5px;
    }

    .page-vagas-favoritas-candidato .fav-local-mod {
        color: #64748b;
        font-size: 12px;
    }

    .page-vagas-favoritas-candidato .badge-favoritada {
        display: inline-flex;
        align-items: center;
        padding: 4px 11px;
        border-radius: 999px;
        background: #eff6ff;
        border: 1px solid #bfdbfe;
        color: #1d4ed8;
        font-size: 12px;
        font-weight: 600;
        white-space: nowrap;
    }

    .page-vagas-favoritas-candidato .fav-btn-remover {
        background: #ffffff;
        color: #1d4ed8;
        border: 1px solid #bfdbfe;
        border-radius: 9px;
        padding: 7px 12px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
        transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
    }

    .page-vagas-favoritas-candidato .fav-btn-remover:hover:not(:disabled) {
        background: #eff6ff;
        border-color: #1d4ed8;
    }

    .page-vagas-favoritas-candidato .fav-btn-remover:disabled {
        opacity: 0.6;
        cursor: not-allowed;
    }

    .page-vagas-favoritas-candidato .fav-estado-vazio {
        text-align: center;
        padding: 36px 20px !important;
        color: #64748b;
        font-size: 14px;
    }

    .page-vagas-favoritas-candidato .fav-rodape-paginacao {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        padding: 14px 18px;
        border-top: 1px solid #e2e8f0;
        background: #ffffff;
        border-bottom-left-radius: 14px;
        border-bottom-right-radius: 14px;
    }

    .page-vagas-favoritas-candidato .fav-resumo-paginacao {
        font-size: 13px;
        color: #64748b;
    }

    .page-vagas-favoritas-candidato .fav-controles-paginacao {
        display: flex;
        align-items: center;
        gap: 14px;
        flex-wrap: wrap;
    }

    .page-vagas-favoritas-candidato .fav-label-por-pagina {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 13px;
        color: #475569;
    }

    .page-vagas-favoritas-candidato .fav-select-pagina {
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        padding: 5px 10px;
        background: #ffffff;
        color: #0f172a;
        font-size: 13px;
        cursor: pointer;
    }

    .page-vagas-favoritas-candidato .fav-botoes-pagina {
        display: inline-flex;
        align-items: center;
        gap: 6px;
    }

    .page-vagas-favoritas-candidato .fav-btn-pag {
        width: 32px;
        height: 32px;
        border-radius: 8px;
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #0f172a;
        font-weight: 600;
        cursor: pointer;
        transition: background-color 0.15s ease, border-color 0.15s ease;
    }

    .page-vagas-favoritas-candidato .fav-btn-pag:hover:not(:disabled) {
        background: #eff6ff;
        border-color: #1d4ed8;
        color: #1d4ed8;
    }

    .page-vagas-favoritas-candidato .fav-btn-pag:disabled {
        opacity: 0.45;
        cursor: not-allowed;
    }

    .page-vagas-favoritas-candidato .fav-pag-atual {
        min-width: 28px;
        text-align: center;
        font-size: 13.5px;
        font-weight: 700;
        color: #1d4ed8;
    }

    @media (max-width: 768px) {
        .page-vagas-favoritas-candidato .fav-select,
        .page-vagas-favoritas-candidato .fav-btn-limpar {
            width: 100%;
        }
    }
`;

function garantirEstilosVagasFavoritas() {
    if (document.getElementById('estilo-vagas-favoritas-candidato')) return;
    const style = document.createElement('style');
    style.id = 'estilo-vagas-favoritas-candidato';
    style.textContent = ESTILOS_VAGAS_FAVORITAS;
    document.head.appendChild(style);
}

function obterIniciais(texto = '') {
    const partes = texto.trim().split(/\s+/).filter(Boolean);
    if (partes.length === 0) return 'VG';
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

export function renderVagasFavoritasCandidato(registros=[]) {
    garantirEstilosVagasFavoritas();

    let busca = '';
    let modeloFiltro = 'Todos';
    let areaFiltro = 'Todas';
    let contratoFiltro = 'Todos';
    let paginaAtual = 1;
    let itensPorPagina = 6;

    const wrapper = document.createElement('div');
    wrapper.className = 'pagina-layout-dashboard page-vagas-favoritas-candidato';

    const sidebar = criarSidebar("candidato", nomeUsuario());
    wrapper.appendChild(sidebar);

    const main = document.createElement('main');
    main.className = 'conteudo-principal fav-candidato-page';

    const cabecalho = document.createElement('header');
    cabecalho.className = 'header-saudacao fav-cabecalho';
    cabecalho.innerHTML = `
        <div>
            <h1 class="fav-titulo">Vagas Favoritadas</h1>
            <p class="fav-subtitulo">Acompanhe as oportunidades que você favoritou para se candidatar depois.</p>
        </div>
    `;
    main.appendChild(cabecalho);

    const filtrosCard = document.createElement('section');
    filtrosCard.className = 'fav-filtros-card';
    filtrosCard.innerHTML = `
        <div class="fav-busca-box">
            <input
                type="text"
                class="fav-input-busca"
                placeholder="Buscar por título da vaga, empresa"
                aria-label="Buscar por título da vaga ou empresa"
            />
        </div>

        <select class="fav-select" data-filtro="modelo" aria-label="Filtrar por modalidade">
            <option value="Todos">Modalidade: Todas</option>
            <option value="Híbrido">Híbrido</option>
            <option value="Remoto">Remoto</option>
            <option value="Presencial">Presencial</option>
        </select>

        <select class="fav-select" data-filtro="area" aria-label="Filtrar por área">
            <option value="Todas">Área: Todas</option>
            <option value="Dados">Dados</option>
            <option value="Tecnologia">Tecnologia</option>
        </select>

        <select class="fav-select" data-filtro="contrato" aria-label="Filtrar por contrato">
            <option value="Todos">Contrato: Todos</option>
            <option value="CLT">CLT</option>
            <option value="PJ">PJ</option>
        </select>

        <button type="button" class="fav-btn-limpar">↺ Limpar</button>
    `;
    main.appendChild(filtrosCard);

    const tabelaCard = document.createElement('section');
    tabelaCard.className = 'fav-tabela-card';
    tabelaCard.innerHTML = `
        <div class="fav-tabela-responsiva">
            <table class="fav-tabela">
                <thead>
                    <tr>
                        <th class="col-check">
                            <input type="checkbox" class="fav-check-todos" aria-label="Selecionar todas as vagas" />
                        </th>
                        <th>Vaga</th>
                        <th>Área</th>
                        <th>Localização</th>
                        <th>Contrato</th>
                        <th>Salário</th>
                        <th>Status</th>
                        <th class="text-right">Ações</th>
                    </tr>
                </thead>
                <tbody class="fav-tbody"></tbody>
            </table>
        </div>

        <div class="fav-rodape-paginacao">
            <span class="fav-resumo-paginacao"></span>
            <div class="fav-controles-paginacao">
                <label class="fav-label-por-pagina">
                    Itens por página:
                    <select class="fav-select-pagina" aria-label="Itens por página">
                        <option value="6" selected>6</option>
                        <option value="10">10</option>
                        <option value="20">20</option>
                    </select>
                </label>
                <div class="fav-botoes-pagina">
                    <button type="button" class="fav-btn-pag fav-btn-anterior" aria-label="Página anterior">&lt;</button>
                    <span class="fav-pag-atual">1</span>
                    <button type="button" class="fav-btn-pag fav-btn-proxima" aria-label="Próxima página">&gt;</button>
                </div>
            </div>
        </div>
    `;
    main.appendChild(tabelaCard);
    wrapper.appendChild(main);

    const inputBusca = filtrosCard.querySelector('.fav-input-busca');
    const selectModelo = filtrosCard.querySelector('[data-filtro="modelo"]');
    const selectArea = filtrosCard.querySelector('[data-filtro="area"]');
    const selectContrato = filtrosCard.querySelector('[data-filtro="contrato"]');
    const btnLimpar = filtrosCard.querySelector('.fav-btn-limpar');
    for(const [sel,chave] of [[selectModelo,'modelo'],[selectArea,'area'],[selectContrato,'contrato']]){while(sel.options.length>1)sel.remove(1);for(const v of [...new Set(mapearVagas(registros.map(f=>f.vaga).filter(Boolean)).map(x=>x[chave]))].filter(Boolean).sort())sel.add(new Option(v,v));}

    const tbody = tabelaCard.querySelector('.fav-tbody');
    const checkTodos = tabelaCard.querySelector('.fav-check-todos');
    const resumoPaginacao = tabelaCard.querySelector('.fav-resumo-paginacao');
    const selectPorPagina = tabelaCard.querySelector('.fav-select-pagina');
    const btnAnterior = tabelaCard.querySelector('.fav-btn-anterior');
    const btnProxima = tabelaCard.querySelector('.fav-btn-proxima');
    const indicadorPagina = tabelaCard.querySelector('.fav-pag-atual');

    const renderTabela = () => {
        const idsFavoritos = obterIdsVagasFavoritadas();
        const vagasSalvas = mapearVagas(registros.map(f=>f.vaga).filter(Boolean)).filter((vaga) => idsFavoritos.includes(Number(vaga.id)));

        const filtradas = vagasSalvas.filter((vaga) => {
            const termo = busca.trim().toLowerCase();
            const matchBusca =
                !termo ||
                vaga.titulo.toLowerCase().includes(termo) ||
                (vaga.empresa || '').toLowerCase().includes(termo);

            const matchModelo = modeloFiltro === 'Todos' || vaga.modelo === modeloFiltro;
            const matchArea = areaFiltro === 'Todas' || (vaga.area || 'Dados') === areaFiltro;
            const matchContrato = contratoFiltro === 'Todos' || vaga.contrato === contratoFiltro;

            return matchBusca && matchModelo && matchArea && matchContrato;
        });

        const totalFiltrado = filtradas.length;
        const totalPaginas = Math.max(1, Math.ceil(totalFiltrado / itensPorPagina));
        if (paginaAtual > totalPaginas) {
            paginaAtual = totalPaginas;
        }

        const inicioIdx = (paginaAtual - 1) * itensPorPagina;
        const fimIdx = Math.min(inicioIdx + itensPorPagina, totalFiltrado);
        const paginaItens = filtradas.slice(inicioIdx, fimIdx);

        tbody.innerHTML = '';

        if (paginaItens.length === 0) {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td colspan="8" class="fav-estado-vazio">
                    ${
                        vagasSalvas.length === 0
                            ? 'Você ainda não favoritou nenhuma vaga. Vá em Buscar Vagas e clique em favoritar.'
                            : 'Nenhuma vaga favorita encontrada com os filtros selecionados.'
                    }
                </td>
            `;
            tbody.appendChild(tr);
        } else {
            paginaItens.forEach((vaga) => {
                const tr = document.createElement('tr');
                const empresaExibida = vaga.empresa && vaga.empresa.trim() ? vaga.empresa : 'Conecta Talent';
                const areaExibida = vaga.area || 'Dados';

                tr.innerHTML = `
                    <td class="col-check">
                        <input type="checkbox" class="fav-check-item" aria-label="Selecionar ${escapar(vaga.titulo)}" />
                    </td>
                    <td>
                        <div class="fav-vaga-cell">
                            <span class="fav-avatar">${obterIniciais(vaga.titulo)}</span>
                            <div class="fav-vaga-info">
                                <span class="fav-vaga-titulo">${escapar(vaga.titulo)}</span>
                                <span class="fav-vaga-empresa">${escapar(empresaExibida)}</span>
                            </div>
                        </div>
                    </td>
                    <td>${escapar(areaExibida)}</td>
                    <td>
                        <div class="fav-local-col">
                            <span class="fav-local-cidade">${escapar(vaga.localizacao)}</span>
                            <span class="fav-local-mod">${escapar(vaga.modelo)}</span>
                        </div>
                    </td>
                    <td>${escapar(vaga.contrato)}</td>
                    <td>R$ ${vaga.salario}</td>
                    <td><span class="badge-favoritada">Favoritada</span></td>
                    <td class="text-right">
                        <button
                            type="button"
                            class="fav-btn-remover"
                            data-remover-id="${vaga.id}"
                            title="Remover dos favoritos"
                        >
                            ★ Remover
                        </button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        }

        if (totalFiltrado === 0) {
            resumoPaginacao.textContent = 'Mostrando 0 de 0 vagas';
        } else {
            resumoPaginacao.textContent = `Mostrando ${inicioIdx + 1} a ${fimIdx} de ${totalFiltrado} vagas`;
        }

        indicadorPagina.textContent = String(paginaAtual);
        btnAnterior.disabled = paginaAtual <= 1;
        btnProxima.disabled = paginaAtual >= totalPaginas;
        if (checkTodos) checkTodos.checked = false;
    };

    inputBusca.addEventListener('input', (e) => {
        busca = e.target.value;
        paginaAtual = 1;
        renderTabela();
    });

    selectModelo.addEventListener('change', (e) => {
        modeloFiltro = e.target.value;
        paginaAtual = 1;
        renderTabela();
    });

    selectArea.addEventListener('change', (e) => {
        areaFiltro = e.target.value;
        paginaAtual = 1;
        renderTabela();
    });

    selectContrato.addEventListener('change', (e) => {
        contratoFiltro = e.target.value;
        paginaAtual = 1;
        renderTabela();
    });

    btnLimpar.addEventListener('click', () => {
        busca = '';
        modeloFiltro = 'Todos';
        areaFiltro = 'Todas';
        contratoFiltro = 'Todos';
        paginaAtual = 1;

        inputBusca.value = '';
        selectModelo.value = 'Todos';
        selectArea.value = 'Todas';
        selectContrato.value = 'Todos';

        renderTabela();
    });

    selectPorPagina.addEventListener('change', (e) => {
        itensPorPagina = Number(e.target.value) || 6;
        paginaAtual = 1;
        renderTabela();
    });

    btnAnterior.addEventListener('click', () => {
        if (paginaAtual > 1) {
            paginaAtual -= 1;
            renderTabela();
        }
    });

    btnProxima.addEventListener('click', () => {
        paginaAtual += 1;
        renderTabela();
    });

    checkTodos.addEventListener('change', (e) => {
        tbody.querySelectorAll('.fav-check-item').forEach((chk) => {
            chk.checked = e.target.checked;
        });
    });

    tbody.addEventListener('click', async (e) => {
        const btnRemover = e.target.closest('[data-remover-id]');
        if (!btnRemover) return;

        const id = Number(btnRemover.dataset.removerId);
        if (id) {
            btnRemover.disabled=true;try{await alternarFavoritoVaga(id);renderTabela();}catch(err){mostrarMensagem(err.message);btnRemover.disabled=false;}
        }
    });

    renderTabela();
    return wrapper;
}