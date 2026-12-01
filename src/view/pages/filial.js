import { abrirModalFilial } from './modal-filial.js';
import { abrirModalExcluirFilial } from './modal-excluir-filial.js';

const CSS_HREF = './css/gerenciar-filial.css';
const ROTA_ADICIONAR_FILIAL = '#adicionar-filial';
const CHAVE_NOVA_FILIAL = 'conecta_talent_nova_filial';

const apenasDigitos = (v) => String(v ?? '').replace(/\D/g, '');

const escapar = (v) => String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const formatarCnpj = (v) => {
    const d = apenasDigitos(v).padStart(14, '0').slice(-14);
    return d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
};

const formatarCep = (v) => {
    const d = apenasDigitos(v).padStart(8, '0').slice(-8);
    return d.replace(/^(\d{5})(\d{3})$/, '$1-$2');
};

const iniciais = (nome) => String(nome ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'FL';

// Dados temporários, no formato esperado pela tela. Trocar por fetch na API
// (ou mover para utils/fixtures.js) quando a tabela de filiais existir.
export const FILIAIS_EXEMPLO = [
    { id: 1, nomeFantasia: 'BlueCore Sorocaba', cnpj: '12345678000195', logradouro: 'Avenida Dom Aguirre', numero: '1200', complemento: 'Sala 3', bairro: 'Jardim Santa Rosália', cidade: 'Sorocaba', uf: 'SP', cep: '18095000' },
    { id: 2, nomeFantasia: 'BlueCore Campinas', cnpj: '12345678000276', logradouro: 'Rua Barão de Jaguara', numero: '850', complemento: '4º andar', bairro: 'Centro', cidade: 'Campinas', uf: 'SP', cep: '13015001' },
    { id: 3, nomeFantasia: 'BlueCore São Paulo', cnpj: '12345678000357', logradouro: 'Avenida Paulista', numero: '1578', complemento: 'Conjunto 82', bairro: 'Bela Vista', cidade: 'São Paulo', uf: 'SP', cep: '01310200' },
    { id: 4, nomeFantasia: 'BlueCore Curitiba', cnpj: '12345678000438', logradouro: 'Rua XV de Novembro', numero: '700', complemento: '', bairro: 'Centro', cidade: 'Curitiba', uf: 'PR', cep: '80020310' },
    { id: 5, nomeFantasia: 'BlueCore Belo Horizonte', cnpj: '12345678000519', logradouro: 'Avenida Afonso Pena', numero: '3000', complemento: '10º andar', bairro: 'Funcionários', cidade: 'Belo Horizonte', uf: 'MG', cep: '30130009' },
    { id: 6, nomeFantasia: 'BlueCore Rio de Janeiro', cnpj: '12345678000608', logradouro: 'Avenida Rio Branco', numero: '156', complemento: 'Sala 1204', bairro: 'Centro', cidade: 'Rio de Janeiro', uf: 'RJ', cep: '20040901' },
    { id: 7, nomeFantasia: 'BlueCore Porto Alegre', cnpj: '12345678000780', logradouro: 'Rua dos Andradas', numero: '1234', complemento: '', bairro: 'Centro Histórico', cidade: 'Porto Alegre', uf: 'RS', cep: '90020007' },
    { id: 8, nomeFantasia: 'BlueCore Florianópolis', cnpj: '12345678000861', logradouro: 'Rua Felipe Schmidt', numero: '515', complemento: 'Sala 9', bairro: 'Centro', cidade: 'Florianópolis', uf: 'SC', cep: '88010001' },
    { id: 9, nomeFantasia: 'BlueCore Salvador', cnpj: '12345678000942', logradouro: 'Avenida Tancredo Neves', numero: '450', complemento: 'Bloco B', bairro: 'Caminho das Árvores', cidade: 'Salvador', uf: 'BA', cep: '41820021' },
    { id: 10, nomeFantasia: 'BlueCore Recife', cnpj: '12345678001086', logradouro: 'Avenida Boa Viagem', numero: '1500', complemento: '', bairro: 'Boa Viagem', cidade: 'Recife', uf: 'PE', cep: '51011000' },
    { id: 11, nomeFantasia: 'BlueCore Goiânia', cnpj: '12345678001167', logradouro: 'Avenida T-4', numero: '1000', complemento: 'Sala 5', bairro: 'Setor Bueno', cidade: 'Goiânia', uf: 'GO', cep: '74230030' },
    { id: 12, nomeFantasia: 'BlueCore Brasília', cnpj: '12345678001248', logradouro: 'Setor Comercial Sul, Quadra 2', numero: 'S/N', complemento: 'Bloco C', bairro: 'Asa Sul', cidade: 'Brasília', uf: 'DF', cep: '70302000' }
];

const OPCOES_POR_PAGINA = [5, 8, 10];

const svg = (conteudo, tamanho = 16) =>
    `<svg width="${tamanho}" height="${tamanho}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${conteudo}</svg>`;

const ICONES = {
    busca: svg('<circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path>', 16),
    mais: svg('<path d="M12 5v14M5 12h14"></path>', 14),
    editar: svg('<path d="M4 20h4L19 9l-4-4L4 16v4z"></path><path d="M13.5 6.5l4 4"></path>', 14),
    lixeira: svg('<path d="M4 7h16"></path><path d="M9 7V4.5h6V7"></path><path d="M6 7l1 13h10l1-13"></path>', 14),
    fechar: svg('<path d="M6 6l12 12M18 6L6 18"></path>', 16),
    documento: svg('<rect x="3" y="5" width="18" height="14" rx="2"></rect><path d="M7 10h4M7 14h6M15 10h2"></path>', 14),
    predio: svg('<rect x="5" y="3" width="14" height="18" rx="2"></rect><path d="M9 8h.01M15 8h.01M9 12h.01M15 12h.01M10 21v-4h4v4"></path>', 14),
    local: svg('<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"></path><circle cx="12" cy="9" r="2.5"></circle>', 14),
    envelope: svg('<rect x="3" y="6" width="18" height="12" rx="2"></rect><path d="M3 8l9 6 9-6"></path>', 14)
};

function garantirCss() {
    if (document.querySelector(`link[href="${CSS_HREF}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = CSS_HREF;
    document.head.appendChild(link);
}

const normalizar = (texto) =>
    String(texto ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function consumirNovaFilialPendente(listaAtual) {
    try {
        const bruto = sessionStorage.getItem(CHAVE_NOVA_FILIAL);
        if (!bruto) return null;
        sessionStorage.removeItem(CHAVE_NOVA_FILIAL);
        const dados = JSON.parse(bruto);
        if (!dados || typeof dados !== 'object') return null;

        const proximoId = Math.max(0, ...listaAtual.map((f) => Number(f.id) || 0)) + 1;
        return { id: proximoId, ...dados };
    } catch {
        return null;
    }
}

/**
 * Tela "Gerenciar Filiais".
 * Devolve um HTMLElement e nunca escreve no body (padrão das páginas do projeto).
 *
 * @param {Object} [opcoes]
 * @param {Array<Object>} [opcoes.filiais] lista inicial; padrão: FILIAIS_EXEMPLO
 * @param {(filial: Object, original: Object|null) => (void|Object|Promise<void|Object>)} [opcoes.aoSalvar]
 *        chamado ao cadastrar (original = null) ou editar; pode devolver campos extras (ex.: id gerado pela API)
 * @param {(filial: Object) => (void|Promise<void>)} [opcoes.aoExcluir]
 * @param {string} [opcoes.rotaAdicionarFilial='#adicionar-filial']
 */
export function renderGerenciarFiliais({
    filiais = FILIAIS_EXEMPLO,
    aoSalvar,
    aoExcluir,
    rotaAdicionarFilial = ROTA_ADICIONAR_FILIAL
} = {}) {
    garantirCss();

    const listaInicial = filiais.map((f) => ({ ...f }));
    const novaFilialPendente = consumirNovaFilialPendente(listaInicial);
    if (novaFilialPendente) {
        listaInicial.unshift(novaFilialPendente);
    }

    const estado = {
        lista: listaInicial,
        busca: '',
        uf: '',
        cidade: '',
        pagina: 1,
        porPagina: 8,
        selecionadoId: novaFilialPendente
            ? String(novaFilialPendente.id)
            : (listaInicial.length ? String(listaInicial[0].id) : null),
        marcados: new Set()
    };

    const raiz = document.createElement('section');
    raiz.className = 'gf';
    raiz.innerHTML = `
        <nav class="gf-breadcrumb" aria-label="Você está em">
            <span>Filiais</span><span class="gf-breadcrumb-sep">›</span><span class="gf-breadcrumb-atual">Gerenciar filial</span>
        </nav>

        <header class="gf-topo">
            <div>
                <h1 class="gf-titulo">Gerenciar Filiais</h1>
                <p class="gf-subtitulo">Visualize, cadastre e gerencie as filiais da empresa.</p>
            </div>
            <button type="button" class="gf-btn gf-btn--primario" id="gfNova">${ICONES.mais} Nova filial</button>
        </header>

        <div class="gf-layout">
            <div class="gf-card">
                <div class="gf-filtros">
                    <label class="gf-busca">
                        <span class="gf-busca-icone">${ICONES.busca}</span>
                        <input type="search" id="gfBusca" placeholder="Buscar por nome, CNPJ ou cidade..." autocomplete="off">
                    </label>
                    <select id="gfUf" class="gf-select" aria-label="Filtrar por estado"></select>
                    <select id="gfCidade" class="gf-select" aria-label="Filtrar por cidade"></select>
                </div>

                <div class="gf-tabela-wrapper">
                    <table class="gf-tabela">
                        <thead>
                            <tr>
                                <th class="gf-col-check"><input type="checkbox" id="gfMarcarTodos" aria-label="Selecionar todas as filiais da página"></th>
                                <th>Nome fantasia</th>
                                <th>CNPJ</th>
                                <th>Endereço</th>
                                <th>Cidade / UF</th>
                                <th>CEP</th>
                                <th class="gf-col-acoes">Ações</th>
                            </tr>
                        </thead>
                        <tbody id="gfCorpo"></tbody>
                    </table>
                </div>

                <div class="gf-rodape" id="gfRodape"></div>
            </div>

            <aside class="gf-painel" id="gfPainel" aria-live="polite"></aside>
        </div>
    `;

    const $ = (seletor) => raiz.querySelector(seletor);
    const corpo = $('#gfCorpo');
    const rodape = $('#gfRodape');
    const painel = $('#gfPainel');
    const selectUf = $('#gfUf');
    const selectCidade = $('#gfCidade');
    const marcarTodos = $('#gfMarcarTodos');

    const achar = (id) => estado.lista.find((f) => String(f.id) === String(id));

    // ---------- Filtro e paginação ----------
    function filtrar() {
        const termo = normalizar(estado.busca.trim());
        return estado.lista.filter((f) => {
            if (estado.uf && f.uf !== estado.uf) return false;
            if (estado.cidade && f.cidade !== estado.cidade) return false;
            if (!termo) return true;
            const alvo = normalizar([f.nomeFantasia, f.cnpj, formatarCnpj(f.cnpj), f.logradouro, f.bairro, f.cidade].join(' '));
            return alvo.includes(termo);
        });
    }

    function opcoesSelect(select, primeiroRotulo, valores, atual) {
        select.innerHTML = `<option value="">${primeiroRotulo}</option>`
            + valores.map((v) => `<option value="${escapar(v)}" ${v === atual ? 'selected' : ''}>${escapar(v)}</option>`).join('');
    }

    function atualizarFiltros() {
        const ufs = [...new Set(estado.lista.map((f) => f.uf))].sort();
        const cidades = [...new Set(
            estado.lista.filter((f) => !estado.uf || f.uf === estado.uf).map((f) => f.cidade)
        )].sort((a, b) => a.localeCompare(b, 'pt-BR'));

        if (estado.uf && !ufs.includes(estado.uf)) estado.uf = '';
        if (estado.cidade && !cidades.includes(estado.cidade)) estado.cidade = '';

        opcoesSelect(selectUf, 'Estado: Todos', ufs, estado.uf);
        opcoesSelect(selectCidade, 'Cidade: Todas', cidades, estado.cidade);
    }

    // ---------- Tabela ----------
    function linhaHTML(f) {
        const id = escapar(String(f.id));
        const selecionada = String(f.id) === estado.selecionadoId;
        const marcada = estado.marcados.has(String(f.id));
        const detalhe = [f.complemento, f.bairro].filter(Boolean).join(' · ');

        return `
            <tr data-id="${id}" class="gf-linha ${selecionada ? 'gf-linha--selecionada' : ''}">
                <td class="gf-col-check"><input type="checkbox" data-acao="marcar" ${marcada ? 'checked' : ''} aria-label="Selecionar ${escapar(f.nomeFantasia)}"></td>
                <td>
                    <div class="gf-celula-filial">
                        <span class="gf-avatar">${escapar(iniciais(f.nomeFantasia))}</span>
                        <strong>${escapar(f.nomeFantasia)}</strong>
                    </div>
                </td>
                <td>${escapar(formatarCnpj(f.cnpj))}</td>
                <td>
                    <div class="gf-duas-linhas">
                        <span>${escapar(f.logradouro)}, ${escapar(f.numero)}</span>
                        <small>${escapar(detalhe)}</small>
                    </div>
                </td>
                <td>${escapar(f.cidade)} / ${escapar(f.uf)}</td>
                <td>${escapar(formatarCep(f.cep))}</td>
                <td class="gf-col-acoes">
                    <button type="button" class="gf-icone-btn gf-icone-btn--azul" data-acao="editar" aria-label="Editar ${escapar(f.nomeFantasia)}">${ICONES.editar}</button>
                    <button type="button" class="gf-icone-btn gf-icone-btn--vermelho" data-acao="excluir" aria-label="Excluir ${escapar(f.nomeFantasia)}">${ICONES.lixeira}</button>
                </td>
            </tr>
        `;
    }

    function paginasVisiveis(atual, total) {
        if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
        const inicio = Math.min(Math.max(atual - 2, 1), total - 4);
        return Array.from({ length: 5 }, (_, i) => inicio + i);
    }

    function renderTabela() {
        const filtradas = filtrar();
        const total = filtradas.length;
        const totalPaginas = Math.max(1, Math.ceil(total / estado.porPagina));
        estado.pagina = Math.min(Math.max(estado.pagina, 1), totalPaginas);

        const inicio = (estado.pagina - 1) * estado.porPagina;
        const visiveis = filtradas.slice(inicio, inicio + estado.porPagina);

        corpo.innerHTML = visiveis.length
            ? visiveis.map(linhaHTML).join('')
            : '<tr><td colspan="7" class="gf-vazio">Nenhuma filial encontrada.</td></tr>';

        marcarTodos.checked = visiveis.length > 0 && visiveis.every((f) => estado.marcados.has(String(f.id)));
        marcarTodos.disabled = visiveis.length === 0;

        const de = total ? inicio + 1 : 0;
        const ate = inicio + visiveis.length;
        const botoesPagina = paginasVisiveis(estado.pagina, totalPaginas).map((p) =>
            `<button type="button" class="gf-pagina ${p === estado.pagina ? 'gf-pagina--atual' : ''}" data-pagina="${p}" ${p === estado.pagina ? 'aria-current="page"' : ''}>${p}</button>`
        ).join('');

        rodape.innerHTML = `
            <span class="gf-rodape-texto">Mostrando ${de} a ${ate} de ${total} ${total === 1 ? 'filial' : 'filiais'}</span>
            <div class="gf-paginacao">
                <button type="button" class="gf-pagina" data-pagina="${estado.pagina - 1}" ${estado.pagina === 1 ? 'disabled' : ''} aria-label="Página anterior">‹</button>
                ${botoesPagina}
                <button type="button" class="gf-pagina" data-pagina="${estado.pagina + 1}" ${estado.pagina === totalPaginas ? 'disabled' : ''} aria-label="Próxima página">›</button>
            </div>
            <label class="gf-por-pagina">Itens por página
                <select id="gfPorPagina" class="gf-select gf-select--curto">
                    ${OPCOES_POR_PAGINA.map((n) => `<option value="${n}" ${n === estado.porPagina ? 'selected' : ''}>${n}</option>`).join('')}
                </select>
            </label>
        `;
    }

    // ---------- Painel de detalhes ----------
    function itemPainel(icone, rotulo, valor) {
        return `
            <div class="gf-item">
                <span class="gf-item-icone">${icone}</span>
                <div class="gf-item-texto">
                    <small>${rotulo}</small>
                    <span>${escapar(valor) || '—'}</span>
                </div>
            </div>
        `;
    }

    function renderPainel() {
        const f = estado.selecionadoId ? achar(estado.selecionadoId) : null;

        if (!f) {
            painel.innerHTML = '<div class="gf-painel-vazio">Selecione uma filial para ver os detalhes.</div>';
            return;
        }

        painel.innerHTML = `
            <div class="gf-painel-topo">
                <h2>Detalhes da filial</h2>
                <button type="button" class="gf-fechar" data-acao="fechar-painel" aria-label="Fechar detalhes">${ICONES.fechar}</button>
            </div>

            <div class="gf-painel-perfil">
                <span class="gf-avatar gf-avatar--grande">${escapar(iniciais(f.nomeFantasia))}</span>
                <strong>${escapar(f.nomeFantasia)}</strong>
                <span class="gf-painel-sub">${escapar(f.cidade)} / ${escapar(f.uf)}</span>
            </div>

            <div class="gf-secao">
                <span class="gf-secao-titulo">Dados da filial</span>
                ${itemPainel(ICONES.documento, 'CNPJ', formatarCnpj(f.cnpj))}
                ${itemPainel(ICONES.predio, 'Nome fantasia', f.nomeFantasia)}
            </div>

            <div class="gf-secao">
                <span class="gf-secao-titulo">Endereço</span>
                ${itemPainel(ICONES.local, 'Logradouro', f.logradouro)}
                ${itemPainel(ICONES.local, 'Número', f.numero)}
                ${itemPainel(ICONES.local, 'Complemento', f.complemento)}
                ${itemPainel(ICONES.local, 'Bairro', f.bairro)}
                ${itemPainel(ICONES.local, 'Cidade', f.cidade)}
                ${itemPainel(ICONES.local, 'Estado', f.uf)}
                ${itemPainel(ICONES.envelope, 'CEP', formatarCep(f.cep))}
            </div>

            <div class="gf-painel-acoes">
                <button type="button" class="gf-btn gf-btn--contorno-azul" data-acao="editar-painel">${ICONES.editar} Editar</button>
                <button type="button" class="gf-btn gf-btn--contorno-vermelho" data-acao="excluir-painel">${ICONES.lixeira} Excluir</button>
            </div>
        `;
    }

    function atualizar() {
        atualizarFiltros();
        renderTabela();
        renderPainel();
    }

    function selecionar(id) {
        estado.selecionadoId = id === null ? null : String(id);
        renderTabela();
        renderPainel();
    }

    // ---------- Ações ----------
    const proximoId = () => Math.max(0, ...estado.lista.map((f) => Number(f.id) || 0)) + 1;

    async function salvar(dados, original) {
        let registro = original ? { ...original, ...dados } : { id: proximoId(), ...dados };

        if (aoSalvar) {
            const retorno = await aoSalvar(registro, original ?? null);
            if (retorno && typeof retorno === 'object') registro = { ...registro, ...retorno };
        }

        if (original) {
            estado.lista = estado.lista.map((f) => (String(f.id) === String(original.id) ? registro : f));
        } else {
            estado.lista.unshift(registro);
            estado.pagina = 1;
        }

        estado.selecionadoId = String(registro.id);
        atualizar();
    }

    async function remover(filial) {
        try {
            if (aoExcluir) await aoExcluir(filial);
        } catch (erro) {
            console.error('Erro ao excluir filial:', erro);
            window.alert('Não foi possível excluir a filial. Tente novamente.');
            return;
        }

        const id = String(filial.id);
        estado.lista = estado.lista.filter((f) => String(f.id) !== id);
        estado.marcados.delete(id);
        if (estado.selecionadoId === id) {
            estado.selecionadoId = estado.lista[0] ? String(estado.lista[0].id) : null;
        }
        atualizar();
    }

    const abrirEdicao = (filial) => abrirModalFilial({ filial, aoSalvar: (dados) => salvar(dados, filial) });
    const abrirExclusao = (filial) => abrirModalExcluirFilial({ aoConfirmar: () => remover(filial) });

    // ---------- Eventos ----------
    $('#gfNova').addEventListener('click', () => {
        window.location.hash = rotaAdicionarFilial;
    });

    $('#gfBusca').addEventListener('input', (e) => {
        estado.busca = e.target.value;
        estado.pagina = 1;
        renderTabela();
    });

    selectUf.addEventListener('change', () => {
        estado.uf = selectUf.value;
        estado.cidade = '';
        estado.pagina = 1;
        atualizarFiltros();
        renderTabela();
    });

    selectCidade.addEventListener('change', () => {
        estado.cidade = selectCidade.value;
        estado.pagina = 1;
        renderTabela();
    });

    marcarTodos.addEventListener('change', () => {
        const filtradas = filtrar();
        const inicio = (estado.pagina - 1) * estado.porPagina;
        filtradas.slice(inicio, inicio + estado.porPagina).forEach((f) => {
            if (marcarTodos.checked) estado.marcados.add(String(f.id));
            else estado.marcados.delete(String(f.id));
        });
        renderTabela();
    });

    corpo.addEventListener('click', (e) => {
        const linha = e.target.closest('tr[data-id]');
        if (!linha) return;

        const id = linha.dataset.id;
        const acao = e.target.closest('[data-acao]')?.dataset.acao;
        const filial = achar(id);
        if (!filial) return;

        if (acao === 'marcar') {
            if (e.target.checked) estado.marcados.add(id);
            else estado.marcados.delete(id);
            renderTabela();
            return;
        }
        if (acao === 'editar') { abrirEdicao(filial); return; }
        if (acao === 'excluir') { abrirExclusao(filial); return; }

        selecionar(id);
    });

    rodape.addEventListener('click', (e) => {
        const botao = e.target.closest('[data-pagina]');
        if (!botao || botao.disabled) return;
        estado.pagina = Number(botao.dataset.pagina);
        renderTabela();
    });

    rodape.addEventListener('change', (e) => {
        if (e.target.id !== 'gfPorPagina') return;
        estado.porPagina = Number(e.target.value);
        estado.pagina = 1;
        renderTabela();
    });

    painel.addEventListener('click', (e) => {
        const acao = e.target.closest('[data-acao]')?.dataset.acao;
        const filial = estado.selecionadoId ? achar(estado.selecionadoId) : null;

        if (acao === 'fechar-painel') selecionar(null);
        else if (acao === 'editar-painel' && filial) abrirEdicao(filial);
        else if (acao === 'excluir-painel' && filial) abrirExclusao(filial);
    });

    atualizar();
    return raiz;
}