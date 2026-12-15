import { criarSidebar } from '../components/sidebar.js';
import { criarBarraBusca } from '../components/barra-busca.js';
import { criarFiltrosVagas } from '../components/filtros-vaga.js';
import { criarListaVagas } from '../components/lista-vagas.js';

const idsVagasFavoritasEmMemoria = new Set();
let idUsuarioFavoritosAtual = null;

function obterTokenAutenticacao() {
    return (
        localStorage.getItem('token') ||
        localStorage.getItem('access_token') ||
        sessionStorage.getItem('token') ||
        ''
    );
}

export async function verificarUsuarioLogadoApi() {
    const token = obterTokenAutenticacao();
    if (!token) {
        return null;
    }

    const endpoints = ['/autenticacao/me', '/autenticacao/usuario', '/usuario/me', '/me'];

    for (const endpoint of endpoints) {
        try {
            const response = await fetch(endpoint, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.status === 404) continue;
            if (response.status === 401 || response.status === 403) return null;
            if (!response.ok) continue;

            const payload = await response.json().catch(() => null);
            const bruto = payload?.usuario || payload?.user || payload?.dados || payload;
            if (!bruto || typeof bruto !== 'object') continue;

            const nome =
                bruto.nome_completo ||
                bruto.nome ||
                bruto.razao_social ||
                bruto.nome_fantasia ||
                bruto.user_metadata?.nome_completo ||
                bruto.user_metadata?.nome ||
                bruto.email ||
                'Candidato';

            const perfil = String(
                bruto.perfil_usuario ||
                bruto.perfil ||
                bruto.tipo_usuario ||
                bruto.user_metadata?.perfil_usuario ||
                bruto.user_metadata?.perfil ||
                ''
            )
                .trim()
                .toLowerCase();

            return {
                id: bruto.id_usuario ?? bruto.id ?? null,
                nome,
                perfil,
                email: bruto.email || ''
            };
        } catch {
            // Tenta o próximo endpoint disponível caso o prefixo da rota varie
        }
    }

    return null;
}

export async function carregarFavoritosDoBackend() {
    const token = obterTokenAutenticacao();
    if (!token) {
        return [];
    }

    try {
        const response = await fetch('/vagas/favoritas', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            return obterIdsVagasFavoritadas();
        }

        const payload = await response.json().catch(() => ({}));
        const idsBackend = Array.isArray(payload.ids)
            ? payload.ids
            : (payload.favoritos || []).map((item) => item.id_vaga);

        idsVagasFavoritasEmMemoria.clear();
        idsBackend.forEach((id) => {
            const num = Number(id);
            if (num) idsVagasFavoritasEmMemoria.add(num);
        });

        const idsAtualizados = obterIdsVagasFavoritadas();
        window.dispatchEvent(
            new CustomEvent('vagasFavoritasAlteradas', {
                detail: {
                    favoritos: idsAtualizados
                }
            })
        );

        return idsAtualizados;
    } catch (err) {
        console.error('Erro ao carregar favoritos do backend:', err);
        return obterIdsVagasFavoritadas();
    }
}

export function obterIdsVagasFavoritadas() {
    return Array.from(idsVagasFavoritasEmMemoria);
}

export function isVagaFavoritada(vagaId) {
    return idsVagasFavoritasEmMemoria.has(Number(vagaId));
}

