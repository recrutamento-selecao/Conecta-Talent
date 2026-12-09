import { criarBarraBusca } from '../components/barra-busca.js';
import { criarFiltrosVagas } from '../components/filtros-vaga.js';
import { criarListaVagas } from '../components/lista-vagas.js';
import { criarHeader } from '../components/header.js';
import { abrirModalDetalhesVaga } from './modal-detalhes-vaga.js';
import { abrirModalConfirmacaoCandidatura } from '../components/modal-confirmar-candidatura.js';

const FILTROS_DO_BANCO = [
    {
        chave: "localizacao",
        titulo: "Localização",
        opcoes: [
            { rotulo: "São Paulo, SP", valor: "São Paulo, SP", selecionado: false },
            { rotulo: "Sorocaba, SP", valor: "Sorocaba, SP", selecionado: false },
            { rotulo: "Votorantim, SP", valor: "Votorantim, SP", selecionado: false },
            { rotulo: "Porto Feliz, SP", valor: "Porto Feliz, SP", selecionado: false }
        ]
    },
    {
        chave: "modelo",
        titulo: "Modelo de trabalho",
        opcoes: [
            { rotulo: "Híbrido", valor: "Híbrido", selecionado: false },
            { rotulo: "Presencial", valor: "Presencial", selecionado: false },
            { rotulo: "Remoto", valor: "Remoto", selecionado: false }
        ]
    },
    {
        chave: "contrato",
        titulo: "Tipo de contrato",
        opcoes: [
            { rotulo: "CLT", valor: "CLT", selecionado: false },
            { rotulo: "PJ", valor: "PJ", selecionado: false },
            { rotulo: "Estágio", valor: "Estágio", selecionado: false }
        ]
    },
    {
        chave: "nivel",
        titulo: "Nível de experiência",
        opcoes: [
            { rotulo: "Júnior", valor: "Júnior", selecionado: false },
            { rotulo: "Pleno", valor: "Pleno", selecionado: false },
            { rotulo: "Sênior", valor: "Sênior", selecionado: false }
        ]
    }
];

let filtroTextoBusca = { cargo: "", local: "" };
let filtrosCheckbox = {};

