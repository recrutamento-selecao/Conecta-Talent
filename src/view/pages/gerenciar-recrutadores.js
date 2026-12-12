import { criarTabela } from '../components/table.js';
import { criarSidebar } from '../components/sidebar.js';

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
                // Ignora chaves que não são JSON
            }
        }
    }
    return '';
}

function obterNomeEmpresaLogada() {
    try {
        const userRaw = localStorage.getItem('user') || localStorage.getItem('usuario');
        if (userRaw) {
            const user = JSON.parse(userRaw);
            return (
                user?.user_metadata?.nomeFantasia ||
                user?.user_metadata?.nomeEmpresa ||
                user?.user_metadata?.name ||
                'Empresa'
            );
        }
    } catch {
        // Ignora falha de parse
    }
    return 'Empresa';
}

export function renderGerenciarRecrutadores() {
    const containerPagina = document.createElement('div');
    containerPagina.className = 'pagina-layout-dashboard';

    const sidebar = criarSidebar('empresa', obterNomeEmpresaLogada());
    containerPagina.appendChild(sidebar);

    const conteudoPrincipal = document.createElement('main');
    conteudoPrincipal.className = 'conteudo-principal';
    conteudoPrincipal.style.cssText = `
        flex: 1;
        width: 100%;
        box-sizing: border-box;
    `;

    const cabecalhoSecao = document.createElement('div');
    cabecalhoSecao.className = 'cabecalho-secao-acao';
    cabecalhoSecao.style.cssText = `
        display: flex;
        justify-content: space-between;
        align-items: center;
        width: 100%;
        max-width: none;
        gap: 1rem;
    `;

    const blocoTitulos = document.createElement('div');
    blocoTitulos.style.flex = '1';

    const h1 = document.createElement('h1');
    h1.className = 'titulo-pagina';
    h1.textContent = 'Gerenciar Recrutadores';

    const pSub = document.createElement('p');
    pSub.className = 'subtitulo-pagina';
    pSub.textContent = 'Visualize, cadastre e gerencie os recrutadores vinculados à sua empresa.';

    blocoTitulos.appendChild(h1);
    blocoTitulos.appendChild(pSub);

    const btnNovo = document.createElement('button');
    btnNovo.type = 'button';
    btnNovo.className = 'btn-primario';
    btnNovo.style.cssText = `
        margin-left: auto;
        flex-shrink: 0;
    `;
    btnNovo.innerHTML = `+ Novo recrutador`;
    btnNovo.addEventListener('click', () => {
        window.location.hash = '#cadastrar-recrutador';
    });

    cabecalhoSecao.appendChild(blocoTitulos);
    cabecalhoSecao.appendChild(btnNovo);
    conteudoPrincipal.appendChild(cabecalhoSecao);

    let dadosRecrutadores = [];
    let dadosAtuais = [];
    let instanciaTabela = null;

    // Barra de Filtros Interativa
    const barraFiltros = document.createElement('div');
    barraFiltros.className = 'barra-filtros-tabela';
    barraFiltros.style.cssText = `
        width: 100%;
        max-width: none;
        box-sizing: border-box;
    `;
    barraFiltros.innerHTML = `
        <div class="filtro-busca">
            <input type="text" placeholder="Buscar por nome, e-mail ou cargo..." id="input-busca-recrutador" />
        </div>
        <div class="filtro-selects">
            <select id="filtro-status">
                <option value="">Status: Todos</option>
            </select>
            <select id="filtro-cargo">
                <option value="">Cargo: Todos</option>
            </select>
        </div>
    `;
    conteudoPrincipal.appendChild(barraFiltros);

    const layoutGrid = document.createElement('div');
    layoutGrid.className = 'layout-tabela-detalhes';
    layoutGrid.style.cssText = `
        width: 100%;
        max-width: none;
        box-sizing: border-box;
    `;

    const containerTabelaWrapper = document.createElement('div');
    containerTabelaWrapper.className = 'container-tabela-principal';
    containerTabelaWrapper.style.cssText = `
        flex: 1;
        min-width: 0;
        width: 100%;
    `;
    containerTabelaWrapper.innerHTML = `<p style="padding: 1.5rem; color: #64748b;">Carregando recrutadores da empresa...</p>`;

    const containerDetalhes = document.createElement('div');
    containerDetalhes.className = 'painel-detalhes-lateral';
    containerDetalhes.style.display = 'none';

    layoutGrid.appendChild(containerTabelaWrapper);
    layoutGrid.appendChild(containerDetalhes);
    conteudoPrincipal.appendChild(layoutGrid);
    containerPagina.appendChild(conteudoPrincipal);

    const colunas = [
        {
            chave: 'nome',
            titulo: 'Nome',
            ordenavel: true,
            render: (valor, item) => {
                const wrapper = document.createElement('div');
                wrapper.className = 'celula-perfil-tabela';
                wrapper.innerHTML = `
                    <div class="avatar-iniciais">${item.iniciais}</div>
                    <div class="info-texto-tabela">
                        <strong>${valor}</strong>
                        <span>${item.cargo}</span>
                    </div>
                `;
                return wrapper;
            }
        },
        { chave: 'email', titulo: 'E-mail', ordenavel: true },
        { chave: 'cargo', titulo: 'Cargo' },
        {
            chave: 'status',
            titulo: 'Status',
            alinhamento: 'centro',
            render: (valor) => {
                const badge = document.createElement('span');
                const classeStatus =
                    valor.toLowerCase() === 'ativo'
                        ? 'badge-ativo'
                        : valor.toLowerCase() === 'pendente'
                        ? 'badge-pendente'
                        : 'badge-inativo';
                badge.className = `badge-status ${classeStatus}`;
                badge.textContent = valor;
                return badge;
            }
        },
        { chave: 'ultimoAcesso', titulo: 'Último acesso' }
    ];

    function atualizarOpcoesFiltros() {
        const selectStatus = barraFiltros.querySelector('#filtro-status');
        const selectCargo = barraFiltros.querySelector('#filtro-cargo');

        const statusUnicos = [...new Set(dadosRecrutadores.map(item => item.status).filter(Boolean))];
        const cargosUnicos = [...new Set(dadosRecrutadores.map(item => item.cargo).filter(Boolean))];

        if (selectStatus) {
            selectStatus.innerHTML = `
                <option value="">Status: Todos</option>
                ${statusUnicos.map(st => `<option value="${st}">${st}</option>`).join('')}
            `;
        }

        if (selectCargo) {
            selectCargo.innerHTML = `
                <option value="">Cargo: Todos</option>
                ${cargosUnicos.map(cg => `<option value="${cg}">${cg}</option>`).join('')}
            `;
        }
    }

    async function excluirRecrutador(item) {
        if (!confirm(`Deseja realmente excluir ${item.nome}?`)) return;

        const token = obterTokenSessao();
        if (!token) {
            alert('Sessão expirada. Faça login novamente.');
            return;
        }

        try {
            const resposta = await fetch(`/recrutadores/${item.id_usuario}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const resultado = await resposta.json();
            if (!resposta.ok) {
                throw new Error(resultado.erro || 'Erro ao excluir recrutador.');
            }

            dadosRecrutadores = dadosRecrutadores.filter(r => r.id_usuario !== item.id_usuario);
            containerDetalhes.style.display = 'none';
            atualizarOpcoesFiltros();
            aplicarFiltros();
        } catch (err) {
            alert(err.message || 'Não foi possível excluir o recrutador.');
        }
    }

    function mostrarDetalhesRecrutador(item) {
        containerDetalhes.style.display = 'block';

        const permissoesRecrutador = item.permissoes || {
            gerenciar_vagas: false,
            gerenciar_candidatos: false,
            processos_seletivos: false,
            agenda: false,
            relatorios: false,
            banco_talentos: false
        };

        function renderizarConteudoPainel(abaAtiva) {
            const corpoDetalhes = containerDetalhes.querySelector('.corpo-detalhes-dinamico');
            const btnInfo = containerDetalhes.querySelector('#aba-info');
            const btnPerm = containerDetalhes.querySelector('#aba-permissoes');

            if (abaAtiva === 'info') {
                btnInfo.classList.add('ativo');
                btnPerm.classList.remove('ativo');

                corpoDetalhes.innerHTML = `
                    <div class="lista-infos-detalhes">
                        <div class="item-info"><span class="rotulo-info">E-mail</span><span class="valor-info">${item.email}</span></div>
                        <div class="item-info"><span class="rotulo-info">Telefone</span><span class="valor-info">${item.telefone}</span></div>
                        <div class="item-info"><span class="rotulo-info">Cargo</span><span class="valor-info">${item.cargo}</span></div>
                        <div class="item-info"><span class="rotulo-info">Empresa</span><span class="valor-info">${item.empresa}</span></div>
                        <div class="item-info"><span class="rotulo-info">Data de cadastro</span><span class="valor-info">${item.dataCadastro}</span></div>
                        <div class="item-info"><span class="rotulo-info">Último acesso</span><span class="valor-info">${item.ultimoAcesso}</span></div>
                    </div>
                `;
            } else {
                btnPerm.classList.add('ativo');
                btnInfo.classList.remove('ativo');

                const listaOpcoesPermissao = [
                    { chave: 'gerenciar_vagas', titulo: 'Gerenciar vagas', desc: 'Criar, editar e encerrar vagas.' },
                    { chave: 'gerenciar_candidatos', titulo: 'Gerenciar candidatos', desc: 'Visualizar e acompanhar candidatos.' },
                    { chave: 'processos_seletivos', titulo: 'Processos seletivos', desc: 'Movimentar candidatos entre etapas.' },
                    { chave: 'agenda', titulo: 'Agenda', desc: 'Criar e gerenciar entrevistas.' },
                    { chave: 'relatorios', titulo: 'Relatórios', desc: 'Visualizar relatórios de recrutamento.' },
                    { chave: 'banco_talentos', titulo: 'Banco de talentos', desc: 'Acessar o banco de talentos da empresa.' }
                ];

                const htmlPermissoes = listaOpcoesPermissao
                    .map(p => {
                        const ativo = permissoesRecrutador[p.chave];
                        return `
                            <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; border: 1px solid ${ativo ? '#e2e8f0' : '#f1f5f9'}; background-color: ${ativo ? '#ffffff' : '#f8fafc'}; border-radius: 8px; margin-bottom: 6px; text-align: left; width: 100%; box-sizing: border-box; opacity: ${ativo ? '1' : '0.6'};">
                                <div style="display: flex; flex-direction: column; gap: 2px;">
                                    <strong style="font-size: 13px; color: #0f172a; font-weight: 500;">${p.titulo}</strong>
                                    <span style="font-size: 11px; color: #64748b;">${p.desc}</span>
                                </div>
                                <span style="font-size: 12px; font-weight: 600; padding: 3px 8px; border-radius: 4px; background-color: ${ativo ? '#dcfce7' : '#fee2e2'}; color: ${ativo ? '#166534' : '#991b1b'};">
                                    ${ativo ? 'Liberado' : 'Restrito'}
                                </span>
                            </div>
                        `;
                    })
                    .join('');

                corpoDetalhes.innerHTML = `
                    <div style="width: 100%; display: flex; flex-direction: column; text-align: left;">
                        <span style="font-size: 12px; color: #64748b; margin-bottom: 10px; display: block;">Módulos com acesso liberado para este recrutador:</span>
                        <div style="display: flex; flex-direction: column; gap: 2px;">
                            ${htmlPermissoes}
                        </div>
                    </div>
                `;
            }
        }

        const badgeClasse = item.status.toLowerCase() === 'ativo' ? 'badge-ativo' : 'badge-inativo';

        containerDetalhes.innerHTML = `
            <div class="cabecalho-detalhes">
                <h3>Detalhes do recrutador</h3>
                <button type="button" class="btn-fechar-painel" id="fechar-painel">✕</button>
            </div>
            <div class="corpo-detalhes">
                <div class="avatar-grande">${item.iniciais}</div>
                <h4 class="nome-destaque">${item.nome}</h4>
                <p class="sub-destaque">${item.cargo} na ${item.empresa}</p>
                <div class="status-centralizado"><span class="badge-status ${badgeClasse}">${item.status}</span></div>

                <div class="abas-detalhes">
                    <button class="aba-btn ativo" id="aba-info">Informações</button>
                    <button class="aba-btn" id="aba-permissoes">Permissões</button>
                </div>

                <div class="corpo-detalhes-dinamico" style="width: 100%;"></div>

                <div class="rodape-acoes-detalhes" style="margin-top: 20px;">
                    <button type="button" class="btn-secundario" id="btn-editar-detalhes">Editar</button>
                    <button type="button" class="btn-perigo" id="btn-excluir-detalhes">Excluir</button>
                </div>
            </div>
        `;

        renderizarConteudoPainel('info');

        containerDetalhes.querySelector('#aba-info').addEventListener('click', () => renderizarConteudoPainel('info'));
        containerDetalhes.querySelector('#aba-permissoes').addEventListener('click', () => renderizarConteudoPainel('permissao'));

        containerDetalhes.querySelector('#fechar-painel').addEventListener('click', () => {
            containerDetalhes.style.display = 'none';
        });

        containerDetalhes.querySelector('#btn-editar-detalhes').addEventListener('click', () => {
            alert(`Editar recrutador: ${item.nome}`);
        });

        containerDetalhes.querySelector('#btn-excluir-detalhes').addEventListener('click', () => {
            excluirRecrutador(item);
        });
    }

    function renderizarTabela() {
        containerTabelaWrapper.innerHTML = '';

        if (dadosAtuais.length === 0) {
            containerTabelaWrapper.innerHTML = `
                <div style="padding: 2rem; text-align: center; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px;">
                    <p style="color: #475569; margin: 0 0 0.5rem; font-weight: 500;">Nenhum recrutador encontrado para esta empresa.</p>
                    <p style="color: #64748b; margin: 0; font-size: 0.9rem;">Clique em "+ Novo recrutador" para cadastrar o primeiro membro da equipe.</p>
                </div>
            `;
            return;
        }

        instanciaTabela = criarTabela(colunas, dadosAtuais, {
            container: containerTabelaWrapper,
            selecionavel: true,
            zebra: false,
            rodape: {
                esquerda: `Mostrando 1 a ${dadosAtuais.length} de ${dadosRecrutadores.length} recrutador(es)`,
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
            aoEditar: (item) => mostrarDetalhesRecrutador(item),
            aoExcluir: (item) => excluirRecrutador(item)
        });
    }

    function aplicarFiltros() {
        const inputBusca = barraFiltros.querySelector('#input-busca-recrutador');
        const selectStatus = barraFiltros.querySelector('#filtro-status');
        const selectCargo = barraFiltros.querySelector('#filtro-cargo');

        const termoBusca = inputBusca ? inputBusca.value.toLowerCase().trim() : '';
        const statusSelecionado = selectStatus ? selectStatus.value : '';
        const cargoSelecionado = selectCargo ? selectCargo.value : '';

        dadosAtuais = dadosRecrutadores.filter(item => {
            const matchBusca =
                !termoBusca ||
                item.nome.toLowerCase().includes(termoBusca) ||
                item.email.toLowerCase().includes(termoBusca) ||
                item.cargo.toLowerCase().includes(termoBusca);

            const matchStatus = !statusSelecionado || item.status === statusSelecionado;
            const matchCargo = !cargoSelecionado || item.cargo === cargoSelecionado;

            return matchBusca && matchStatus && matchCargo;
        });

        renderizarTabela();
    }

    async function carregarRecrutadoresDaEmpresa() {
        const token = obterTokenSessao();
        if (!token) {
            containerTabelaWrapper.innerHTML = `<p style="padding: 1.5rem; color: #991b1b;">Sessão expirada. Faça login como empresa novamente.</p>`;
            return;
        }

        try {
            const resposta = await fetch('/recrutadores', {
                method: 'GET',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const resultado = await resposta.json();
            if (!resposta.ok) {
                throw new Error(resultado.erro || 'Erro ao carregar recrutadores.');
            }

            dadosRecrutadores = Array.isArray(resultado.recrutadores) ? resultado.recrutadores : [];
            dadosAtuais = [...dadosRecrutadores];

            atualizarOpcoesFiltros();
            renderizarTabela();
        } catch (err) {
            containerTabelaWrapper.innerHTML = `<p style="padding: 1.5rem; color: #991b1b;">${err.message}</p>`;
        }
    }

    barraFiltros.querySelector('#input-busca-recrutador')?.addEventListener('input', aplicarFiltros);
    barraFiltros.querySelector('#filtro-status')?.addEventListener('change', aplicarFiltros);
    barraFiltros.querySelector('#filtro-cargo')?.addEventListener('change', aplicarFiltros);

    containerTabelaWrapper.addEventListener('click', (e) => {
        const linha = e.target.closest('tr');
        if (linha && !e.target.closest('button') && !e.target.closest('input')) {
            const indexTR = Array.from(linha.parentNode.children).indexOf(linha);
            if (indexTR >= 0 && dadosAtuais[indexTR]) {
                mostrarDetalhesRecrutador(dadosAtuais[indexTR]);
            }
        }
    });

    carregarRecrutadoresDaEmpresa();

    return containerPagina;
}
