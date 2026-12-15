import { criarBarraBusca } from '../components/barra-busca.js';
import { criarFiltrosVagas } from '../components/filtros-vaga.js';
import { criarListaVagas } from '../components/lista-vagas.js';
import { criarHeader } from '../components/header.js';
import { abrirModalCandidatar } from './modal-candidatar-se.js';

function normalizarTexto(valor) {
    return String(valor || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toLowerCase();
}

function calcularDiasDesde(dataAbertura) {
    if (!dataAbertura) return 0;
    const data = new Date(`${String(dataAbertura).slice(0, 10)}T00:00:00`);
    if (Number.isNaN(data.getTime())) return 0;
    const diffMs = Date.now() - data.getTime();
    return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

function normalizarVagaApi(vaga) {
    const titulo = vaga.titulo_vaga || vaga.titulo || "Vaga disponível";
    const empresa =
        vaga.nome_empresa ||
        vaga.empresa ||
        vaga.unidade?.empresa?.razao_social ||
        vaga.unidade?.nome_fantasia ||
        "Empresa";
    const cargo = vaga.area || vaga.cargo || titulo;
    const localizacao = String(vaga.localizacao || vaga.local || "").trim();
    const modelo = String(vaga.modalidade || vaga.modelo || "").trim();
    const contrato = String(vaga.tipo_contrato || vaga.contrato || "").trim();
    const nivel = String(vaga.nivel || vaga.senioridade || "").trim();
    const salario =
        vaga.remuneracao !== undefined && vaga.remuneracao !== null
            ? Number(vaga.remuneracao).toLocaleString("pt-BR", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
              })
            : (vaga.salario || "");

    return {
        ...vaga,
        id: vaga.id_vaga ?? vaga.id,
        titulo,
        titulo_vaga: titulo,
        cargo,
        empresa,
        localizacao,
        modelo,
        contrato,
        nivel,
        salario,
        dias: vaga.dias ?? calcularDiasDesde(vaga.data_abertura)
    };
}

async function buscarVagasApi() {
    const response = await fetch('/vagas/publicas');
    if (!response.ok) {
        const erroBody = await response.json().catch(() => ({}));
        throw new Error(erroBody.erro || `Erro HTTP ${response.status} ao buscar vagas.`);
    }

    const payload = await response.json().catch(() => ({}));
    const registros = Array.isArray(payload) ? payload : (payload.vagas || []);
    return registros.map(normalizarVagaApi);
}

function construirFiltrosDaApi(vagas = [], filtrosSelecionados = {}) {
    const definicoes = [
        { chave: "localizacao", titulo: "Localização", campo: "localizacao" },
        { chave: "modelo", titulo: "Modelo de trabalho", campo: "modelo" },
        { chave: "contrato", titulo: "Tipo de contrato", campo: "contrato" },
        { chave: "nivel", titulo: "Nível de experiência", campo: "nivel" }
    ];

    return definicoes
        .map(({ chave, titulo, campo }) => {
            const ativos = new Set(
                (filtrosSelecionados[chave] || []).map((item) => normalizarTexto(item))
            );
            const unicosPorChave = new Map();

            (vagas || []).forEach((vaga) => {
                const valorBruto = String(vaga?.[campo] || "").trim();
                if (!valorBruto) return;

                const chaveNorm = normalizarTexto(valorBruto);
                if (!unicosPorChave.has(chaveNorm)) {
                    unicosPorChave.set(chaveNorm, valorBruto);
                }
            });

            const opcoes = Array.from(unicosPorChave.entries())
                .sort((a, b) => a[1].localeCompare(b[1], "pt-BR"))
                .map(([chaveNorm, rotulo]) => ({
                    rotulo,
                    valor: rotulo,
                    selecionado: ativos.has(chaveNorm)
                }));

            return {
                chave,
                titulo,
                opcoes
            };
        })
        .filter((grupo) => grupo.opcoes.length > 0);
}

export function renderVagasInicio() {
    let filtroTextoBusca = { cargo: "", local: "" };
    let filtrosCheckbox = {};
    let vagasDaApi = null;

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
    main.classList.add("page-vagas-inicio");

    main.appendChild(criarHeader({ mostrarNavegacao: false }));

    const containerFiltrosWrapper = document.createElement("aside");
    containerFiltrosWrapper.classList.add("vi-filtros-lateral");

    const containerListaVagasWrapper = document.createElement("div");
    containerListaVagasWrapper.classList.add("vi-lista-vagas-wrapper");

    function renderizarFiltrosDinamicos(vagas) {
        const gruposFiltro = construirFiltrosDaApi(vagas, filtrosCheckbox);
        containerFiltrosWrapper.innerHTML = "";

        if (gruposFiltro.length === 0) {
            return;
        }

        const filtrosComponente = criarFiltrosVagas(gruposFiltro, (filtrosAtivos) => {
            filtrosCheckbox = filtrosAtivos;
            atualizarVagasExibidas(false);
        });

        containerFiltrosWrapper.appendChild(filtrosComponente);
    }

    async function atualizarVagasExibidas(recarregarApi = false) {
        try {
            if (!vagasDaApi || recarregarApi) {
                containerListaVagasWrapper.innerHTML = `<p class="carregando-vagas">Carregando vagas...</p>`;
                vagasDaApi = await buscarVagasApi();
                renderizarFiltrosDinamicos(vagasDaApi);
            }

            const termoBusca = normalizarTexto(filtroTextoBusca.cargo);
            const termoLocal = normalizarTexto(String(filtroTextoBusca.local || "").split("-")[0]);

            const vagasFiltradas = vagasDaApi.filter((vaga) => {
                const titulo = normalizarTexto(vaga.titulo);
                const cargo = normalizarTexto(vaga.cargo);
                const empresa = normalizarTexto(vaga.empresa);
                const descricao = normalizarTexto(vaga.descricao);
                const local = normalizarTexto(vaga.localizacao);

                const atendeBusca =
                    !termoBusca ||
                    titulo.includes(termoBusca) ||
                    cargo.includes(termoBusca) ||
                    empresa.includes(termoBusca) ||
                    descricao.includes(termoBusca);

                const atendeLocalTexto = !termoLocal || local.includes(termoLocal);

                const atendeLocal =
                    !filtrosCheckbox.localizacao ||
                    filtrosCheckbox.localizacao.length === 0 ||
                    filtrosCheckbox.localizacao.some(
                        (op) => normalizarTexto(op) === local || local.includes(normalizarTexto(op.split(",")[0]))
                    );

                const atendeModelo =
                    !filtrosCheckbox.modelo ||
                    filtrosCheckbox.modelo.length === 0 ||
                    filtrosCheckbox.modelo.some(
                        (op) => normalizarTexto(op) === normalizarTexto(vaga.modelo)
                    );

                const atendeContrato =
                    !filtrosCheckbox.contrato ||
                    filtrosCheckbox.contrato.length === 0 ||
                    filtrosCheckbox.contrato.some(
                        (op) => normalizarTexto(op) === normalizarTexto(vaga.contrato)
                    );

                const atendeNivel =
                    !filtrosCheckbox.nivel ||
                    filtrosCheckbox.nivel.length === 0 ||
                    filtrosCheckbox.nivel.some(
                        (op) => normalizarTexto(op) === normalizarTexto(vaga.nivel)
                    );

                return (
                    atendeBusca &&
                    atendeLocalTexto &&
                    atendeLocal &&
                    atendeModelo &&
                    atendeContrato &&
                    atendeNivel
                );
            });

            containerListaVagasWrapper.innerHTML = "";
            const listaVagasElemento = criarListaVagas(vagasFiltradas, true);

            const botoesCandidatar = listaVagasElemento.querySelectorAll('.btn-candidatar');
            botoesCandidatar.forEach((botao) => {
                botao.addEventListener('click', (e) => {
                    e.preventDefault();
                    abrirModalCandidatar();
                });
            });

            containerListaVagasWrapper.appendChild(listaVagasElemento);
        } catch (err) {
            console.error("Erro ao carregar vagas:", err);
            containerListaVagasWrapper.innerHTML = `<p class="sem-vagas">Erro ao carregar as vagas. Tente novamente mais tarde.</p>`;
        }
    }

    const topoContainer = document.createElement("div");
    topoContainer.classList.add("vi-topo-busca-container");

    const barraBuscaComponente = criarBarraBusca((cargo, local) => {
        filtroTextoBusca = { cargo, local };
        atualizarVagasExibidas(false);
    });
    barraBuscaComponente.classList.add("vi-barra-busca-wrapper");

    const inputsBusca = barraBuscaComponente.querySelectorAll('input');
    if (inputsBusca.length >= 2) {
        inputsBusca[0].value = filtroTextoBusca.cargo;
        inputsBusca[1].value = filtroTextoBusca.local;
    }

    topoContainer.appendChild(barraBuscaComponente);
    main.appendChild(topoContainer);

    const layout = document.createElement("div");
    layout.classList.add("vi-layout-vagas-container");

    const areaCentralVagas = document.createElement("div");
    areaCentralVagas.classList.add("vi-area-central-vagas");

    areaCentralVagas.appendChild(containerListaVagasWrapper);

    layout.appendChild(containerFiltrosWrapper);
    layout.appendChild(areaCentralVagas);
    main.appendChild(layout);

    atualizarVagasExibidas(true);

    return main;
}