export async function alternarFavoritoVaga(vagaId) {
    const idNum = Number(vagaId);
    if (!idNum) return false;

    const token = obterTokenAutenticacao();
    let favoritadaAgora = !idsVagasFavoritasEmMemoria.has(idNum);

    if (token) {
        try {
            const response = await fetch('/vagas/favoritas/toggle', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ id_vaga: idNum })
            });

            if (response.ok) {
                const data = await response.json().catch(() => ({}));
                if (typeof data.favoritada === 'boolean') {
                    favoritadaAgora = data.favoritada;
                }
            } else {
                const erroBody = await response.json().catch(() => ({}));
                console.error('Falha ao persistir favorito no backend:', erroBody.erro || response.status);
            }
        } catch (err) {
            console.error('Erro de rede ao alternar favorito:', err);
        }
    }

    if (favoritadaAgora) {
        idsVagasFavoritasEmMemoria.add(idNum);
    } else {
        idsVagasFavoritasEmMemoria.delete(idNum);
    }

    window.dispatchEvent(
        new CustomEvent('vagasFavoritasAlteradas', {
            detail: {
                vagaId: idNum,
                favoritada: favoritadaAgora,
                favoritos: obterIdsVagasFavoritadas()
            }
        })
    );

    return favoritadaAgora;
}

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
    const area = vaga.area || vaga.cargo || titulo;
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
        cargo: area,
        area,
        empresa,
        localizacao,
        modelo,
        contrato,
        nivel,
        salario,
        dias: vaga.dias ?? calcularDiasDesde(vaga.data_abertura)
    };
}

export const TODAS_AS_VAGAS = [];

