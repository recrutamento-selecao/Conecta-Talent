import { criarBarraBusca } from '../components/barra-busca.js';
import { criarFiltrosVagas } from '../components/filtros-vaga.js';
import { criarListaVagas } from '../components/lista-vagas.js';
import { criarHeader } from '../components/header.js';
import { abrirModalCandidatar } from './modal-candidatar-se.js'; 
import { api } from '../utils/api.js';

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
            { rotulo: "PJ", valor: "PJ", selecionado: false }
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
 
export function renderVagasInicio() {
    let filtroTextoBusca = { cargo: "", local: "" };
    let filtrosCheckbox = {};
 
    // Lê os dados salvos da Home vindos via sessionStorage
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
 
    // Elemento principal utilizando a classe do CSS
    const main = document.createElement("main");
    main.classList.add("page-vagas-inicio");
 
    // 1. HEADER PÚBLICO
    main.appendChild(criarHeader({ mostrarNavegacao: false }));
 
    // Container da lista de vagas
    const containerListaVagasWrapper = document.createElement("div");
    containerListaVagasWrapper.classList.add("vi-lista-vagas-wrapper");
 
    // Função assíncrona para buscar e filtrar vagas diretamente no Supabase ou localmente
    async function atualizarVagasExibidas() {
        try {
            const registros = await api('/api/vagas');
            const TODAS_AS_VAGAS_LOCAL = registros.map(vaga => ({
                id: vaga.id_vaga,
                titulo: vaga.titulo_vaga || '',
                empresa: vaga.unidade?.nome_fantasia || '',
                localizacao: [vaga.unidade?.endereco?.cidade, vaga.unidade?.endereco?.estado].filter(Boolean).join(', '),
                modelo: vaga.modalidade === 'Hibrido' ? 'Híbrido' : vaga.modalidade,
                contrato: vaga.tipo_contrato || '',
                nivel: '',
                salario: Number(vaga.remuneracao || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
                dias: Math.max(0, Math.floor((Date.now() - new Date(vaga.data_abertura).getTime()) / 86400000))
            }));

            const vagasFiltradas = TODAS_AS_VAGAS_LOCAL.filter((vaga) => {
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
            // -------------------------------------------------------------

            containerListaVagasWrapper.innerHTML = "";
            const listaVagasElemento = criarListaVagas(vagasFiltradas, true);
            
            containerListaVagasWrapper.appendChild(listaVagasElemento);

        } catch (err) {
            console.error("Erro ao carregar vagas:", err);
            containerListaVagasWrapper.innerHTML = `<p class="sem-vagas">Erro ao carregar as vagas. Tente novamente mais tarde.</p>`;
        }
    }
 
    // 2. BARRA DE BUSCA
    const topoContainer = document.createElement("div");
    topoContainer.classList.add("vi-topo-busca-container");
 
    const barraBuscaComponente = criarBarraBusca((cargo, local) => {
        filtroTextoBusca = { cargo, local };
        atualizarVagasExibidas();
    });
    barraBuscaComponente.classList.add("vi-barra-busca-wrapper");
 
    const inputsBusca = barraBuscaComponente.querySelectorAll('input');
    if (inputsBusca.length >= 2) {
        inputsBusca[0].value = filtroTextoBusca.cargo;
        inputsBusca[1].value = filtroTextoBusca.local;
    }
 
    topoContainer.appendChild(barraBuscaComponente);
    main.appendChild(topoContainer);
 
    // 3. CORPO: Filtros e Lista
    const layout = document.createElement("div");
    layout.classList.add("vi-layout-vagas-container");
 
    const filtrosComponente = criarFiltrosVagas(FILTROS_DO_BANCO, (filtrosAtivos) => {
        filtrosCheckbox = filtrosAtivos;
        atualizarVagasExibidas();
    });
    filtrosComponente.classList.add("vi-filtros-lateral");
 
    const areaCentralVagas = document.createElement("div");
    areaCentralVagas.classList.add("vi-area-central-vagas");
 
    areaCentralVagas.appendChild(containerListaVagasWrapper);
 
    layout.appendChild(filtrosComponente);
    layout.appendChild(areaCentralVagas);
    main.appendChild(layout);
 
    atualizarVagasExibidas();
 
    return main;
}