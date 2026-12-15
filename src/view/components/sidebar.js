import {api} from '../utils/api.js';
// Mapeamento das rotas por hash para cada perfil de utilizador
const MENUS_POR_PERFIL = {
    administrador: [
        { id: "dashboard", icone: "assets/icons/home.svg", texto: "Dashboard", href: "#dashboard-administrador" },
        {
            id: "usuarios", icone: "assets/icons/users-branco.svg", texto: "Usuários",
            submenu: [
                { texto: "Gerenciar usuários", href: "#gerenciar-usuarios" }
            ]
        },
        {
            id: "planos", icone: "assets/icons/box-branco.svg", texto: "Planos",
            submenu: [
                { texto: "Gerenciar planos", href: "#gerenciar-planos" }
            ]
        },
        {
            id: "assinaturas", icone: "assets/icons/license-branco.svg", texto: "Assinaturas",
            submenu: [
                { texto: "Gerenciar assinaturas", href: "#gerenciar-assinaturas" },
                { texto: "Pagamentos", href: "#pagamentos-admin" }
            ]
        },
        {
            id: "relatorios", icone: "assets/icons/file-analytics-branco.svg", texto: "Relatórios",
            submenu: [
                { texto: "Relatório de usuários", href: "#relatorio-usuarios" },
                { texto: "Relatório de assinaturas", href: "#relatorio-assinaturas" },
                { texto: "Relatório financeiro", href: "#relatorio-financeiro" }
            ]
        },
        {
            id: "configuracao", icone: "assets/icons/settings-branco.svg", texto: "Configurações",
            submenu: [
                { texto: "Geral", href: "#configuracoes-geral" },
                { texto: "Segurança", href: "#configuracoes-seguranca" }
            ]
        }
    ],

    empresa: [
        { id: "dashboard", icone: "assets/icons/home.svg", texto: "Dashboard", href: "#dashboard-empresa" },
        {
            id: "recrutadores", icone: "assets/icons/users-branco.svg", texto: "Recrutadores",
            submenu: [
                { texto: "Gerenciar recrutadores", href: "#gerenciar-recrutadores" },
                { texto: "Gerenciar filiais", href: "#gerenciar-filiais" },
                { texto: "Adicionar filial", href: "#adicionar-filial" }
            ]
        },
        {
            id: "vagas", icone: "assets/icons/clipboard-text-branco.svg", texto: "Gestão de vagas",
            submenu: [
                { texto: "Gerenciar vagas", href: "#gerenciar-vagas" },
                { texto: "Candidaturas recebidas", href: "#candidaturas-recebidas-empresa" },
                { texto: "Agenda de entrevistas", href: "#proximas-entrevistas" }
            ]
        },
        {
            id: "assinaturas", icone: "assets/icons/license-branco.svg", texto: "Assinaturas",
            submenu: [
                { texto: "Meu plano", href: "#meu-plano" }
            ]
        },
        {
            id: "relatorios", icone: "assets/icons/file-analytics-branco.svg", texto: "Relatórios",
            submenu: [
                { texto: "Relatório de recrutador", href: "#relatorio-recrutador" },
                { texto: "Relatório de vagas", href: "#relatorio-vagas" }
            ]
        },
        {
            id: "perfil", icone: "assets/icons/settings-branco.svg", texto: "Perfil",
            submenu: [
                { texto: "Meus dados", href: "#dados-empresa" },
                { texto: "Alterar senha", href: "#alterar-senha-empresa" }
            ]
        }
    ],

    recrutador: [
        { id: "dashboard", icone: "assets/icons/home.svg", texto: "Dashboard", href: "#dashboard-recrutador" },
        {
            id: "vagas", icone: "assets/icons/briefcase-branco.svg", texto: "Vagas",
            submenu: [
                { texto: "Criar Vaga", href: "#criar-vaga" },
                { texto: "Minhas Vagas", href: "#minhas-vagas-recrutador" }
            ]
        },
        {
            id: "talentos", icone: "assets/icons/users-branco.svg", texto: "Banco de Talentos",
            submenu: [
                { texto: "Buscar Candidatos", href: "#buscar-candidatos" },
                { texto: "Favoritos", href: "#candidatos-favoritos" }
            ]
        },
        {
            id: "candidaturas", icone: "assets/icons/file-description-branco.svg", texto: "Candidaturas",
            submenu: [
                { texto: "Recebidas", href: "#candidaturas-recebidas-recrutador" },
                { texto: "Agenda de entrevistas", href: "#proximas-entrevistas" },
                { texto: "Relatório de vagas", href: "#relatorio-vagas" }
            ]
        },
        {
            id: "perfil", icone: "assets/icons/settings-branco.svg", texto: "Perfil",
            submenu: [
                { texto: "Meus Dados", href: "#meus-dados-recrutador" }
            ]
        }
    ],

    candidato: [
        { id: "dashboard", icone: "assets/icons/home.svg", texto: "Dashboard", href: "#dashboard-candidato" },
        {
            id: "vagas", icone: "assets/icons/search-branco.svg", texto: "Vagas",
            submenu: [
                { texto: "Buscar vagas", href: "#candidato-vagas" },
                { texto: "Vagas favoritas", href: "#vagas-favoritas" }
            ]
        },
        {
            id: "candidaturas", icone: "assets/icons/clipboard-text-branco.svg", texto: "Candidaturas",
            submenu: [
                { texto: "Minhas candidaturas", href: "#minhas-candidaturas" }
            ]
        },
        {
            id: "curriculo", icone: "assets/icons/file-description-branco.svg", texto: "Currículo",
            submenu: [
                { texto: "Meu currículo", href: "#curriculo-candidato" }
            ]
        },
        {
            id: "perfil", icone: "assets/icons/settings-branco.svg", texto: "Perfil",
            submenu: [
                { texto: "Meus Dados", href: "#meus-dados-candidato" },
                { texto: "Alterar Senha", href: "#alterar-senha-candidato" }
            ]
        }
    ]
};