export async function buscarTodasVagasRecrutadoresApi() {
    const token = obterTokenAutenticacao();
    const headers = token
        ? { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
        : { 'Content-Type': 'application/json' };

    const response = await fetch('/vagas/publicas', { headers });
    if (!response.ok) {
        const erroBody = await response.json().catch(() => ({}));
        throw new Error(erroBody.erro || `Erro HTTP ${response.status} ao buscar vagas.`);
    }

    const payload = await response.json().catch(() => ({}));
    const registros = Array.isArray(payload) ? payload : (payload.vagas || []);
    const normalizadas = registros.map(normalizarVagaApi);

    TODAS_AS_VAGAS.splice(0, TODAS_AS_VAGAS.length, ...normalizadas);
    return normalizadas;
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

function resolverIdVagaDoClique(evento, btnFav, vagasAtuais) {
    if (evento?.detail?.vagaId) {
        return Number(evento.detail.vagaId);
    }

    const cardVaga =
        btnFav.closest('[data-vaga-id], [data-id], [data-vaga], .card-vaga, .vaga-card, article, li') ||
        btnFav.parentElement;

    const idDireto = Number(
        btnFav.dataset.vagaId ||
        btnFav.dataset.id ||
        btnFav.dataset.vaga ||
        cardVaga?.dataset?.vagaId ||
        cardVaga?.dataset?.id ||
        cardVaga?.dataset?.vaga
    );
    if (idDireto) return idDireto;

    const textoCard = normalizarTexto(cardVaga?.textContent || '');
    if (textoCard) {
        const vagaPorTitulo = vagasAtuais.find((vaga) =>
            vaga.titulo && textoCard.includes(normalizarTexto(vaga.titulo))
        );
        if (vagaPorTitulo) return Number(vagaPorTitulo.id);
    }

    const cards = Array.from(
        evento.currentTarget.querySelectorAll('[data-vaga-id], [data-id], .card-vaga, .vaga-card, article, li')
    );
    const indice = cardVaga ? cards.indexOf(cardVaga) : -1;
    if (indice >= 0 && vagasAtuais[indice]) {
        return Number(vagasAtuais[indice].id);
    }

    return 0;
}

function limparValoresIniciaisBusca(containerBusca) {
    if (!containerBusca) return;

    const inputs = containerBusca.querySelectorAll('input, textarea');
    inputs.forEach((campo) => {
        const valorAtual = normalizarTexto(campo.value || campo.defaultValue || '');
        if (valorAtual === 'analista de dados' || valorAtual === 'sorocaba - sp' || valorAtual === 'sorocaba, sp' || campo.value) {
            campo.defaultValue = '';
            campo.removeAttribute('value');
            campo.value = '';
            campo.dispatchEvent(new Event('input', { bubbles: true }));
            campo.dispatchEvent(new Event('change', { bubbles: true }));
        }
    });
}

function garantirEstiloPadraoFavoritas() {
    if (document.getElementById('estilo-buscar-vagas-favoritas')) return;

    const style = document.createElement('style');
    style.id = 'estilo-buscar-vagas-favoritas';
    style.textContent = `
        .pagina-candidato-vagas-wrapper {
            display: flex;
            width: 100%;
            min-height: 100vh;
            background-color: #f8fafc;
        }

        .pagina-candidato-vagas-wrapper .conteudo-principal {
            flex: 1;
            padding: 2rem;
            background-color: #f8fafc;
        }

        .pagina-candidato-vagas-wrapper .header-saudacao {
            margin-bottom: 1.5rem;
        }

        .pagina-candidato-vagas-wrapper .header-saudacao h1 {
            margin: 0;
            font-size: 1.75rem;
            font-weight: 700;
            color: #0f172a;
        }

        .pagina-candidato-vagas-wrapper .header-saudacao p {
            margin: 0.25rem 0 0;
            font-size: 0.925rem;
            color: #64748b;
        }

        .pagina-candidato-vagas-wrapper .cv-barra-busca-box {
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 0.85rem 1rem;
            margin-bottom: 1.5rem;
            box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
        }

        .pagina-candidato-vagas-wrapper .cv-layout-vagas {
            display: flex;
            gap: 1.5rem;
            align-items: flex-start;
        }

        .pagina-candidato-vagas-wrapper .cv-filtros-aside {
            flex: 0 0 270px;
            background: transparent;
            border: none;
            box-shadow: none;
            padding: 0;
        }

        .pagina-candidato-vagas-wrapper .cv-filtros-aside > * {
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
        }

        .pagina-candidato-vagas-wrapper .cv-lista-vagas-box {
            flex: 1;
            min-width: 0;
        }

        .pagina-candidato-vagas-wrapper .cv-estado-mensagem {
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 2rem;
            text-align: center;
            color: #64748b;
        }
    `;
    document.head.appendChild(style);
}

export function renderCandidatoVagas() {
    garantirEstiloPadraoFavoritas();

    let filtroTextoBusca = { cargo: "", local: "" };
    let filtrosCheckbox = {};
    let todasAsVagasApi = null;
    let vagasFiltradasAtuais = [];
    let usuarioLogado = null;

    const containerPrincipal = document.createElement("div");
    containerPrincipal.className = "pagina-candidato-vagas-wrapper";

    let sidebarAtual = criarSidebar("candidato", "Carregando...");
    containerPrincipal.appendChild(sidebarAtual);

    const main = document.createElement("main");
    main.classList.add("conteudo-principal");

    const cabecalho = document.createElement("header");
    cabecalho.className = "header-saudacao";

    const titulo = document.createElement("h1");
    titulo.textContent = "Buscar Vagas";

    const subtitulo = document.createElement("p");
    subtitulo.textContent = "Encontre oportunidades abertas criadas pelos recrutadores e filtre por localização, modelo, contrato e nível";

    cabecalho.appendChild(titulo);
    cabecalho.appendChild(subtitulo);
    main.appendChild(cabecalho);

    const barraBuscaBox = document.createElement("div");
    barraBuscaBox.className = "cv-barra-busca-box";

    const barraBuscaComponente = criarBarraBusca((cargo, local) => {
        filtroTextoBusca = { cargo, local };
        atualizarVagasExibidas(false);
    });
    barraBuscaBox.appendChild(barraBuscaComponente);
    limparValoresIniciaisBusca(barraBuscaBox);
    main.appendChild(barraBuscaBox);

    const layout = document.createElement("div");
    layout.className = "cv-layout-vagas";

    const containerFiltrosWrapper = document.createElement("aside");
    containerFiltrosWrapper.className = "cv-filtros-aside";

    const containerListaVagasWrapper = document.createElement("div");
    containerListaVagasWrapper.className = "cv-lista-vagas-box";

    const sincronizarVisualFavoritos = () => {
        containerListaVagasWrapper
            .querySelectorAll('[data-vaga-id], [data-id], .card-vaga, .vaga-card, article, li')
            .forEach((card, indice) => {
                const btnFav = card.querySelector('.btn-favoritar, .btn-favoritar-vaga, [data-acao="favoritar"]');
                if (!btnFav) return;

                let id = Number(
                    btnFav.dataset.vagaId ||
                    btnFav.dataset.id ||
                    card.dataset.vagaId ||
                    card.dataset.id
                );

                if (!id) {
                    const textoCard = normalizarTexto(card.textContent || '');
                    const encontrada = vagasFiltradasAtuais.find((v) =>
                        v.titulo && textoCard.includes(normalizarTexto(v.titulo))
                    );
                    id = encontrada ? Number(encontrada.id) : Number(vagasFiltradasAtuais[indice]?.id || 0);
                }

                if (!id) return;

                const ativa = isVagaFavoritada(id);
                btnFav.classList.toggle('ativa', ativa);
                btnFav.classList.toggle('favoritada', ativa);
                btnFav.classList.toggle('salvo', ativa);
                btnFav.setAttribute('aria-pressed', String(ativa));
                btnFav.title = ativa ? 'Remover dos favoritos' : 'Favoritar vaga';
            });
    };

    const renderizarFiltrosDinamicos = (vagas) => {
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
    };

    const carregarUsuarioViaApi = async () => {
        const usuario = await verificarUsuarioLogadoApi();
        usuarioLogado = usuario;

        const novoId = usuario?.id ?? null;
        if (idUsuarioFavoritosAtual !== novoId) {
            idsVagasFavoritasEmMemoria.clear();
            idUsuarioFavoritosAtual = novoId;
        }

        const novaSidebar = criarSidebar(
            usuario?.perfil || "candidato",
            usuario?.nome || "Candidato"
        );
        sidebarAtual.replaceWith(novaSidebar);
        sidebarAtual = novaSidebar;
    };

    const atualizarVagasExibidas = async (recarregarApi = false) => {
        try {
            limparValoresIniciaisBusca(barraBuscaBox);

            if (!usuarioLogado) {
                await carregarUsuarioViaApi();
            }

            if (recarregarApi || idsVagasFavoritasEmMemoria.size === 0) {
                await carregarFavoritosDoBackend();
            }

            if (!todasAsVagasApi || recarregarApi) {
                containerListaVagasWrapper.innerHTML = `<p class="cv-estado-mensagem">Carregando vagas...</p>`;
                todasAsVagasApi = await buscarTodasVagasRecrutadoresApi();
                renderizarFiltrosDinamicos(todasAsVagasApi);
            }

            const termoBusca = normalizarTexto(filtroTextoBusca.cargo);
            const termoLocal = normalizarTexto(String(filtroTextoBusca.local || "").split("-")[0]);

            vagasFiltradasAtuais = todasAsVagasApi.filter((vaga) => {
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
            containerListaVagasWrapper.appendChild(criarListaVagas(vagasFiltradasAtuais));
            sincronizarVisualFavoritos();
        } catch (err) {
            console.error("Erro ao carregar vagas do candidato:", err);
            containerListaVagasWrapper.innerHTML = `<p class="cv-estado-mensagem">Erro ao carregar as vagas. Tente novamente mais tarde.</p>`;
        }
    };

    const lidarComFavorito = async (evento) => {
        const btnFav = evento.target.closest('.btn-favoritar, .btn-favoritar-vaga, [data-acao="favoritar"]');
        if (!btnFav) return;

        evento.preventDefault();
        evento.stopPropagation();

        const vagaId = resolverIdVagaDoClique(evento, btnFav, vagasFiltradasAtuais);
        if (!vagaId) return;

        await alternarFavoritoVaga(vagaId);
        sincronizarVisualFavoritos();
    };

    containerListaVagasWrapper.addEventListener('favoritarVagaSolicitado', lidarComFavorito);
    containerListaVagasWrapper.addEventListener('click', lidarComFavorito);

    const onFavoritosAlterados = () => {
        sincronizarVisualFavoritos();
    };
    window.addEventListener('vagasFavoritasAlteradas', onFavoritosAlterados);

    layout.appendChild(containerFiltrosWrapper);
    layout.appendChild(containerListaVagasWrapper);

    main.appendChild(layout);
    containerPrincipal.appendChild(main);

    atualizarVagasExibidas(true);

    return containerPrincipal;
}