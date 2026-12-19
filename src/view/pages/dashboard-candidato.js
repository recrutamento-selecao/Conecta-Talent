import {nomeUsuario,escapar,dataBR,local} from '../utils/painelDados.js';
import {api} from '../utils/api.js';
import {mostrarMensagem} from '../utils/modais.js';
import { criarSidebar } from '../components/sidebar.js';

function obterInicialEmpresa(nomeEmpresa) {
    if (!nomeEmpresa) return "?";
    const primeiroNome = nomeEmpresa.trim().split(" ")[0];
    return primeiroNome.charAt(0).toUpperCase();
}

function criarHeaderSaudacao(nome) {
    const header = document.createElement("header");
    header.classList.add("header-saudacao");

    const titulo = document.createElement("h1");
    titulo.textContent = `Bem-vindo, ${nome}!`;

    const sub = document.createElement("p");
    sub.textContent = "Acompanhe suas candidaturas e descubra novas oportunidades.";

    header.appendChild(titulo);
    header.appendChild(sub);

    return header;
}

function criarBannerBoasVindas() {
    const banner = document.createElement("section");
    banner.classList.add("banner-boas-vindas");

    banner.innerHTML = `
        <img class="banner-imagem" src="assets/images/banner-candidato.png" alt="Banner Candidato">
        <div class="banner-conteudo">
            <h2>Dê o próximo passo na sua carreira</h2>
            <p>Complete seu perfil, candidate-se às vagas e acompanhe suas oportunidades.</p>
            <button class="btn-primario">Editar meu perfil</button>
        </div>
    `;

    return banner;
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
            <div class="kpi-status positivo">
                <span>${kpi.destaque}</span>
                <small>${kpi.subtexto}</small>
            </div>
        `;

        section.appendChild(card);
    });

    return section;
}

function criarGridInferior(candidaturas, vagas) {
    const section = document.createElement("section");
    section.classList.add("grid-dashboard-candidato");

    const cardCandidaturas = document.createElement("div");
    cardCandidaturas.classList.add("tabela-card");

    const headerCand = document.createElement("div");
    headerCand.classList.add("card-painel-header");
    headerCand.innerHTML = `
        <h3>Candidaturas Recentes</h3>
        <a href="#minhas-candidaturas" class="link-ver-todas">Ver todas →</a>
    `;

    const tabela = document.createElement("table");
    tabela.classList.add("tabela-empresas");

    tabela.innerHTML = `
        <thead>
            <tr>
                <th>VAGA / EMPRESA</th>
                <th>STATUS</th>
                <th>DATA</th>
            </tr>
        </thead>
        <tbody>
            ${candidaturas.map(item => `
                <tr>
                    <td>
                        <div class="vaga-detalhes">
                            <strong>${escapar(item.cargo)}</strong>
                            <small>${escapar(item.empresa)} • ${escapar(item.local)}</small>
                        </div>
                    </td>
                    <td>
                        <span class="badge ${item.classeStatus}">${escapar(item.status)}</span>
                    </td>
                    <td class="coluna-data">${item.data}</td>
                </tr>
            `).join('')}
        </tbody>
    `;

    cardCandidaturas.appendChild(headerCand);
    cardCandidaturas.appendChild(tabela);if(!candidaturas.length){const p=document.createElement('p');p.textContent='Você ainda não enviou candidaturas.';cardCandidaturas.append(p);}

    const cardVagas = document.createElement("div");
    cardVagas.classList.add("tabela-card");

    const headerVagas = document.createElement("div");
    headerVagas.classList.add("card-painel-header");
    headerVagas.innerHTML = `
        <h3>Vagas disponíveis</h3>
        <a href="#candidato-vagas" class="link-ver-todas">Ver todas →</a>
    `;

    const listaVagas = document.createElement("div");
    listaVagas.classList.add("lista-vagas-recomendadas");

    vagas.forEach(vaga => {
        const itemVaga = document.createElement("div");
        itemVaga.classList.add("item-vaga-candidato");

        const inicial = obterInicialEmpresa(vaga.empresa);

        const avatarHTML = vaga.logo 
            ? `<img class="vaga-avatar-img" src="${vaga.logo}" alt="Logo ${escapar(vaga.empresa)}">`
            : `<div class="vaga-avatar-admin">${inicial}</div>`;

        itemVaga.innerHTML = `
            ${avatarHTML}
            <div class="vaga-info-admin">
                <strong>${escapar(vaga.cargo)}</strong>
                <small>${escapar(vaga.empresa)} • ${escapar(vaga.local)}</small>
            </div>
            <button class="btn-acao-salvar" title="Salvar vaga" aria-label="Salvar vaga">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                </svg>
            </button>
        `;

        const btnSalvar = itemVaga.querySelector(".btn-acao-salvar");
        btnSalvar.classList.toggle('salvo',vaga.salva);btnSalvar.setAttribute('aria-pressed',String(vaga.salva));
        btnSalvar.addEventListener("click", async e=>{e.stopPropagation();btnSalvar.disabled=true;try{await api('/api/candidatos/favoritos/'+vaga.id,{method:vaga.salva?'DELETE':'PUT'});vaga.salva=!vaga.salva;btnSalvar.classList.toggle('salvo',vaga.salva);btnSalvar.setAttribute('aria-pressed',String(vaga.salva));const k=document.querySelectorAll('.kpi-valor')[3];if(k)k.textContent=Number(k.textContent)+(vaga.salva?1:-1);}catch(err){mostrarMensagem(err.message);}finally{btnSalvar.disabled=false;}});


        listaVagas.appendChild(itemVaga);
    });

    cardVagas.appendChild(headerVagas);
    cardVagas.appendChild(listaVagas);if(!vagas.length){const p=document.createElement('p');p.textContent='Nenhuma vaga disponível no momento.';cardVagas.append(p);}

    section.appendChild(cardCandidaturas);
    section.appendChild(cardVagas);

    return section;
}

// Exporta a função que o router.js espera encontrar
export function renderDashboardCandidato([cs=[],fs=[],vs=[]]=[]) {
 const DADOS_CANDIDATO={usuario:{nome:nomeUsuario(),perfil:'candidato'},kpis:[
 {titulo:'Candidaturas',valor:cs.length,destaque:'',subtexto:''},
 {titulo:'Entrevistas agendadas',valor:cs.flatMap(c=>c.entrevista||[]).filter(e=>e.status==='Agendada'&&new Date(e.inicio)>new Date()).length,destaque:'',subtexto:''},
 {titulo:'Em andamento',valor:cs.filter(c=>['Em processo','Aprovada'].includes(c.status_candidatura)).length,destaque:'',subtexto:''},
 {titulo:'Vagas salvas',valor:fs.length,destaque:'',subtexto:''}],
 candidaturasRecentes:cs.slice(0,5).map(c=>({cargo:c.vaga?.titulo_vaga||'Vaga',empresa:c.vaga?.unidade?.nome_fantasia||'',local:local(c.vaga?.unidade?.endereco),status:c.status_candidatura,classeStatus:'em-analise',data:dataBR(c.data_candidatura)})),
 vagasRecomendadas:vs.filter(v=>!cs.some(c=>c.id_vaga===v.id_vaga)).slice(0,5).map(v=>({id:v.id_vaga,cargo:v.titulo_vaga,empresa:v.unidade?.nome_fantasia||'',local:local(v.unidade?.endereco),salva:fs.some(f=>f.id_vaga===v.id_vaga)}))};

    const container = document.createElement('div');
    container.classList.add('page-dashboard-candidato');

    // Cria a sidebar do candidato
    const sidebar = criarSidebar(DADOS_CANDIDATO.usuario.perfil, DADOS_CANDIDATO.usuario.nome);
    container.appendChild(sidebar);

    // Cria a área de conteúdo principal
    const main = document.createElement("main");
    main.classList.add("conteudo-principal");

    main.appendChild(criarHeaderSaudacao(DADOS_CANDIDATO.usuario.nome));
    main.appendChild(criarBannerBoasVindas());main.querySelector('.btn-primario').onclick=()=>location.hash='#meus-dados-candidato';
    main.appendChild(criarGridKPIs(DADOS_CANDIDATO.kpis));
    main.appendChild(criarGridInferior(DADOS_CANDIDATO.candidaturasRecentes, DADOS_CANDIDATO.vagasRecomendadas));

    container.appendChild(main);

    return container;
}