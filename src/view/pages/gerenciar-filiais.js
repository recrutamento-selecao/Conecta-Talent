import { mascararCNPJ } from '../utils/cnpj.js';
import { criarSidebar } from '../components/sidebar.js';
import { nomeUsuario } from '../utils/painelDados.js';
import { criarTabela } from '../components/table.js';
import { mostrarMensagem } from '../utils/modais.js';
import { abrirModalFilial } from './modal-filial.js';
import { abrirModalExcluirFilial } from './modal-excluir-filial.js';
import { api } from '../utils/api.js';

const escaparHtml = valor => String(valor ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const STYLE_ID_GERENCIAR_FILIAIS = 'estilo-padrao-gerenciar-filiais';

const CSS_PADRAO_FILIAIS = `
.pagina-layout-dashboard .conteudo-principal {
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    width: 100%;
    max-width: none !important;
    min-width: 0;
    box-sizing: border-box;
}

.pagina-layout-dashboard .cabecalho-secao-acao {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    width: 100%;
    max-width: none !important;
    margin-right: 0 !important;
    box-sizing: border-box;
}

.pagina-layout-dashboard .cabecalho-secao-acao > div:first-child {
    flex: 1 1 auto;
    min-width: 0;
}

.pagina-layout-dashboard .barra-filtros-tabela,
.pagina-layout-dashboard .layout-tabela-detalhes {
    width: 100%;
    max-width: none !important;
    box-sizing: border-box;
}

/* Campo de busca maior e filtro menor */
.pagina-layout-dashboard .barra-filtros-tabela {
    display: flex;
    align-items: center;
    gap: 12px;
}

.pagina-layout-dashboard .barra-filtros-tabela .filtro-busca {
    flex: 1 1 auto;
    min-width: 0;
}

.pagina-layout-dashboard .barra-filtros-tabela .filtro-busca input {
    width: 100%;
    box-sizing: border-box;
}

.pagina-layout-dashboard .barra-filtros-tabela .filtro-selects {
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    gap: 10px;
}

.pagina-layout-dashboard .barra-filtros-tabela .filtro-selects select {
    width: 180px;
    min-width: 150px;
    box-sizing: border-box;
}

.pagina-layout-dashboard .container-tabela-principal {
    width: 100%;
    min-width: 0;
    flex: 1 1 auto;
}

.pagina-layout-dashboard .container-tabela-principal table {
    width: 100%;
    table-layout: auto;
}

.btn-padrao-primario,
.btn-padrao-secundario,
.btn-padrao-perigo {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 38px;
    padding: 0 16px;
    border-radius: 8px;
    font-size: 0.875rem;
    font-weight: 600;
    line-height: 1;
    white-space: nowrap;
    flex-shrink: 0;
    cursor: pointer;
    transition: background-color 0.15s ease, border-color 0.15s ease, opacity 0.15s ease;
}

.btn-padrao-primario {
    background-color: #1d4ed8;
    color: #ffffff;
    border: 1px solid #1d4ed8;
    margin-left: auto;
}

.btn-padrao-primario:hover:not(:disabled) {
    background-color: #1e40af;
    border-color: #1e40af;
}

.btn-padrao-secundario {
    background-color: #ffffff;
    color: #1e293b;
    border: 1px solid #cbd5e1;
}

.btn-padrao-secundario:hover:not(:disabled) {
    background-color: #f8fafc;
    border-color: #94a3b8;
}

.btn-padrao-perigo {
    background-color: #ffffff;
    color: #b91c1c;
    border: 1px solid #fecaca;
}

.btn-padrao-perigo:hover:not(:disabled) {
    background-color: #fef2f2;
    border-color: #f87171;
}

.btn-padrao-primario:disabled,
.btn-padrao-secundario:disabled,
.btn-padrao-perigo:disabled {
    opacity: 0.65;
    cursor: not-allowed;
}
`;

function ativarEstiloPadrao() {
    if (document.getElementById(STYLE_ID_GERENCIAR_FILIAIS)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID_GERENCIAR_FILIAIS;
    style.textContent = CSS_PADRAO_FILIAIS;
    document.head.appendChild(style);
}

function obterIniciais(nome) {
    const partes = String(nome || '').trim().split(/\s+/).filter(Boolean);
    if (!partes.length) return 'UN';
    return partes.slice(0, 2).map(p => p[0] || '').join('').toUpperCase();
}

function ehUnidadeMatriz(unidade) {
    return String(unidade?.tipo_estabelecimento || '').trim().toLowerCase() === 'matriz';
}

export function renderGerenciarFiliais() {
    ativarEstiloPadrao();

    const layout = document.createElement('div');
    layout.className = 'pagina-layout-dashboard';

    const sidebar = criarSidebar('empresa', nomeUsuario());
    layout.appendChild(sidebar);

    const main = document.createElement('main');
    main.className = 'conteudo-principal';

    const cabecalhoSecao = document.createElement('div');
    cabecalhoSecao.className = 'cabecalho-secao-acao';

    const blocoTitulos = document.createElement('div');
    const h1 = document.createElement('h1');
    h1.className = 'titulo-pagina';
    h1.textContent = 'Gerenciar Filiais';

    const pSub = document.createElement('p');
    pSub.className = 'subtitulo-pagina';
    pSub.textContent = 'Visualize, cadastre e gerencie a matriz e as filiais da empresa.';

    blocoTitulos.append(h1, pSub);

    const btnNovo = document.createElement('button');
    btnNovo.type = 'button';
    btnNovo.className = 'btn-padrao-primario';
    btnNovo.textContent = '+ Nova filial';
    btnNovo.addEventListener('click', () => {
        window.location.hash = '#adicionar-filial';
    });

    cabecalhoSecao.append(blocoTitulos, btnNovo);
    main.appendChild(cabecalhoSecao);

    const barraFiltros = document.createElement('div');
    barraFiltros.className = 'barra-filtros-tabela';
    barraFiltros.innerHTML = `
        <div class="filtro-busca">
            <input type="text" placeholder="Buscar por nome fantasia, CNPJ ou cidade..." id="input-busca-filial" />
        </div>
        <div class="filtro-selects">
            <select id="filtro-tipo-unidade">
                <option value="">Tipo: Todos</option>
                <option value="Matriz">Matriz</option>
                <option value="Filial">Filial</option>
            </select>
        </div>
    `;
    main.appendChild(barraFiltros);

    const layoutGrid = document.createElement('div');
    layoutGrid.className = 'layout-tabela-detalhes';

    const containerTabelaWrapper = document.createElement('div');
    containerTabelaWrapper.className = 'container-tabela-principal';

    const containerDetalhes = document.createElement('div');
    containerDetalhes.className = 'painel-detalhes-lateral';
    containerDetalhes.style.display = 'none';

    layoutGrid.append(containerTabelaWrapper, containerDetalhes);
    main.appendChild(layoutGrid);
    layout.appendChild(main);

    const dadosFiliais = [];
    let dadosAtuais = [];

    function abrirEdicao(unidade) {
        abrirModalFilial({
            filial: { ...unidade, nomeFantasia: unidade.nome_fantasia },
            aoSalvar: async dados => {
                await api(`/api/filiais/${unidade.id_filial}`, {
                    method: 'PUT',
                    body: JSON.stringify(dados)
                });
                containerDetalhes.style.display = 'none';
                await carregar();
            }
        });
    }

    function abrirExclusao(unidade) {
        if (ehUnidadeMatriz(unidade)) {
            mostrarMensagem(
                'Não é possível excluir a Matriz, apenas filiais podem ser removidas.'
            );
            return;
        }

        abrirModalExcluirFilial({
            filial: unidade,
            nome: unidade.nome_fantasia,
            aoConfirmar: async () => {
                await api(`/api/filiais/${unidade.id_filial}`, { method: 'DELETE' });
                containerDetalhes.style.display = 'none';
                await carregar();
            }
        });
    }

    function mostrarDetalhesFilial(item) {
        containerDetalhes.style.display = 'block';
        const ehMatriz = ehUnidadeMatriz(item);

        containerDetalhes.innerHTML = `
            <div class="cabecalho-detalhes">
                <h3>Detalhes da unidade</h3>
                <button type="button" class="btn-fechar-painel" id="fechar-painel-filial">✕</button>
            </div>
            <div class="corpo-detalhes">
                <div class="avatar-grande">${escaparHtml(item.iniciais)}</div>
                <h4 class="nome-destaque">${escaparHtml(item.nome_fantasia)}</h4>
                <p class="sub-destaque">${escaparHtml(item.tipo_estabelecimento)}</p>
                <div class="status-centralizado">
                    <span class="badge-status ${ehMatriz ? 'badge-ativo' : 'badge-pendente'}">${escaparHtml(item.tipo_estabelecimento)}</span>
                </div>
                <div class="lista-infos-detalhes">
                    <div class="item-info"><span class="rotulo-info">CNPJ</span><span class="valor-info">${escaparHtml(item.cnpjFormatado)}</span></div>
                    <div class="item-info"><span class="rotulo-info">Cidade</span><span class="valor-info">${escaparHtml(item.cidade || '—')}</span></div>
                    <div class="item-info"><span class="rotulo-info">UF</span><span class="valor-info">${escaparHtml(item.uf || item.estado || '—')}</span></div>
                </div>
                <div class="rodape-acoes-detalhes" style="margin-top: 20px;">
                    <button type="button" class="btn-padrao-secundario" id="btn-editar-filial-detalhe">Editar</button>
                    <button type="button" class="btn-padrao-perigo" id="btn-excluir-filial-detalhe">Excluir</button>
                </div>
            </div>
        `;

        containerDetalhes.querySelector('#fechar-painel-filial').addEventListener('click', () => {
            containerDetalhes.style.display = 'none';
        });
        containerDetalhes.querySelector('#btn-editar-filial-detalhe').addEventListener('click', () => {
            abrirEdicao(item);
        });
        containerDetalhes.querySelector('#btn-excluir-filial-detalhe').addEventListener('click', () => {
            abrirExclusao(item);
        });
    }

    const colunas = [
        {
            chave: 'nome_fantasia',
            titulo: 'Nome fantasia',
            ordenavel: true,
            render: (valor, item) => {
                const wrapper = document.createElement('div');
                wrapper.className = 'celula-perfil-tabela';
                wrapper.innerHTML = `
                    <div class="avatar-iniciais">${escaparHtml(item.iniciais)}</div>
                    <div class="info-texto-tabela">
                        <strong>${escaparHtml(valor)}</strong>
                        <span>${escaparHtml(item.cidade || '—')}</span>
                    </div>
                `;
                return wrapper;
            }
        },
        { chave: 'cnpjFormatado', titulo: 'CNPJ', ordenavel: true },
        {
            chave: 'tipo_estabelecimento',
            titulo: 'Tipo',
            alinhamento: 'centro',
            render: (valor) => {
                const badge = document.createElement('span');
                const ehMatriz = String(valor || '').trim().toLowerCase() === 'matriz';
                badge.className = `badge-status ${ehMatriz ? 'badge-ativo' : 'badge-pendente'}`;
                badge.textContent = valor || '—';
                return badge;
            }
        },
        { chave: 'cidade', titulo: 'Cidade', ordenavel: true }
    ];

    const instanciaTabela = criarTabela(colunas, dadosAtuais, {
        container: containerTabelaWrapper,
        selecionavel: true,
        zebra: false,
        rodape: {
            esquerda: 'Mostrando 0 de 0 unidades',
            direita: `
                <div class="paginacao-container">
                    <button class="pag-btn">‹</button>
                    <button class="pag-btn ativo">1</button>
                    <button class="pag-btn">›</button>
                    <span class="texto-itens-pagina">Itens por página</span>
                    <select class="select-itens-pagina"><option>8</option><option>15</option></select>
                </div>
            `
        },
        aoEditar: item => abrirEdicao(item),
        aoExcluir: item => abrirExclusao(item)
    });

    function atualizarRodape(totalFiltrado, totalGeral) {
        const texto = totalGeral === 0
            ? 'Mostrando 0 de 0 unidades'
            : totalFiltrado === totalGeral
                ? `Mostrando ${totalFiltrado} de ${totalGeral} unidades`
                : `Mostrando ${totalFiltrado} de ${totalGeral} unidades (filtradas)`;

        const rodapeEsquerdo = containerTabelaWrapper.querySelector(
            '.rodape-esquerda, .paginacao-info, .tabela-rodape-esquerda, [data-rodape-esquerda]'
        );
        if (rodapeEsquerdo) {
            rodapeEsquerdo.textContent = texto;
            return;
        }

        const walker = document.createTreeWalker(containerTabelaWrapper, NodeFilter.SHOW_TEXT);
        let no;
        while ((no = walker.nextNode())) {
            if (no.nodeValue && no.nodeValue.includes('Mostrando ')) {
                no.nodeValue = texto;
                break;
            }
        }
    }

    function aplicarFiltros() {
        const termo = (barraFiltros.querySelector('#input-busca-filial')?.value || '').toLowerCase().trim();
        const tipo = barraFiltros.querySelector('#filtro-tipo-unidade')?.value || '';

        dadosAtuais = dadosFiliais.filter(item => {
            const matchBusca = !termo
                || item.nome_fantasia.toLowerCase().includes(termo)
                || item.cnpjFormatado.toLowerCase().includes(termo)
                || String(item.cidade || '').toLowerCase().includes(termo);
            const matchTipo = !tipo || item.tipo_estabelecimento === tipo;
            return matchBusca && matchTipo;
        });

        instanciaTabela.atualizar(dadosAtuais);
        atualizarRodape(dadosAtuais.length, dadosFiliais.length);
    }

    barraFiltros.querySelector('#input-busca-filial')?.addEventListener('input', aplicarFiltros);
    barraFiltros.querySelector('#filtro-tipo-unidade')?.addEventListener('change', aplicarFiltros);

    containerTabelaWrapper.addEventListener('click', (e) => {
        const linha = e.target.closest('tr');
        if (!linha || e.target.closest('button') || e.target.closest('input')) return;
        const tbody = linha.parentNode;
        const indexTR = tbody ? Array.from(tbody.children).indexOf(linha) : -1;
        if (indexTR >= 0 && dadosAtuais[indexTR]) {
            mostrarDetalhesFilial(dadosAtuais[indexTR]);
        }
    });

    async function carregar() {
        atualizarRodape(0, 0);
        try {
            const dados = await api('/api/filiais');
            dadosFiliais.splice(0, dadosFiliais.length, ...dados.map(unidade => ({
                ...unidade,
                nome_fantasia: unidade.nome_fantasia || '',
                iniciais: obterIniciais(unidade.nome_fantasia),
                cnpjFormatado: mascararCNPJ(unidade.cnpj) || '—'
            })));
            aplicarFiltros();
        } catch (erro) {
            const aviso = document.createElement('p');
            aviso.textContent = erro.message;
            main.prepend(aviso);
            atualizarRodape(0, 0);
        }
    }

    carregar();
    return layout;
}