const ROTULO_PERFIL = {
    administrador: "Administrador",
    empresa: "Empresa",
    recrutador: "Recrutador",
    candidato: "Candidato"
};

function limparValor(valor) {
    if (typeof valor !== "string") return "";
    const texto = valor.trim();
    return texto === "-" ? "" : texto;
}

function obterUsuarioStorage() {
    try {
        const bruto = localStorage.getItem("usuarioLogado");
        return bruto ? JSON.parse(bruto) : null;
    } catch {
        return null;
    }
}

function resolverChavePerfil(tipoUsuario, usuario) {
    const origemPerfil =
        usuario?.perfil_usuario ||
        usuario?.perfil ||
        usuario?.user_metadata?.perfil ||
        localStorage.getItem("perfilUsuario") ||
        tipoUsuario ||
        "candidato";

    const chave = String(origemPerfil).trim().toLowerCase();
    return MENUS_POR_PERFIL[chave] ? chave : "candidato";
}

function resolverNomeExibicao(nomeParametro, usuario) {
    const metadata = usuario?.user_metadata || {};

    const candidatosNome = [
        limparValor(metadata.display_name),
        limparValor(metadata.full_name),
        limparValor(metadata.name),
        limparValor(usuario?.display_name),
        limparValor(usuario?.full_name),
        limparValor(usuario?.nome),
        limparValor(nomeParametro)
    ].filter((item) => item && item !== "Utilizador");

    if (candidatosNome.length > 0) {
        return candidatosNome[0];
    }

    const email = limparValor(usuario?.email);
    if (email && email.includes("@")) {
        const prefixo = email.split("@")[0];
        return prefixo.charAt(0).toUpperCase() + prefixo.slice(1);
    }

    return "Utilizador";
}

