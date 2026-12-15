import {dashboardDados} from '../utils/dashboardDados.js';
import { criarSidebar } from '../components/sidebar.js';

function criarHeaderSaudacao(nome) {
    const header = document.createElement("header");
    header.classList.add("header-saudacao");

    const titulo = document.createElement("h1");
    titulo.textContent = `Olá, ${nome}!`;

    const sub = document.createElement("p");
    sub.textContent = "Bem-vindo ao painel de recrutador do Conecta Talent";

    header.appendChild(titulo);
    header.appendChild(sub);

    return header;
}

function criarGridKPIs(kpis) {
    const section = document.createElement("section");
    section.classList.add("kpi-grid");

    kpis.forEach(kpi => {
        const card = document.createElement("div");
        card.classList.add("kpi-card");

        card.innerHTML = `
            <span class="kpi-titulo">${kpi.titulo}</span>
            <div class="kpi-valor">${kpi.valor}</div>
            <div class="kpi-status ${kpi.tipo}">
                <span>${kpi.destaque}</span>
                <small>${kpi.subtexto}</small>
            </div>
        `;

        section.appendChild(card);
    });

    return section;
}

function criarSecaoIntermedia(dados) {
    const section = document.createElement("section");
    section.classList.add("grid-secao-intermedia");

    const cardEtapas = document.createElement("div");
    cardEtapas.classList.add("tabela-card", "card-etapas");
    
    cardEtapas.innerHTML = `<div class="card-painel-header"><h3>Candidaturas por etapa</h3><span class="badge-total">${dados.total} Total</span></div><div class="lista-progresso-etapas">${dados.etapas.map(e=>`<div class="item-etapa"><div class="etapa-info"><span class="etapa-nome">${e.nome} (${e.n})</span><strong>${e.pct}%</strong></div><div class="barra-fundo"><div class="barra-preenchimento verde" style="width:${e.pct}%"></div></div></div>`).join('')}</div>`;
    const containerAcoes = document.createElement("div");
    containerAcoes.classList.add("grid-acoes-rapidas");

    const cardCriar = document.createElement("div");
    cardCriar.classList.add("tabela-card", "card-acao-rapida");
    cardCriar.innerHTML = `
        <div class="icone-acao-wrapper azul">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
        </div>
        <h3>Criar Nova Vaga</h3>
        <p>Publique uma nova oportunidade e comece a receber candidatos qualificados.</p>
        <a href="#criar-vaga" class="btn-acao-primario">Criar Vaga</a>
    `;

    const cardGerenciar = document.createElement("div");
    cardGerenciar.classList.add("tabela-card", "card-acao-rapida");
    cardGerenciar.innerHTML = `
        <div class="icone-acao-wrapper verde">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <line x1="8" y1="6" x2="21" y2="6"></line>
                <line x1="8" y1="12" x2="21" y2="12"></line>
                <line x1="8" y1="18" x2="21" y2="18"></line>
                <line x1="3" y1="6" x2="3.01" y2="6"></line>
                <line x1="3" y1="12" x2="3.01" y2="12"></line>
                <line x1="3" y1="18" x2="3.01" y2="18"></line>
            </svg>
        </div>
        <h3>Gerenciar Vagas</h3>
        <p>Visualize, edite e acompanhe o status das suas vagas publicadas.</p>
        <a href="#minhas-vagas-recrutador" class="btn-acao-secundario">Ver Vagas</a>
    `;

    containerAcoes.appendChild(cardCriar);
    containerAcoes.appendChild(cardGerenciar);

    section.appendChild(cardEtapas);
    section.appendChild(containerAcoes);

    return section;
}

function criarGridInferior(vagas, entrevistas) {
    const section = document.createElement("section");
    section.classList.add("grid-dashboard-recrutador");

    const cardVagas = document.createElement("div");
    cardVagas.classList.add("tabela-card");

    const headerVagas = document.createElement("div");
    headerVagas.classList.add("card-painel-header");
    headerVagas.innerHTML = `<h3>Vagas mais Candidatadas</h3>`;

    const tabela = document.createElement("table");
    tabela.classList.add("tabela-empresas");
    tabela.innerHTML = `
        <thead>
            <tr>
                <th>VAGA</th>
                <th>CANDIDATOS</th>
                <th>EM PROCESSO</th>
                <th>TAXA DE CONVERSÃO</th>
            </tr>
        </thead>
        <tbody>
            ${vagas.map(item => `
                <tr>
                    <td><strong>${item.cargo}</strong></td>
                    <td>${item.candidatos}</td>
                    <td>${item.emProcesso}</td>
                    <td><strong>${item.conversao}</strong></td>
                </tr>
            `).join('')}
        </tbody>
    `;

    cardVagas.appendChild(headerVagas);
    cardVagas.appendChild(tabela);

    const cardEntrevistas = document.createElement("div");
    cardEntrevistas.classList.add("tabela-card");

    const headerEntrevistas = document.createElement("div");
    headerEntrevistas.classList.add("card-painel-header");
    headerEntrevistas.innerHTML = `<h3>Próximas Entrevistas</h3><a href="#proximas-entrevistas">Ver agenda</a>`;

    const listaEntrevistas = document.createElement("div");
    listaEntrevistas.classList.add("lista-entrevistas");

    entrevistas.forEach(item => {
        const itemEntrevista = document.createElement("div");
        itemEntrevista.classList.add("item-entrevista");

        itemEntrevista.innerHTML = `
            <div class="entrevista-info">
                <strong>${item.candidato}</strong>
                <small>${item.cargo}</small>
            </div>
            <div class="entrevista-detalhes">
                <span class="data-hora">${item.dataHora}</span>
                <span class="badge ${item.classeStatus}">${item.status}</span>
            </div>
        `;
        listaEntrevistas.appendChild(itemEntrevista);
    });

    cardEntrevistas.appendChild(headerEntrevistas);
    cardEntrevistas.appendChild(listaEntrevistas);

    section.appendChild(cardVagas);
    section.appendChild(cardEntrevistas);

    return section;
}

// Exporta a função que o router.js vai chamar
export function renderDashboardRecrutador(dados) {
    const DADOS_RECRUTADOR=dashboardDados(dados,false);
    const container = document.createElement('div');
    container.classList.add('page-dashboard-recrutador');

    // Cria a sidebar do recrutador
    const sidebar = criarSidebar(DADOS_RECRUTADOR.usuario.perfil, DADOS_RECRUTADOR.usuario.nome);
    container.appendChild(sidebar);

    // Cria a área de conteúdo principal
    const main = document.createElement("main");
    main.classList.add("conteudo-principal");

    main.appendChild(criarHeaderSaudacao(DADOS_RECRUTADOR.usuario.nome));
    main.appendChild(criarGridKPIs(DADOS_RECRUTADOR.kpis));
    main.appendChild(criarSecaoIntermedia(DADOS_RECRUTADOR));
    main.appendChild(criarGridInferior(DADOS_RECRUTADOR.vagasMaisCandidatadas, DADOS_RECRUTADOR.proximasEntrevistas));

    container.appendChild(main);

    return container;
}