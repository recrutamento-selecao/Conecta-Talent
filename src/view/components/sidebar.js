import { encerrarSessao } from '../utils/sessao.js';
import { api } from '../utils/api.js';

const ID_ESTILO_MODAL_SAIR = "ct-estilo-modal-sair-sidebar-v2";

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
            id: "recrutadores", icone: "assets/icons/users-branco.svg", texto: "Gerenciar empresa",
            submenu: [
                { texto: "Recrutadores", href: "#gerenciar-recrutadores" },
                { texto: "Filiais", href: "#gerenciar-filiais" }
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

function aplicarEstiloModalSair() {
    let style = document.getElementById(ID_ESTILO_MODAL_SAIR);
    if (!style) {
        style = document.createElement("style");
        style.id = ID_ESTILO_MODAL_SAIR;
        document.head.appendChild(style);
    }

    style.textContent = `
        .ct-modal-sair-overlay {
            position: fixed;
            inset: 0;
            z-index: 9999;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 24px;
            background: rgba(15, 23, 42, 0.52);
            backdrop-filter: blur(2px);
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        .ct-modal-sair-card {
            width: 100%;
            max-width: 420px;
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 14px;
            padding: 28px 26px;
            box-shadow: 0 20px 45px rgba(15, 23, 42, 0.22);
            color: #0f172a;
            text-align: center;
            animation: ctModalSairEntrada 0.14s ease-out;
        }

        @keyframes ctModalSairEntrada {
            from {
                opacity: 0;
                transform: translateY(6px) scale(0.98);
            }
            to {
                opacity: 1;
                transform: translateY(0) scale(1);
            }
        }

        .ct-modal-sair-topo {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 12px;
            margin-bottom: 10px;
        }

        .ct-modal-sair-icone {
            width: 46px;
            height: 46px;
            border-radius: 12px;
            background: #fef2f2;
            border: 1px solid #fecaca;
            color: #dc2626;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
        }

        .ct-modal-sair-titulo {
            margin: 0;
            font-size: 18px;
            font-weight: 700;
            color: #0f172a;
        }

        .ct-modal-sair-texto {
            margin: 0 0 22px;
            font-size: 13.5px;
            line-height: 1.55;
            color: #475569;
        }

        .ct-modal-sair-acoes {
            display: flex;
            justify-content: center;
            gap: 10px;
        }

        .ct-modal-sair-btn {
            min-width: 112px;
            height: 40px;
            padding: 0 18px;
            border-radius: 10px;
            font-family: inherit;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
            transition: background-color 0.15s ease, border-color 0.15s ease, opacity 0.15s ease;
        }

        .ct-modal-sair-btn:focus-visible {
            outline: none;
            box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.2);
        }

        .ct-modal-sair-btn-cancelar {
            border: 1px solid #cbd5e1;
            background: #ffffff;
            color: #334155;
        }

        .ct-modal-sair-btn-cancelar:hover:not(:disabled) {
            background: #f8fafc;
            color: #0f172a;
        }

        .ct-modal-sair-btn-confirmar {
            border: 1px solid #dc2626;
            background: #dc2626;
            color: #ffffff;
        }

        .ct-modal-sair-btn-confirmar:hover:not(:disabled) {
            background: #b91c1c;
            border-color: #b91c1c;
        }

        .ct-modal-sair-btn:disabled {
            opacity: 0.6;
            cursor: not-allowed;
        }

        @media (min-width: 992px) {
            .ct-modal-sair-overlay.com-sidebar {
                padding-left: calc(var(--sidebar-width, 240px) + 24px);
            }
        }
    `;
}

function abrirModalConfirmacaoSaida() {
    aplicarEstiloModalSair();

    const existente = document.querySelector(".ct-modal-sair-overlay");
    if (existente) existente.remove();

    const sidebarAtual = document.querySelector(".sidebar");
    const larguraSidebar = sidebarAtual ? sidebarAtual.getBoundingClientRect().width : 0;

    const overlay = document.createElement("div");
    overlay.className = "ct-modal-sair-overlay";
    if (larguraSidebar > 0) {
        overlay.classList.add("com-sidebar");
        overlay.style.setProperty("--sidebar-width", `${Math.round(larguraSidebar)}px`);
    }
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "ct-modal-sair-titulo");

    const card = document.createElement("div");
    card.className = "ct-modal-sair-card";

    card.innerHTML = `
        <div class="ct-modal-sair-topo">
            <span class="ct-modal-sair-icone" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                    <polyline points="16 17 21 12 16 7"></polyline>
                    <line x1="21" y1="12" x2="9" y2="12"></line>
                </svg>
            </span>
            <h2 id="ct-modal-sair-titulo" class="ct-modal-sair-titulo">Deseja realmente sair?</h2>
        </div>
        <p class="ct-modal-sair-texto">
            Sua sessão atual será encerrada e você precisará fazer login novamente para acessar o Conecta Talent.
        </p>
        <div class="ct-modal-sair-acoes">
            <button type="button" class="ct-modal-sair-btn ct-modal-sair-btn-cancelar">Cancelar</button>
            <button type="button" class="ct-modal-sair-btn ct-modal-sair-btn-confirmar">Sair</button>
        </div>
    `;

    overlay.appendChild(card);
    document.body.appendChild(overlay);

    const btnCancelar = card.querySelector(".ct-modal-sair-btn-cancelar");
    const btnConfirmar = card.querySelector(".ct-modal-sair-btn-confirmar");

    let processando = false;

    const fechar = () => {
        if (processando) return;
        document.removeEventListener("keydown", aoPressionarTecla);
        overlay.remove();
    };

    const aoPressionarTecla = (evento) => {
        if (evento.key === "Escape") {
            evento.preventDefault();
            fechar();
        }
    };

    document.addEventListener("keydown", aoPressionarTecla);

    overlay.addEventListener("click", (evento) => {
        if (evento.target === overlay) fechar();
    });

    btnCancelar.addEventListener("click", fechar);

    btnConfirmar.addEventListener("click", async () => {
        if (processando) return;
        processando = true;
        btnCancelar.disabled = true;
        btnConfirmar.disabled = true;
        btnConfirmar.textContent = "Saindo...";

        try {
            await encerrarSessao();
        } finally {
            document.removeEventListener("keydown", aoPressionarTecla);
            overlay.remove();
            window.location.hash = "#login";
        }
    });

    btnCancelar.focus();
}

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
    const montar = lista => {
        nav.replaceChildren();
        lista.forEach(item => nav.appendChild(criarItemMenu(item)));
    };

    if (chavePerfil === 'recrutador') {
        montar(itens.filter(i => ['dashboard', 'perfil'].includes(i.id)));
        api('/api/painel/permissoes').then(p => {
            const mapa = { vagas: 'gerenciar_vagas', talentos: 'banco_talentos', candidaturas: 'gerenciar_candidatos' };
            const lista = itens
                .filter(i => !mapa[i.id] || p[mapa[i.id]])
                .map(i => ({
                    ...i,
                    submenu: i.submenu?.filter(x => x.href !== '#relatorio-vagas' && (x.href !== '#proximas-entrevistas' || p.agenda))
                }));
            if (p.relatorios) {
                lista.push({ id: 'relatorios', icone: 'assets/icons/file-analytics-branco.svg', texto: 'Relatórios', href: '#relatorio-vagas' });
            }
            montar(lista);
        }).catch(() => {});
    } else {
        montar(itens);
    }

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
    linkSair.addEventListener("click", event => {
        event.preventDefault();
        abrirModalConfirmacaoSaida();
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