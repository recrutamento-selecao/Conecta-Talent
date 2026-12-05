import { criarSidebar } from '../components/sidebar.js';
import { criarBarraBusca } from '../components/barra-busca.js';
import { criarFiltrosVagas } from '../components/filtros-vaga.js';
import { criarListaVagas } from '../components/lista-vagas.js';

const FILTROS_DO_BANCO = [
    {
        chave: "localizacao",
        titulo: "Localização",
        opcoes: [
            { rotulo: "São Paulo, SP", valor: "São Paulo, SP", selecionado: true },
            { rotulo: "Sorocaba, SP", valor: "Sorocaba, SP", selecionado: true },
            { rotulo: "Porto Feliz, SP", valor: "Porto Feliz, SP", selecionado: true }
        ]
    },
    {
        chave: "modelo",
        titulo: "Modelo de trabalho",
        opcoes: [
            { rotulo: "Híbrido", valor: "Híbrido", selecionado: true },
            { rotulo: "Presencial", valor: "Presencial", selecionado: false },
            { rotulo: "Remoto", valor: "Remoto", selecionado: false }
        ]
    },
    {
        chave: "contrato",
        titulo: "Tipo de contrato",
        opcoes: [
            { rotulo: "CLT", valor: "CLT", selecionado: true },
            { rotulo: "PJ", valor: "PJ", selecionado: true }
        ]
    },
    {
        chave: "nivel",
        titulo: "Nível de experiência",
        opcoes: [
            { rotulo: "Júnior", valor: "Júnior", selecionado: true },
            { rotulo: "Pleno", valor: "Pleno", selecionado: true },
            { rotulo: "Sênior", valor: "Sênior", selecionado: false }
        ]
    }
];

function obterUsuarioLogado() {
    try {
        const salvo = JSON.parse(localStorage.getItem("usuarioLogado") || localStorage.getItem("usuario") || "null");
        if (salvo && typeof salvo === "object") {
            return {
                nome: salvo.nome || salvo.email || "Candidato",
                perfil: "candidato"
            };
        }
    } catch {
        // fallback caso o localStorage esteja vazio ou inválido
    }
    return { nome: "Candidato", perfil: "candidato" };
}

function normalizarVaga(vaga = {}) {
    const unidade = vaga.unidade || {};
    const endereco = unidade.endereco || {};
    const empresaObj = unidade.empresa || {};

    const cidadeEstado = [endereco.cidade, endereco.estado].filter(Boolean).join(", ");

    return {
        id: vaga.id_vaga ?? vaga.id ?? Date.now() + Math.random(),
        titulo: vaga.titulo_vaga ?? vaga.nome_vaga ?? vaga.cargo ?? "Vaga sem título",
        empresa: empresaObj.razao_social ?? vaga.empresa ?? "",
        localizacao: cidadeEstado || vaga.localizacao || vaga.local || "",
        modelo: vaga.modalidade ?? vaga.modelo ?? "",
        contrato: vaga.tipo_contrato ?? vaga.contrato ?? vaga.contratacao ?? "",
        nivel: vaga.nivel ?? vaga.senioridade ?? "",
        salario: vaga.salario ?? vaga.faixa_salarial ?? vaga.remuneracao ?? "",
        dias: vaga.dias ?? vaga.dias_publicacao ?? 1
    };
}