function calcularDiasPublicacao(dataRaw) {
    if (!dataRaw) return 0;
    const data = new Date(dataRaw);
    if (Number.isNaN(data.getTime())) return 0;
    const diffMs = Date.now() - data.getTime();
    return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

function formatarSalarioCard(valor) {
    if (valor === null || valor === undefined || valor === "") return "A combinar";
    const numero = Number(valor);
    if (Number.isNaN(numero)) return String(valor);
    return numero.toLocaleString("pt-BR");
}

function normalizarVagaInicio(vaga = {}) {
    const cidade = vaga.unidade?.endereco?.cidade || vaga.cidade || "";
    const estado = vaga.unidade?.endereco?.estado || vaga.estado || "";
    const cidadeEstado = [cidade, estado].filter(Boolean).join(", ");
    const tituloNormalizado = vaga.titulo || vaga.cargo || vaga.titulo_vaga || "Vaga";
    const empresaNormalizada =
        vaga.unidade?.empresa?.nome_fantasia ||
        vaga.unidade?.empresa?.razao_social ||
        vaga.empresa_nome ||
        vaga.empresa ||
        "Empresa";
    const localizacaoNormalizada =
        cidadeEstado ||
        vaga.localizacao ||
        (vaga.modalidade === "Remoto" ? "Remoto" : "Local a definir");
    const modeloNormalizado = vaga.modalidade || vaga.modelo || "Presencial";
    const contratoNormalizado = vaga.tipo_contrato || vaga.contrato || "CLT";

    return {
        ...vaga,
        id: vaga.id ?? vaga.id_vaga,
        id_vaga: vaga.id_vaga ?? vaga.id,
        titulo: tituloNormalizado,
        titulo_vaga: vaga.titulo_vaga || tituloNormalizado,
        empresa: empresaNormalizada,
        localizacao: localizacaoNormalizada,
        modelo: modeloNormalizado,
        modalidade: modeloNormalizado,
        contrato: contratoNormalizado,
        tipo_contrato: contratoNormalizado,
        nivel: vaga.nivel_experiencia || vaga.nivel || "Júnior",
        salario: formatarSalarioCard(vaga.remuneracao ?? vaga.salario),
        remuneracao: vaga.remuneracao ?? vaga.salario ?? null,
        carga_horaria: vaga.carga_horaria || "",
        descricao: vaga.descricao || "",
        requisicao: vaga.requisicao || "",
        data_abertura: vaga.data_abertura || "",
        data_encerramento: vaga.data_encerramento || "",
        quantidade_vagas: vaga.quantidade_vagas ?? 1,
        dias: calcularDiasPublicacao(vaga.created_at || vaga.data_abertura)
    };
}

export function renderVagasInicio() {
    filtroTextoBusca = { cargo: "", local: "" };
    filtrosCheckbox = {};

    let todasAsVagas = [];
    let vagasAtualmenteExibidas = [];

    const buscaSalva = sessionStorage.getItem('buscaInicial');
    if (buscaSalva) {
        try {
            const dados = JSON.parse(buscaSalva);
            filtroTextoBusca.cargo = dados.cargo || "";
            filtroTextoBusca.local = dados.localizacao || "";
        } catch (e) {
            console.error("Erro ao ler buscaInicial:", e);
        }
        sessionStorage.removeItem('buscaInicial');
    }

    const main = document.createElement("main");
    main.classList.add("inicio-conteudo-principal", "inicio-container-publico");

    main.appendChild(criarHeader({ mostrarNavegacao: false }));

    const topoContainer = document.createElement("div");
    topoContainer.style.display = "flex";
    topoContainer.style.justifyContent = "center";
    topoContainer.style.padding = "1.5rem 2.5rem 1rem 2.5rem";
    topoContainer.style.maxWidth = "1600px";
    topoContainer.style.margin = "0 auto";

    const barraBuscaComponente = criarBarraBusca((cargo, local) => {
        filtroTextoBusca = { cargo, local };
        atualizarVagasExibidas();
    });
    barraBuscaComponente.style.width = "100%";
    barraBuscaComponente.style.maxWidth = "1200px";
    barraBuscaComponente.style.margin = "0";

    const inputsBusca = barraBuscaComponente.querySelectorAll('input');
    if (inputsBusca.length >= 2) {
        inputsBusca[0].value = filtroTextoBusca.cargo;
        inputsBusca[1].value = filtroTextoBusca.local;
    }

    topoContainer.appendChild(barraBuscaComponente);
    main.appendChild(topoContainer);

    const layout = document.createElement("div");
    layout.style.display = "flex";
    layout.style.gap = "2.5rem";
    layout.style.alignItems = "flex-start";
    layout.style.padding = "1rem 2.5rem 3rem 1.25rem";
    layout.style.maxWidth = "1600px";
    layout.style.margin = "0 auto";
    layout.style.boxSizing = "border-box";

    const areaCentralVagas = document.createElement("div");
    areaCentralVagas.style.flex = "1";
    areaCentralVagas.style.display = "flex";
    areaCentralVagas.style.justifyContent = "center";

    const containerListaVagasWrapper = document.createElement("div");
    containerListaVagasWrapper.style.width = "100%";
    containerListaVagasWrapper.style.maxWidth = "860px";

    areaCentralVagas.appendChild(containerListaVagasWrapper);

    function encontrarVagaDoCard(elementoClicado) {
        const botao = elementoClicado.closest("button, a");
        if (!botao) return null;

        let card = botao.parentElement;
        while (card && card !== containerListaVagasWrapper) {
            const tituloEl = card.querySelector("h2, h3, h4, .vaga-titulo, .titulo-vaga");
            if (tituloEl) {
                const textoTitulo = tituloEl.textContent.trim();
                const textoCard = card.textContent || "";
                const encontrada =
                    vagasAtualmenteExibidas.find(
                        (v) => v.titulo === textoTitulo && (!v.empresa || textoCard.includes(v.empresa))
                    ) ||
                    vagasAtualmenteExibidas.find((v) => v.titulo === textoTitulo);
                if (encontrada) return encontrada;
            }
            card = card.parentElement;
        }

        const todosBotoesMesmoTexto = Array.from(
            containerListaVagasWrapper.querySelectorAll("button, a")
        ).filter((el) => el.textContent.trim() === botao.textContent.trim());

        const idx = todosBotoesMesmoTexto.indexOf(botao);
        return idx >= 0 ? vagasAtualmenteExibidas[idx] || null : null;
    }

    const confirmarEIrParaCadastro = (vagaAlvo) => {
        sessionStorage.setItem("vagaSelecionada", JSON.stringify(vagaAlvo));
        sessionStorage.setItem("vagaCandidatura", JSON.stringify(vagaAlvo));
        window.location.hash = "#tipo-cadastro";
    };

    containerListaVagasWrapper.addEventListener("click", (e) => {
        const acaoEl = e.target.closest("button, a");
        if (!acaoEl) return;

        const textoBotao = acaoEl.textContent.trim().toLowerCase();
        const ehVerDetalhes = textoBotao.includes("detalhe");
        const ehCandidatar = textoBotao.includes("candidatar");

        if (!ehVerDetalhes && !ehCandidatar) return;

        const vagaClicada = encontrarVagaDoCard(acaoEl);
        if (!vagaClicada) return;

        e.preventDefault();
        e.stopPropagation();

        sessionStorage.setItem("vagaSelecionada", JSON.stringify(vagaClicada));

        if (ehVerDetalhes) {
            abrirModalDetalhesVaga(vagaClicada, {
                onCandidatar: (vagaSelecionada) => {
                    abrirModalConfirmacaoCandidatura(vagaSelecionada, confirmarEIrParaCadastro);
                }
            });
        } else {
            abrirModalConfirmacaoCandidatura(vagaClicada, confirmarEIrParaCadastro);
        }
    }, true);

    const atualizarVagasExibidas = () => {
        const vagasFiltradas = todasAsVagas.filter((vaga) => {
            const atendeCargo = !filtroTextoBusca.cargo ||
                vaga.titulo.toLowerCase().includes(filtroTextoBusca.cargo.toLowerCase()) ||
                vaga.empresa.toLowerCase().includes(filtroTextoBusca.cargo.toLowerCase());

            const atendeLocalTexto = !filtroTextoBusca.local ||
                vaga.localizacao.toLowerCase().includes(filtroTextoBusca.local.split('-')[0].trim().toLowerCase());

            const atendeLocal = !filtrosCheckbox.localizacao || filtrosCheckbox.localizacao.length === 0 || filtrosCheckbox.localizacao.includes(vaga.localizacao);
            const atendeModelo = !filtrosCheckbox.modelo || filtrosCheckbox.modelo.length === 0 || filtrosCheckbox.modelo.includes(vaga.modelo);
            const atendeContrato = !filtrosCheckbox.contrato || filtrosCheckbox.contrato.length === 0 || filtrosCheckbox.contrato.includes(vaga.contrato);
            const atendeNivel = !filtrosCheckbox.nivel || filtrosCheckbox.nivel.length === 0 || filtrosCheckbox.nivel.includes(vaga.nivel);

            return atendeCargo && atendeLocalTexto && atendeLocal && atendeModelo && atendeContrato && atendeNivel;
        });

        vagasAtualmenteExibidas = vagasFiltradas;
        containerListaVagasWrapper.innerHTML = "";
        containerListaVagasWrapper.appendChild(criarListaVagas(vagasFiltradas, true));
    };

    const filtrosComponente = criarFiltrosVagas(FILTROS_DO_BANCO, (filtrosAtivos) => {
        filtrosCheckbox = filtrosAtivos;
        atualizarVagasExibidas();
    });
    filtrosComponente.style.flexShrink = "0";

    layout.appendChild(filtrosComponente);
    layout.appendChild(areaCentralVagas);
    main.appendChild(layout);

    async function carregarVagasSupabase() {
        containerListaVagasWrapper.innerHTML = "<p>Carregando vagas...</p>";

        try {
            const response = await fetch("http://localhost:3000/vagas");
            const dados = await response.json();

            if (!response.ok) {
                todasAsVagas = [];
                atualizarVagasExibidas();
                return;
            }

            const listaBruta = Array.isArray(dados)
                ? dados
                : (dados.vagas || dados.data || dados.rows || []);

            todasAsVagas = listaBruta.map(normalizarVagaInicio);
            atualizarVagasExibidas();
        } catch (erro) {
            console.error("Erro ao carregar vagas:", erro);
            todasAsVagas = [];
            atualizarVagasExibidas();
        }
    }

    carregarVagasSupabase();

    return main;
}