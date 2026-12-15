import { mostrarMensagem, confirmarAcao } from '../utils/modais.js';
import { editarEmModal } from '../utils/modais.js';
const escaparHtml = valor => String(valor ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
import { api } from '../utils/api.js';
import { criarTabela } from '../components/table.js';
import { criarSidebar } from '../components/sidebar.js';

export function renderGerenciarRecrutadores() {
    const containerPagina = document.createElement('div');
    containerPagina.className = 'pagina-layout-dashboard';

    const sidebar = criarSidebar('empresa', 'Thaeny Soares');
    containerPagina.appendChild(sidebar);

    const conteudoPrincipal = document.createElement('main');
    conteudoPrincipal.className = 'conteudo-principal';

    const cabecalhoSecao = document.createElement('div');
    cabecalhoSecao.className = 'cabecalho-secao-acao';

    const blocoTitulos = document.createElement('div');
    const h1 = document.createElement('h1');
    h1.className = 'titulo-pagina';
    h1.textContent = 'Gerenciar Recrutadores';
    
    const pSub = document.createElement('p');
    pSub.className = 'subtitulo-pagina';
    pSub.textContent = 'Visualize, cadastre e gerencie os recrutadores das empresas.';
    
    blocoTitulos.appendChild(h1);
    blocoTitulos.appendChild(pSub);

    const btnNovo = document.createElement('button');
    btnNovo.type = 'button';
    btnNovo.className = 'btn-primario';
    btnNovo.innerHTML = `+ Novo recrutador`;
    btnNovo.addEventListener('click', () => {
        // Redireciona para a rota de cadastro de recrutador
        window.location.hash = '#cadastrar-recrutador';
    });

    cabecalhoSecao.appendChild(blocoTitulos);
    cabecalhoSecao.appendChild(btnNovo);
    conteudoPrincipal.appendChild(cabecalhoSecao);

    // Dados base completos com permissões mockadas para cada recrutador
    const dadosRecrutadores = [];

    // Extrair opções únicas para os filtros dinamicamente
    const empresasUnicas = [...new Set(dadosRecrutadores.map(item => item.empresa))];
    const statusUnicos = ['Ativo', 'Inativo'];
    const cargosUnicos = [...new Set(dadosRecrutadores.map(item => item.cargo))];

    // Barra de Filtros Interativa
    const barraFiltros = document.createElement('div');
    barraFiltros.className = 'barra-filtros-tabela';
    barraFiltros.innerHTML = `
        <div class="filtro-busca">
            <input type="text" placeholder="Buscar por nome, e-mail ou empresa..." id="input-busca-recrutador" />
        </div>
        <div class="filtro-selects">
            <select id="filtro-empresa">
                <option value="">Empresa: Todas</option>
                ${empresasUnicas.map(emp => `<option value="${emp}">${emp}</option>`).join('')}
            </select>
            <select id="filtro-status">
                <option value="">Status: Todos</option>
                ${statusUnicos.map(st => `<option value="${st}">${st}</option>`).join('')}
            </select>
            <select id="filtro-cargo">
                <option value="">Cargo: Todos</option>
                ${cargosUnicos.map(cg => `<option value="${cg}">${cg}</option>`).join('')}
            </select>
        </div>
    `;
    conteudoPrincipal.appendChild(barraFiltros);

    const layoutGrid = document.createElement('div');
    layoutGrid.className = 'layout-tabela-detalhes';

    const containerTabelaWrapper = document.createElement('div');
    containerTabelaWrapper.className = 'container-tabela-principal';
    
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
                    <div class="avatar-iniciais">${escaparHtml(item.iniciais)}</div>
                    <div class="info-texto-tabela">
                        <strong>${escaparHtml(valor)}</strong>
                        <span>${escaparHtml(item.cargo)}</span>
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
                const classeStatus = valor.toLowerCase() === 'ativo' ? 'badge-ativo' : (valor.toLowerCase() === 'pendente' ? 'badge-pendente' : 'badge-inativo');
                badge.className = `badge-status ${classeStatus}`;
                badge.textContent = valor;
                return badge;
            }
        },
        { chave: 'ultimoAcesso', titulo: 'Último acesso' }
    ];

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
                        <div class="item-info"><span class="rotulo-info">E-mail</span><span class="valor-info">${escaparHtml(item.email)}</span></div>
                        <div class="item-info"><span class="rotulo-info">Telefone</span><span class="valor-info">${escaparHtml(item.telefone)}</span></div>
                        <div class="item-info"><span class="rotulo-info">Cargo</span><span class="valor-info">${escaparHtml(item.cargo)}</span></div>
                        <div class="item-info"><span class="rotulo-info">Empresa</span><span class="valor-info">${escaparHtml(item.empresa)}</span></div>
                        <div class="item-info"><span class="rotulo-info">Data de cadastro</span><span class="valor-info">${escaparHtml(item.dataCadastro)}</span></div>
                        <div class="item-info"><span class="rotulo-info">Último acesso</span><span class="valor-info">${escaparHtml(item.ultimoAcesso)}</span></div>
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

                const htmlPermissoes = listaOpcoesPermissao.map(p => {
                    const ativo = permissoesRecrutador[p.chave];
                    return `
                        <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; border: 1px solid ${ativo ? '#e2e8f0' : '#f1f5f9'}; background-color: ${ativo ? '#ffffff' : '#f8fafc'}; border-radius: 8px; margin-bottom: 6px; text-align: left; width: 100%; box-sizing: border-box; opacity: ${ativo ? '1' : '0.6'};">
                            <div style="display: flex; flex-direction: column; gap: 2px;">
                                <strong style="font-size: 13px; color: #0f172a; font-weight: 500;">${p.titulo}</strong>
                                <span style="font-size: 11px; color: #64748b;">${p.desc}</span>
                            </div>
                            <span style="font-size: 12px; font-weight: 600; padding: 3px 8px; border-radius: 4px; background-color: ${ativo ? '#dcfce7' : '#fee2e2'}; color: ${ativo ? '#166534' : '#991b1b'};">
                                <input type="checkbox" data-permissao="${p.chave}" ${ativo ? 'checked' : ''} aria-label="${p.titulo}">
                            </span>
                        </div>
                    `;
                }).join('');

                corpoDetalhes.innerHTML = `
                    <div style="width: 100%; display: flex; flex-direction: column; text-align: left;">
                        <span style="font-size: 12px; color: #64748b; margin-bottom: 10px; display: block;">Módulos com acesso liberado para este recrutador:</span>
                        <div style="display: flex; flex-direction: column; gap: 2px;">
                            ${htmlPermissoes}
                        </div>
                        <button type="button" class="btn-secundario" id="salvar-permissoes">Salvar permissões</button>
                    </div>
                `;
                corpoDetalhes.querySelector('#salvar-permissoes').onclick = async (e) => {
                    e.target.disabled=true;
                    try {
                        const permissoes=Object.fromEntries([...corpoDetalhes.querySelectorAll('[data-permissao]')].map(i=>[i.dataset.permissao,i.checked]));
                        await api('/api/recrutadores/'+item.id,{method:'PUT',body:JSON.stringify({permissoes})});
                        Object.assign(permissoesRecrutador,permissoes); mostrarMensagem('Permissões salvas.');
                    } catch(erro){mostrarMensagem(erro.message);} finally{e.target.disabled=false;}
                };
            }
        }

        containerDetalhes.innerHTML = `
            <div class="cabecalho-detalhes">
                <h3>Detalhes do recrutador</h3>
                <button type="button" class="btn-fechar-painel" id="fechar-painel">✕</button>
            </div>
            <div class="corpo-detalhes">
                <div class="avatar-grande">${escaparHtml(item.iniciais)}</div>
                <h4 class="nome-destaque">${escaparHtml(item.nome)}</h4>
                <p class="sub-destaque">${escaparHtml(item.cargo)} na ${escaparHtml(item.empresa)}</p>
                <div class="status-centralizado"><span class="badge-status badge-ativo">${item.status}</span></div>

                <div class="abas-detalhes">
                    <button class="aba-btn ativo" id="aba-info">Informações</button>
                    <button class="aba-btn" id="aba-permissoes">Permissões</button>
                </div>

                <div class="corpo-detalhes-dinamico" style="width: 100%;"></div>

                <div class="rodape-acoes-detalhes" style="margin-top: 20px;">
                    <button type="button" class="btn-secundario" id="btn-editar-detalhes">Editar</button>
                    <button type="button" class="btn-perigo" id="btn-excluir-detalhes">Desativar</button>
                    <button type="button" class="btn-secundario" id="btn-reenviar-acesso">Enviar link de acesso</button>
                </div>
            </div>
        `;

        // Renderizar Informações por padrão
        renderizarConteudoPainel('info');

        containerDetalhes.querySelector('#aba-info').addEventListener('click', () => renderizarConteudoPainel('info'));
        containerDetalhes.querySelector('#aba-permissoes').addEventListener('click', () => renderizarConteudoPainel('permissao'));

        containerDetalhes.querySelector('#fechar-painel').addEventListener('click', () => {
            containerDetalhes.style.display = 'none';
        });

        containerDetalhes.querySelector('#btn-editar-detalhes').addEventListener('click', () => editarRecrutador(item));

        containerDetalhes.querySelector('#btn-reenviar-acesso').addEventListener('click', async (e) => {
            if (!(await confirmarAcao('Enviar um novo link de definição de senha para este recrutador?'))) return;
            e.target.disabled = true;
            try { await api(`/api/recrutadores/${item.id}/reenviar-acesso`, {method:'POST'}); mostrarMensagem('Link de acesso enviado.'); }
            catch (erro) { mostrarMensagem(erro.message); }
            finally { e.target.disabled = false; }
        });
        containerDetalhes.querySelector('#btn-excluir-detalhes').addEventListener('click', () => {
            desativar(item);
        });
    }

    let dadosAtuais = [...dadosRecrutadores];

    let instanciaTabela = criarTabela(colunas, dadosAtuais, {
        container: containerTabelaWrapper,
        selecionavel: true,
        zebra: false,
        rodape: {
            esquerda: `Mostrando 1 a ${dadosAtuais.length} de ${dadosRecrutadores.length} recrutadores`,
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
        aoEditar: (item) => editarRecrutador(item),
        aoExcluir: (item) => {
            desativar(item);
        }
    });

    // Função de Filtragem
    function aplicarFiltros() {
        const inputBusca = document.getElementById('input-busca-recrutador');
        const selectEmpresa = document.getElementById('filtro-empresa');
        const selectStatus = document.getElementById('filtro-status');
        const selectCargo = document.getElementById('filtro-cargo');

        const termoBusca = inputBusca ? inputBusca.value.toLowerCase().trim() : '';
        const empresaSelecionada = selectEmpresa ? selectEmpresa.value : '';
        const statusSelecionado = selectStatus ? selectStatus.value : '';
        const cargoSelecionado = selectCargo ? selectCargo.value : '';

        dadosAtuais = dadosRecrutadores.filter(item => {
            const matchBusca = !termoBusca || 
                               item.nome.toLowerCase().includes(termoBusca) ||
                               item.email.toLowerCase().includes(termoBusca) ||
                               item.empresa.toLowerCase().includes(termoBusca);
            
            const matchEmpresa = !empresaSelecionada || item.empresa === empresaSelecionada;
            const matchStatus = !statusSelecionado || item.status === statusSelecionado;
            const matchCargo = !cargoSelecionado || item.cargo === cargoSelecionado;

            return matchBusca && matchEmpresa && matchStatus && matchCargo;
        });

        instanciaTabela.atualizar(dadosAtuais);
    }

    // Associar os eventos aos filtros
    setTimeout(() => {
        const inputBusca = document.getElementById('input-busca-recrutador');
        const selectEmpresa = document.getElementById('filtro-empresa');
        const selectStatus = document.getElementById('filtro-status');
        const selectCargo = document.getElementById('filtro-cargo');

        if (inputBusca) inputBusca.addEventListener('input', aplicarFiltros);
        if (selectEmpresa) selectEmpresa.addEventListener('change', aplicarFiltros);
        if (selectStatus) selectStatus.addEventListener('change', aplicarFiltros);
        if (selectCargo) selectCargo.addEventListener('change', aplicarFiltros);
    }, 50);

    containerTabelaWrapper.addEventListener('click', (e) => {
        const linha = e.target.closest('tr');
        if (linha && !e.target.closest('button') && !e.target.closest('input')) {
            const indexTR = Array.from(linha.parentNode.children).indexOf(linha);
            if (indexTR >= 0 && dadosAtuais[indexTR]) {
                mostrarDetalhesRecrutador(dadosAtuais[indexTR]);
            }
        }
    });

    async function carregarRecrutadores() {
        try {
            const registros = await api('/api/recrutadores');
            dadosRecrutadores.splice(0, dadosRecrutadores.length, ...registros.map(r => ({
                id: r.id_recrutador, nome: r.nome || '', email: r.email || '',
                iniciais: (r.nome || '').split(' ').slice(0, 2).map(p => p[0] || '').join('').toUpperCase(),
                cargo: r.cargo || '', empresa: '', status: r.ativo ? 'Ativo' : 'Inativo',
                ultimoAcesso: r.ultimoAcesso ? new Date(r.ultimoAcesso).toLocaleString('pt-BR') : '—', telefone: r.telefone || '—', dataCadastro: r.dataCadastro ? new Date(r.dataCadastro).toLocaleDateString('pt-BR') : '—', permissoes: r.permissoes || {}
            })));
            aplicarFiltros();
        } catch (erro) {
            const aviso = document.createElement('p');
            aviso.textContent = erro.message;
            conteudoPrincipal.prepend(aviso);
        }
    }
    async function editarRecrutador(item) {
        const resultado = await editarEmModal({
            titulo: 'Editar recrutador', mensagem: 'Atualize os dados e o status do recrutador.',
            campos: [
                {nome:'nome',rotulo:'Nome completo',valor:item.nome,obrigatorio:true},
                {nome:'email',rotulo:'E-mail',tipo:'email',valor:item.email,obrigatorio:true},
                {nome:'cargo',rotulo:'Cargo',valor:item.cargo,obrigatorio:true},
                {nome:'telefone',rotulo:'Telefone',tipo:'tel',valor:item.telefone === '—' ? '' : item.telefone.split(',')[0]},
                {nome:'ativo',rotulo:'Status',valor:String(item.status==='Ativo'),opcoes:[['true','Ativo'],['false','Inativo']]}
            ],
            salvar: dados => {
                const anterior = item.telefone === '—' ? '' : item.telefone.split(',')[0];
                if (dados.telefone.replace(/\D/g,'').replace(/^55(?=\d{10,11}$)/,'') === anterior.replace(/\D/g,'').replace(/^55(?=\d{10,11}$)/,'')) delete dados.telefone;
                return api('/api/recrutadores/'+item.id,{method:'PUT',body:JSON.stringify({...dados,ativo:dados.ativo==='true'})});
            }
        });
        if(resultado) { containerDetalhes.style.display='none'; await carregarRecrutadores(); mostrarMensagem('Recrutador atualizado com sucesso.'); }
    }
    async function desativar(item) {
        if (!await confirmarAcao(`Desativar ${item.nome}?`)) return;
        try {
            await api('/api/recrutadores/' + item.id, { method: 'DELETE' });
            containerDetalhes.style.display = 'none';
            await carregarRecrutadores();
        } catch (erro) { mostrarMensagem(erro.message); }
    }
    carregarRecrutadores();
    return containerPagina;
}