export function renderCandidatoVagas() {
    const usuarioLogado = obterUsuarioLogado();
    let todasAsVagas = [];
    let filtroTextoBusca = { cargo: "", local: "" };
    let filtrosCheckbox = {};

    const containerPrincipal = document.createElement("div");
    containerPrincipal.className = "pagina-candidato-vagas-wrapper";
    containerPrincipal.style.display = "flex";
    containerPrincipal.style.width = "100%";
    containerPrincipal.style.minHeight = "100vh";

    const sidebar = criarSidebar(usuarioLogado.perfil, usuarioLogado.nome);
    containerPrincipal.appendChild(sidebar);

    const main = document.createElement("main");
    main.classList.add("conteudo-principal");
    main.style.flex = "1";
    main.style.padding = "2rem";

    const layout = document.createElement("div");
    layout.style.display = "flex";
    layout.style.gap = "1.5rem";
    layout.style.alignItems = "flex-start";

    const containerListaVagasWrapper = document.createElement("div");
    containerListaVagasWrapper.style.flex = "1";

    const atualizarVagasExibidas = () => {
        const vagasFiltradas = todasAsVagas.filter((vaga) => {
            const titulo = String(vaga.titulo || "").toLowerCase();
            const empresa = String(vaga.empresa || "").toLowerCase();
            const localizacao = String(vaga.localizacao || "").toLowerCase();

            const atendeCargo = !filtroTextoBusca.cargo ||
                titulo.includes(filtroTextoBusca.cargo.toLowerCase()) ||
                empresa.includes(filtroTextoBusca.cargo.toLowerCase());

            const cidadeBusca = filtroTextoBusca.local.split("-")[0].trim().toLowerCase();
            const atendeLocalTexto = !filtroTextoBusca.local ||
                localizacao.includes(cidadeBusca);

            const atendeLocal = !filtrosCheckbox.localizacao || filtrosCheckbox.localizacao.length === 0 || filtrosCheckbox.localizacao.includes(vaga.localizacao);
            const atendeModelo = !filtrosCheckbox.modelo || filtrosCheckbox.modelo.length === 0 || filtrosCheckbox.modelo.includes(vaga.modelo);
            const atendeContrato = !filtrosCheckbox.contrato || filtrosCheckbox.contrato.length === 0 || filtrosCheckbox.contrato.includes(vaga.contrato);
            const atendeNivel = !filtrosCheckbox.nivel || filtrosCheckbox.nivel.length === 0 || filtrosCheckbox.nivel.includes(vaga.nivel);

            return atendeCargo && atendeLocalTexto && atendeLocal && atendeModelo && atendeContrato && atendeNivel;
        });

        containerListaVagasWrapper.innerHTML = "";
        containerListaVagasWrapper.appendChild(criarListaVagas(vagasFiltradas));
    };

    const carregarVagasDoBanco = async () => {
        containerListaVagasWrapper.innerHTML = `<p>Carregando vagas...</p>`;

        try {
            const token = localStorage.getItem("token");
            const headers = token ? { Authorization: `Bearer ${token}` } : {};

            const response = await fetch("/vagas", { headers });
            const dados = await response.json();

            if (!response.ok) {
                throw new Error(dados.mensagem || dados.erro || "Erro ao buscar vagas.");
            }

            const listaBruta = Array.isArray(dados)
                ? dados
                : Array.isArray(dados.vagas)
                    ? dados.vagas
                    : Array.isArray(dados.data)
                        ? dados.data
                        : [];

            todasAsVagas = listaBruta.map(normalizarVaga);
            atualizarVagasExibidas();
        } catch (erro) {
            console.error("Erro ao carregar vagas do banco:", erro);
            containerListaVagasWrapper.innerHTML = `<p>Não foi possível carregar as vagas do banco.</p>`;
        }
    };

    const barraBuscaComponente = criarBarraBusca((cargo, local) => {
        filtroTextoBusca = { cargo, local };
        atualizarVagasExibidas();
    });
    main.appendChild(barraBuscaComponente);

    const filtrosComponente = criarFiltrosVagas(FILTROS_DO_BANCO, (filtrosAtivos) => {
        filtrosCheckbox = filtrosAtivos;
        atualizarVagasExibidas();
    });

    layout.appendChild(filtrosComponente);
    layout.appendChild(containerListaVagasWrapper);

    main.appendChild(layout);
    containerPrincipal.appendChild(main);

    carregarVagasDoBanco();

    return containerPrincipal;
}