function criarItemMenu(item) {
    const container = document.createElement("div");
    container.classList.add("container-menu-item");

    const linkPrincipal = document.createElement("a");
    linkPrincipal.classList.add("item-sidebar");
    linkPrincipal.href = item.submenu ? "#" : item.href;

    const atualizarAtivo = () => {
        const hashAtual = window.location.hash || "#dashboard-candidato";
        if (!item.submenu && item.href === hashAtual) {
            linkPrincipal.classList.add("ativo");
        } else {
            linkPrincipal.classList.remove("ativo");
        }
    };

    atualizarAtivo();
    window.addEventListener("hashchange", atualizarAtivo);

    const icone = document.createElement("img");
    icone.classList.add("icone-sidebar");
    icone.src = item.icone;
    icone.alt = `Ícone ${item.texto}`;

    const textoItem = document.createElement("span");
    textoItem.classList.add("link-sidebar");
    textoItem.textContent = item.texto;

    linkPrincipal.appendChild(icone);
    linkPrincipal.appendChild(textoItem);

    if (item.submenu && item.submenu.length > 0) {
        const seta = document.createElement("img");
        seta.classList.add("seta-direita-menu");
        seta.src = "assets/icons/arrow-right-branco.svg";
        seta.alt = "Seta";
        linkPrincipal.appendChild(seta);

        const submenuEl = document.createElement("div");
        submenuEl.classList.add("submenu");

        let contemHashAtual = false;

        item.submenu.forEach((sub) => {
            const linkSub = document.createElement("a");
            linkSub.classList.add("item-submenu");
            linkSub.href = sub.href;
            linkSub.textContent = sub.texto;

            const atualizarSubAtivo = () => {
                const hashAtual = window.location.hash;
                if (sub.href === hashAtual) {
                    linkSub.classList.add("ativo");
                    submenuEl.classList.add("ativo");
                    seta.classList.add("ativa");
                    linkPrincipal.classList.add("ativo");
                } else {
                    linkSub.classList.remove("ativo");
                }
            };

            atualizarSubAtivo();
            window.addEventListener("hashchange", atualizarSubAtivo);

            if (sub.href === window.location.hash) {
                contemHashAtual = true;
            }

            submenuEl.appendChild(linkSub);
        });

        if (contemHashAtual) {
            submenuEl.classList.add("ativo");
            seta.classList.add("ativa");
            linkPrincipal.classList.add("ativo");
        }

        linkPrincipal.addEventListener("click", (evento) => {
            evento.preventDefault();
            const jaAberto = submenuEl.classList.contains("ativo");

            document.querySelectorAll(".submenu.ativo").forEach((aberto) => {
                if (aberto !== submenuEl) {
                    aberto.classList.remove("ativo");
                    aberto.parentElement.querySelector(".seta-direita-menu")?.classList.remove("ativa");
                }
            });

            submenuEl.classList.toggle("ativo", !jaAberto);
            seta.classList.toggle("ativa", !jaAberto);
        });

        container.appendChild(linkPrincipal);
        container.appendChild(submenuEl);
    } else {
        container.appendChild(linkPrincipal);
    }

    return container;
}

