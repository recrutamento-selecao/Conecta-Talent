import {dashboardDados} from '../utils/dashboardDados.js';
import { criarSidebar } from '../components/sidebar.js';

function criarHeaderSaudacao(nome) {
    const header = document.createElement("header");
    header.classList.add("header-saudacao");
    header.innerHTML = `
        <h1>Olá, ${nome}!</h1>
        <p>Bem-vindo ao painel de empresa do Conecta Talent</p>
    `;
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

function criarTabelaVagas(vagas) {
    const card = document.createElement("div");
    card.classList.add("tabela-card", "card-vagas");
    
    card.innerHTML = `
        <div class="card-painel-header">
            <div>
                <h3>Vagas Cadastradas</h3>
                <small>Gerenciamento dos processos seletivos abertos</small>
            </div>
            <a href="#gerenciar-vagas" class="link-acao">Ver todas as vagas →</a>
        </div>
        <div class="tabela-responsive">
            <table class="tabela-empresas">
                <thead>
                    <tr>
                        <th>CARGO</th>
                        <th>ÁREA</th>
                        <th>STATUS</th>
                        <th>CANDIDATOS</th>
                        <th>ETAPA ATUAL</th>
                        <th class="text-right">AÇÕES</th>
                    </tr>
                </thead>
                <tbody>
                    ${vagas.map(v => `
                        <tr>
                            <td><strong>${v.cargo}</strong></td>
                            <td>${v.area}</td>
                            <td><span class="badge status-${v.classeStatus}">${v.status}</span></td>
                            <td><strong>${v.candidatos}</strong></td>
                            <td><span class="ponto-etapa ${v.corEtapa}">●</span> ${v.etapa}</td>
                            <td class="text-right">
                                <a href="#gerenciar-vagas" class="btn-icone" title="Gerenciar">⋮</a>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
        <div class="card-painel-footer">
            <span>Exibindo ${vagas.length} vagas cadastradas</span>
            <span class="badge-subtil verde">● ${vagas.filter(v=>v.classeStatus==='ativa').length} vagas com status ativo nesta lista</span>
        </div>
    `;
    return card;
}

function criarCardRecrutadores(recrutadores) {
    const card = document.createElement("div");
    card.classList.add("tabela-card", "card-recrutadores");

    card.innerHTML = `
        <div class="card-painel-header">
            <div>
                <h3>Recrutadores</h3>
                <small>Equipe responsável pelas seleções</small>
            </div>
            <a href="#cadastrar-recrutador" class="btn-adicionar">+ Adicionar</a>
        </div>
        <div class="lista-recrutadores">
            ${recrutadores.map(r => `
                <div class="item-recrutador">
                    <div class="recrutador-info">
                        <div class="recrutador-avatar">${r.nome.charAt(0)}</div>
                        <div>
                            <div class="recrutador-topo">
                                <strong>${r.nome}</strong> 
                            </div>
                            <p class="email-recrutador">${r.email}</p>
                        </div>
                    </div>
                    <div class="recrutador-acoes">
                        <span class="badge status-ativa">${r.status}</span>
                        <a href="#gerenciar-recrutadores" class="btn-acao-sm" title="Gerenciar">✏️</a>
                        
                    </div>
                </div>
            `).join('')}
        </div>
        <div class="card-painel-footer">
            <span>Total de recrutadores: <strong>${recrutadores.filter(r=>r.status==='Ativo').length} ativos</strong></span>
        </div>
    `;
    return card;
}

function criarGraficoDesempenho(dados) {
    const card = document.createElement("div");
    card.classList.add("tabela-card", "card-grafico");

    card.innerHTML = `
        <div class="card-painel-header">
            <div>
                <h3>Desempenho Geral</h3>
                <small>Volume de inscritos por vaga aberta</small>
            </div>
            <span class="legenda-grafico"><span class="quadrado-cor azul"></span> Candidatos Registrados</span>
        </div>
        <div class="grafico-barras-container">
            ${dados.map(d => `
                <div class="coluna-grafico">
                    <span class="valor-coluna">${d.inscritos}</span>
                    <div class="barra-fundo-vert">
                        <div class="barra-preenchida-vert azul" style="height: ${d.pct};"></div>
                    </div>
                    <span class="label-coluna">${d.area}</span>
                </div>
            `).join('')}
        </div>
        <div class="card-painel-footer">
            <span>Candidaturas nas vagas exibidas: ${dados.reduce((a,b)=>a+b.inscritos,0)}</span>
            <span class="texto-positivo">Dados registrados</span>
        </div>
    `;
    return card;
}

function criarGraficoContratacoes(dados) {
    const card = document.createElement("div");
    card.classList.add("tabela-card", "card-grafico");

    card.innerHTML = `
        <div class="card-painel-header">
            <div>
                <h3>Contratações por Mês</h3>
                <small>Evolução de novos talentos integrados</small>
            </div>
            <span class="legenda-grafico"><span class="quadrado-cor verde"></span> Finalizadas</span>
        </div>
        <div class="grafico-barras-container">
            ${dados.map(d => `
                <div class="coluna-grafico">
                    <span class="valor-coluna">${d.qtd}</span>
                    <div class="barra-fundo-vert">
                        <div class="barra-preenchida-vert verde" style="height: ${d.pct};"></div>
                    </div>
                    <span class="label-coluna">${d.mes}</span>
                </div>
            `).join('')}
        </div>
        <div class="card-painel-footer">
            <span>Total no semestre: <strong>${dados.reduce((a,b)=>a+b.qtd,0)} contratações</strong></span>
            <span class="texto-positivo">Dados registrados</span>
        </div>
    `;
    return card;
}

export function renderDashboardEmpresa(dados) {
    const DADOS_EMPRESA=dashboardDados(dados,true);
    const container = document.createElement('div');
    container.classList.add('page-dashboard-empresa');

    const sidebar = criarSidebar(DADOS_EMPRESA.usuario.perfil, DADOS_EMPRESA.usuario.nome);
    container.appendChild(sidebar);

    const main = document.createElement("main");
    main.classList.add("conteudo-principal");

    main.appendChild(criarHeaderSaudacao(DADOS_EMPRESA.usuario.nome));
    main.appendChild(criarGridKPIs(DADOS_EMPRESA.kpis));

    const gridGeral = document.createElement("div");
    gridGeral.classList.add("grid-dashboard-empresa");

    // Coluna Esquerda: Vagas e Desempenho Geral
    const colunaEsquerda = document.createElement("div");
    colunaEsquerda.classList.add("coluna-dashboard");
    colunaEsquerda.appendChild(criarTabelaVagas(DADOS_EMPRESA.vagas));
    colunaEsquerda.appendChild(criarGraficoDesempenho(DADOS_EMPRESA.desempenho));

    // Coluna Direita: Recrutadores em cima e Contratações por Mês logo abaixo
    const colunaDireita = document.createElement("div");
    colunaDireita.classList.add("coluna-dashboard");
    colunaDireita.appendChild(criarCardRecrutadores(DADOS_EMPRESA.recrutadores));
    colunaDireita.appendChild(criarGraficoContratacoes(DADOS_EMPRESA.contratacoesMes));

    gridGeral.appendChild(colunaEsquerda);
    gridGeral.appendChild(colunaDireita);

    main.appendChild(gridGeral);
    container.appendChild(main);

    return container;
}