export function criarSidebar(tipoUsuario = null, nomeUsuario = null) {
    const usuarioStorage = obterUsuarioStorage();
    const chavePerfil = resolverChavePerfil(tipoUsuario, usuarioStorage);
    const nomeExibicao = resolverNomeExibicao(nomeUsuario, usuarioStorage);
    const rotuloPerfil = ROTULO_PERFIL[chavePerfil] || "Candidato";

    const sidebar = document.createElement("aside");
    sidebar.classList.add("sidebar");

    // Cabeçalho
    const cabecalho = document.createElement("div");
    cabecalho.classList.add("cabecalho-sidebar");

    const campoLogo = document.createElement("div");
    campoLogo.classList.add("campo-logo");

    const imgLogo = document.createElement("img");
    imgLogo.classList.add("img-logo");
    imgLogo.src = "assets/images/icone-logo.png";
    imgLogo.alt = "Logo Conecta Talent";

    const campoTextoLogo = document.createElement("div");
    campoTextoLogo.classList.add("campo-texto");

    const tituloLogo = document.createElement("h1");
    tituloLogo.classList.add("primeiro-nome-logo");
    tituloLogo.textContent = "Conecta";

    const subtituloLogo = document.createElement("span");
    subtituloLogo.classList.add("segundo-nome-logo");
    subtituloLogo.textContent = "Talent";

    campoTextoLogo.appendChild(tituloLogo);
    campoTextoLogo.appendChild(subtituloLogo);
    campoLogo.appendChild(imgLogo);
    campoLogo.appendChild(campoTextoLogo);

    const botaoRecolher = document.createElement("button");
    botaoRecolher.classList.add("btn-menu");
    botaoRecolher.title = "Recolher Menu";

    const iconeMenu = document.createElement("img");
    iconeMenu.classList.add("icone-menu");
    iconeMenu.src = "assets/icons/menu-branco.svg";
    iconeMenu.alt = "Ícone menu";
    botaoRecolher.appendChild(iconeMenu);

    cabecalho.appendChild(campoLogo);
    cabecalho.appendChild(botaoRecolher);

    // Navegação
    const areaScroll = document.createElement("div");
    areaScroll.classList.add("conteudo-menu-scroll");

    const nav = document.createElement("nav");
    nav.classList.add("menu-sidebar");

    const itens = MENUS_POR_PERFIL[chavePerfil] || MENUS_POR_PERFIL.candidato;
    const montar = lista => {nav.replaceChildren();lista.forEach(item=>nav.appendChild(criarItemMenu(item)));};
    if(chavePerfil==='recrutador') {
        montar(itens.filter(i=>['dashboard','perfil'].includes(i.id)));
        api('/api/painel/permissoes').then(p=>{
            const mapa={vagas:'gerenciar_vagas',talentos:'banco_talentos',candidaturas:'gerenciar_candidatos'};
            const lista=itens.filter(i=>!mapa[i.id]||p[mapa[i.id]]).map(i=>({...i,submenu:i.submenu?.filter(x=>x.href!=='#relatorio-vagas' && (x.href!=='#proximas-entrevistas'||p.agenda))}));
            if(p.relatorios)lista.push({id:'relatorios',icone:'assets/icons/file-analytics-branco.svg',texto:'Relatórios',href:'#relatorio-vagas'});
            montar(lista);
        }).catch(()=>{});
    } else montar(itens);

    areaScroll.appendChild(nav);

    // Rodapé do utilizador
    const rodape = document.createElement("div");
    rodape.classList.add("rodape-sidebar");

    const blocoPerfil = document.createElement("div");
    blocoPerfil.classList.add("campo-perfil-logado");

    const iconePerfil = document.createElement("img");
    iconePerfil.classList.add("icone-perfil");
    iconePerfil.src = "assets/icons/user-circle-branco.svg";
    iconePerfil.alt = "Foto Perfil";

    const infoUsuario = document.createElement("div");
    infoUsuario.classList.add("campo-informacoes-usuario");

    const nomeEl = document.createElement("p");
    nomeEl.classList.add("nome-usuario");
    nomeEl.textContent = nomeExibicao;

    const perfilEl = document.createElement("span");
    perfilEl.classList.add("funcao-usuario");
    perfilEl.textContent = rotuloPerfil;

    infoUsuario.appendChild(nomeEl);
    infoUsuario.appendChild(perfilEl);

    blocoPerfil.appendChild(iconePerfil);
    blocoPerfil.appendChild(infoUsuario);

    const linkSair = document.createElement("a");
    linkSair.classList.add("campo-sair");
    linkSair.href = "#login";
    linkSair.addEventListener("click", () => {
        localStorage.removeItem("token");
        localStorage.removeItem("supabaseSession");
        localStorage.removeItem("usuarioLogado");
        localStorage.removeItem("perfilUsuario");
    });

    const iconeSair = document.createElement("img");
    iconeSair.classList.add("icone-sair");
    iconeSair.src = "assets/icons/logout.svg";
    iconeSair.alt = "Sair";

    const textoSair = document.createElement("span");
    textoSair.classList.add("texto-sair");
    textoSair.textContent = "Sair";

    linkSair.appendChild(iconeSair);
    linkSair.appendChild(textoSair);

    rodape.appendChild(blocoPerfil);
    rodape.appendChild(linkSair);

    botaoRecolher.addEventListener("click", () => {
        sidebar.classList.toggle("fechada");
    });

    sidebar.appendChild(cabecalho);
    sidebar.appendChild(areaScroll);
    sidebar.appendChild(rodape);

    return sidebar;
}