import { mostrarMensagem, confirmarAcao } from '../utils/modais.js';
import { api } from "../utils/api.js";
import { criarSidebar } from "../components/sidebar.js";
import { criarTabela } from "../components/table.js";

function escaparHtml(texto = "") {
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function obterIniciais(titulo = "") {
  return (
    String(titulo || "")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(p => p[0]?.toUpperCase() || "")
      .join("") || "VG"
  );
}

function obterTokenSessao() {
  const direto =
    localStorage.getItem("token") ||
    localStorage.getItem("access_token") ||
    sessionStorage.getItem("token") ||
    sessionStorage.getItem("access_token");
  if (direto) return direto;

  for (let i = 0; i < localStorage.length; i++) {
    const chave = localStorage.key(i);
    if (chave && chave.includes("auth-token")) {
      try {
        const parsed = JSON.parse(localStorage.getItem(chave));
        if (parsed?.access_token) return parsed.access_token;
      } catch {
        // Ignora entradas inválidas
      }
    }
  }
  return "";
}

function obterUsuarioSessao() {
  try {
    const raw =
      localStorage.getItem("usuarioLogado") ||
      localStorage.getItem("user") ||
      localStorage.getItem("usuario");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function normalizarListaTexto(valor) {
  if (Array.isArray(valor)) {
    return valor.map(item => String(item ?? "").trim()).filter(Boolean);
  }
  if (!valor) return [];
  return String(valor)
    .split(/\r?\n/)
    .map(linha => linha.replace(/^\s*[-•*]\s*/, "").trim())
    .filter(Boolean);
}

function normalizarEtapas(etapas) {
  if (!Array.isArray(etapas) || etapas.length === 0) return [];

  return [...etapas].sort((a, b) => (a?.ordem_etapa ?? 0) - (b?.ordem_etapa ?? 0)).map(etapa => {
    if (typeof etapa === "string") {
      return { nome: etapa, perguntas: [] };
    }
    return {
      nome: etapa?.nome || etapa?.nome_etapa || "Etapa",
      perguntas: Array.isArray(etapa?.perguntas) ? etapa.perguntas : []
    };
  });
}

function normalizarVaga(vaga = {}, fallbackEmpresa = "") {
  const safeVaga = vaga && typeof vaga === "object" ? vaga : {};
  const unidadeObj = safeVaga.unidade || safeVaga.unidades || null;
  const enderecoObj = unidadeObj?.endereco || safeVaga.endereco || null;

  const cidadeUf = enderecoObj
    ? [enderecoObj.cidade, enderecoObj.estado ? String(enderecoObj.estado).toUpperCase() : ""]
        .filter(Boolean)
        .join(" - ")
    : "";

  const empresaNome =
    safeVaga.empresa ||
    safeVaga.nome_empresa ||
    unidadeObj?.nome_fantasia ||
    fallbackEmpresa ||
    "Nome da empresa";

  const localizacaoTexto =
    safeVaga.localizacao ||
    safeVaga.local ||
    cidadeUf ||
    "Local não informado";

  const etapasOrigem =
    Array.isArray(safeVaga.etapas) && safeVaga.etapas.length > 0
      ? safeVaga.etapas
      : Array.isArray(safeVaga.etapa_processo)
        ? safeVaga.etapa_processo
        : [];

  return {
    original: safeVaga,
    id: safeVaga.id_vaga ?? safeVaga.id ?? `${Date.now()}-${Math.random()}`,
    idUnidade: safeVaga.id_unidade ?? unidadeObj?.id_unidade ?? null,
    recrutador: safeVaga.recrutador || safeVaga.nome_recrutador || "",
    titulo: safeVaga.titulo_vaga || safeVaga.titulo || "Vaga sem título",
    empresa: empresaNome,
    area: safeVaga.area || "—",
    localizacao: localizacaoTexto,
    modalidade: safeVaga.modalidade || "Presencial",
    contrato: safeVaga.tipo_contrato || safeVaga.contrato || "CLT",
    status: safeVaga.status_vaga || safeVaga.status || "Aberta",
    descricao: safeVaga.descricao || "",
    responsabilidades: normalizarListaTexto(safeVaga.responsabilidades),
    requisitosObrigatorios: normalizarListaTexto(
      safeVaga.requisitosObrigatorios || safeVaga.requisitos_obrigatorios || safeVaga.requisito
    ),
    diferenciais: normalizarListaTexto(safeVaga.diferenciais),
    etapas: normalizarEtapas(etapasOrigem)
  };
}

function extrairValoresUnicos(lista, seletor) {
  const mapa = new Map();
  lista.forEach(item => {
    const bruto = seletor(item);
    if (!bruto) return;
    const limpo = String(bruto).trim();
    if (!limpo || limpo === "—") return;
    const chave = limpo.toLowerCase();
    if (!mapa.has(chave)) {
      mapa.set(chave, limpo);
    }
  });
  return Array.from(mapa.values()).sort((a, b) => a.localeCompare(b, "pt-BR"));
}

export function renderMinhasVagasRecrutador(recrutadorLogado = "Recrutador", perfil = "recrutador") {
  const usuarioSessao = obterUsuarioSessao();
  const metaUsuario = usuarioSessao?.user_metadata || {};
  const nomeSidebar =
    metaUsuario.full_name ||
    metaUsuario.display_name ||
    metaUsuario.name ||
    usuarioSessao?.nome ||
    usuarioSessao?.email ||
    recrutadorLogado ||
    "Recrutador";

  const empresaPadrao =
    metaUsuario.nomeEmpresa ||
    metaUsuario.nomeFantasia ||
    usuarioSessao?.nomeEmpresa ||
    usuarioSessao?.nomeFantasia ||
    "";

  const containerPagina = document.createElement("div");
  containerPagina.className = "pagina-layout-dashboard";

  const sidebar = criarSidebar("recrutador", nomeSidebar);
  containerPagina.appendChild(sidebar);

  const conteudoPrincipal = document.createElement("main");
  conteudoPrincipal.className = "conteudo-principal";
  containerPagina.appendChild(conteudoPrincipal);

  let vagasRecrutador = [];
  let carregandoVagas = true;
  let erroCarregamento = "";
  let vagaSelecionadaId = null;
  let paginaAtual = 1;
  let itensPorPagina = 6;
  let paginadasAtuais = [];

  const filtros = {
    busca: "",
    status: "todos",
    area: "todas",
    modalidade: "todas"
  };

  const cabecalho = document.createElement("div");
  cabecalho.className = "cabecalho-secao-acao";
  cabecalho.innerHTML = `
    <div>
      <h1 class="titulo-pagina">Minhas vagas</h1>
      <p class="subtitulo-pagina">Acompanhe todas as vagas cadastradas por você e veja seus detalhes.</p>
    </div>
  `;
  conteudoPrincipal.appendChild(cabecalho);

  const barraFiltros = document.createElement("section");
  barraFiltros.className = "bt-barra-filtros-inline";
  barraFiltros.innerHTML = `
    <div class="bt-campo-busca-wrap">
      <svg class="bt-icone-lupa" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="11" cy="11" r="8"></circle>
        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
      </svg>
      <input
        type="text"
        id="mvr-busca-inline"
        class="bt-input-busca-inline"
        placeholder="Buscar por título da vaga, empresa, local ou área..."
      />
    </div>

    <select id="mvr-select-status" class="bt-select-inline" aria-label="Status">
      <option value="todos">Status: Todos</option>
    </select>

    <select id="mvr-select-area" class="bt-select-inline" aria-label="Área">
      <option value="todas">Área: Todas</option>
    </select>

    <select id="mvr-select-modalidade" class="bt-select-inline" aria-label="Modalidade">
      <option value="todas">Modalidade: Todas</option>
    </select>

    <button type="button" id="mvr-btn-limpar-inline" class="bt-btn-limpar-inline">
      ↺ Limpar
    </button>
  `;
  conteudoPrincipal.appendChild(barraFiltros);

  const inputBusca = barraFiltros.querySelector("#mvr-busca-inline");
  const selectStatus = barraFiltros.querySelector("#mvr-select-status");
  const selectArea = barraFiltros.querySelector("#mvr-select-area");
  const selectModalidade = barraFiltros.querySelector("#mvr-select-modalidade");

  function preencherOpcoesSelect(selectEl, rotuloTodos, valorTodos, valores, valorAtual) {
    if (!selectEl) return;
    selectEl.innerHTML = `<option value="${escaparHtml(valorTodos)}">${escaparHtml(rotuloTodos)}</option>`;

    valores.forEach(val => {
      const opt = document.createElement("option");
      opt.value = val;
      opt.textContent = val;
      if (String(valorAtual).toLowerCase() === val.toLowerCase()) {
        opt.selected = true;
      }
      selectEl.appendChild(opt);
    });

    if (
      valorAtual !== valorTodos &&
      !valores.some(v => v.toLowerCase() === String(valorAtual).toLowerCase())
    ) {
      selectEl.value = valorTodos;
    }
  }

  function atualizarFiltrosComDados() {
    preencherOpcoesSelect(
      selectStatus,
      "Status: Todos",
      "todos",
      extrairValoresUnicos(vagasRecrutador, v => v.status),
      filtros.status
    );
    preencherOpcoesSelect(
      selectArea,
      "Área: Todas",
      "todas",
      extrairValoresUnicos(vagasRecrutador, v => v.area),
      filtros.area
    );
    preencherOpcoesSelect(
      selectModalidade,
      "Modalidade: Todas",
      "todas",
      extrairValoresUnicos(vagasRecrutador, v => v.modalidade),
      filtros.modalidade
    );

    filtros.status = selectStatus.value;
    filtros.area = selectArea.value;
    filtros.modalidade = selectModalidade.value;
  }

  const gradePrincipal = document.createElement("div");
  gradePrincipal.className = "bt-layout-split";

  const colunaTabela = document.createElement("div");
  colunaTabela.className = "bt-coluna-tabela";

  const painelDetalhe = document.createElement("aside");
  painelDetalhe.className = "bt-painel-detalhe";

  gradePrincipal.append(colunaTabela, painelDetalhe);
  conteudoPrincipal.appendChild(gradePrincipal);

  function sincronizarVisibilidadePainel(vaga) {
    if (!vaga) {
      painelDetalhe.style.display = "none";
      gradePrincipal.classList.remove("bt-painel-aberto");
      painelDetalhe.innerHTML = "";
      return true;
    }

    painelDetalhe.style.display = "";
    gradePrincipal.classList.add("bt-painel-aberto");
    return false;
  }

  function filtrarVagas() {
    const termo = filtros.busca.trim().toLowerCase();

    return vagasRecrutador.filter(v => {
      if (filtros.status !== "todos" && String(v.status).toLowerCase() !== filtros.status.toLowerCase()) {
        return false;
      }
      if (filtros.area !== "todas" && String(v.area).toLowerCase() !== filtros.area.toLowerCase()) {
        return false;
      }
      if (
        filtros.modalidade !== "todas" &&
        String(v.modalidade).toLowerCase() !== filtros.modalidade.toLowerCase()
      ) {
        return false;
      }

      if (termo) {
        const emTitulo = (v.titulo || "").toLowerCase().includes(termo);
        const emEmpresa = (v.empresa || "").toLowerCase().includes(termo);
        const emLocal = (v.localizacao || "").toLowerCase().includes(termo);
        const emArea = (v.area || "").toLowerCase().includes(termo);
        if (!emTitulo && !emEmpresa && !emLocal && !emArea) return false;
      }

      return true;
    });
  }

  function renderPainelDetalhe(vaga) {
    if (sincronizarVisibilidadePainel(vaga)) {
      return;
    }

    const responsabilidadesHtml = (vaga.responsabilidades || []).length > 0
      ? vaga.responsabilidades.map(item => `<li>${escaparHtml(item)}</li>`).join("")
      : `<li>Nenhuma responsabilidade informada.</li>`;

    const requisitosHtml = (vaga.requisitosObrigatorios || []).length > 0
      ? vaga.requisitosObrigatorios.map(item => `<li>${escaparHtml(item)}</li>`).join("")
      : `<li>Nenhum requisito obrigatório informado.</li>`;

    const diferenciaisHtml = (vaga.diferenciais || []).length > 0
      ? vaga.diferenciais.map(item => `<li>${escaparHtml(item)}</li>`).join("")
      : `<li>Nenhum diferencial informado.</li>`;

    const etapasHtml = (vaga.etapas || [])
      .map((etapa, idx) => {
        const nomeEtapa = typeof etapa === "string" ? etapa : etapa.nome;
        const perguntas = typeof etapa === "object" && Array.isArray(etapa.perguntas) ? etapa.perguntas : [];
        if (perguntas.length === 0) {
          return `<li>${idx + 1}. ${escaparHtml(nomeEtapa)}</li>`;
        }
        const itensPergunta = perguntas
          .map((p, pIdx) => {
            const rotulo = p.obrigatoria ? "Obrigatória" : "Optativa";
            const enunciado = (p.enunciado || "").trim() || `Pergunta ${pIdx + 1}`;
            return `<li>${escaparHtml(enunciado)} <em>(${rotulo})</em></li>`;
          })
          .join("");
        return `<li>${idx + 1}. ${escaparHtml(nomeEtapa)}<ul>${itensPergunta}</ul></li>`;
      })
      .join("");

    painelDetalhe.innerHTML = `
      <div class="bt-figma-topo">
        <div class="bt-celula-candidato">
          <span class="bt-avatar-tabela">${escaparHtml(obterIniciais(vaga.titulo))}</span>
          <div>
            <h3 class="bt-figma-nome">${escaparHtml(vaga.titulo)}</h3>
            <p class="bt-figma-cargo-topo">${escaparHtml(vaga.empresa || "Nome da empresa")}</p>
          </div>
        </div>
        <button type="button" id="mvr-fechar-painel" class="bt-btn-fechar-painel" title="Fechar">✕</button>
      </div>

      <div class="bt-figma-chips-linha">
        <span class="bt-figma-chip">📍 ${escaparHtml(vaga.localizacao || "Local")}</span>
        <span class="bt-figma-chip">💼 ${escaparHtml(vaga.contrato || "Contrato")}</span>
        <span class="bt-figma-chip">🏠 ${escaparHtml(vaga.modalidade || "Modalidade")}</span>
        <span class="bt-figma-chip">📁 ${escaparHtml(vaga.area || "Área")}</span>
      </div>

      <div class="bt-detalhe-corpo bt-figma-corpo">
        <div class="bt-figma-bloco">
          <h4>Descrição da vaga</h4>
          <p class="bt-figma-texto">${escaparHtml(vaga.descricao || "Sem descrição informada.")}</p>
        </div>

        <hr class="bt-figma-divisor" />

        <div class="bt-figma-bloco">
          <h4>Principais responsabilidades</h4>
          <ul class="bt-figma-texto">${responsabilidadesHtml}</ul>
        </div>

        <hr class="bt-figma-divisor" />

        <div class="bt-figma-bloco">
          <h4>Requisitos obrigatórios</h4>
          <ul class="bt-figma-texto">${requisitosHtml}</ul>
        </div>

        <hr class="bt-figma-divisor" />

        <div class="bt-figma-bloco">
          <h4>Diferenciais</h4>
          <ul class="bt-figma-texto">${diferenciaisHtml}</ul>
        </div>

        <hr class="bt-figma-divisor" />

        <div class="bt-figma-bloco">
          <h4>Processo seletivo</h4>
          <ol class="bt-figma-texto" style="list-style: none; padding-left: 0;">${etapasHtml || "<li>Não há etapas persistidas para esta vaga.</li>"}</ol>
        </div>

        <hr class="bt-figma-divisor" />

        <div class="bt-figma-formacao-grid">
          <div class="bt-figma-box-formacao">
            <span class="bt-figma-box-label">ÁREA</span>
            <strong class="bt-figma-box-valor">${escaparHtml(vaga.area || "—")}</strong>
          </div>
          <div class="bt-figma-box-formacao">
            <span class="bt-figma-box-label">CONTRATO</span>
            <strong class="bt-figma-box-valor">${escaparHtml(vaga.contrato || "—")}</strong>
          </div>
          <div class="bt-figma-box-formacao">
            <span class="bt-figma-box-label">MODALIDADE</span>
            <strong class="bt-figma-box-valor">${escaparHtml(vaga.modalidade || "—")}</strong>
          </div>
        </div>
      </div>
    `;

    const acoes = document.createElement('div');
    acoes.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;padding:12px';
    const executar = async (metodo, dados) => {
        try { await api(`/api/vagas/${vaga.id}`, {method: metodo, ...(dados ? {body:JSON.stringify(dados)} : {})}); await carregarVagas(); }
        catch (erro) { mostrarMensagem(erro.message); }
    };
    const botao = (texto, acao) => { const b=document.createElement('button'); b.type='button'; b.className='botao-secundario'; b.textContent=texto; b.onclick=acao; acoes.append(b); };
    botao('Editar', () => { sessionStorage.setItem('vagaEdicaoV4', String(vaga.id)); window.location.hash='#criar-vaga'; });
    botao(vaga.status === 'Pausada' ? 'Reativar' : 'Pausar', () => executar('PUT', {status_vaga:vaga.status === 'Pausada' ? 'Ativa' : 'Pausada'}));
    botao('Duplicar', async () => { if(await confirmarAcao('Duplicar como rascunho?')) { try { await api(`/api/vagas/${vaga.id}/duplicar`,{method:'POST'}); await carregarVagas(); } catch(erro){mostrarMensagem(erro.message);} } });
    botao('Encerrar', async () => { if(await confirmarAcao('Encerrar esta vaga?')) executar('PUT',{status_vaga:'Concluída'}); });
    botao('Excluir', async () => { if(await confirmarAcao('Excluir esta vaga? Vagas com candidaturas serão preservadas.')) executar('DELETE'); });
    painelDetalhe.prepend(acoes);
    painelDetalhe.querySelector("#mvr-fechar-painel")?.addEventListener("click", () => {
      vagaSelecionadaId = null;
      colunaTabela.querySelectorAll("tbody tr").forEach(r => r.classList.remove("bt-linha-ativa"));
      renderPainelDetalhe(null);
    });
  }

  const colunas = [
    {
      titulo: "Vaga",
      chave: "titulo",
      ordenavel: true,
      render: (_, item) => {
        const wrap = document.createElement("div");
        wrap.className = "bt-celula-candidato";

        const avatar = document.createElement("span");
        avatar.className = "bt-avatar-tabela";
        avatar.textContent = obterIniciais(item.titulo);

        const info = document.createElement("div");
        info.innerHTML = `
          <strong class="bt-tabela-nome">${escaparHtml(item.titulo)}</strong>
          <span class="bt-tabela-sub">${escaparHtml(item.empresa || "Nome da empresa")}</span>
        `;

        wrap.append(avatar, info);
        return wrap;
      }
    },
    {
      titulo: "Área",
      chave: "area",
      ordenavel: true
    },
    {
      titulo: "Localização",
      chave: "localizacao",
      ordenavel: true,
      render: (_, item) => {
        const info = document.createElement("div");
        info.innerHTML = `
          <span class="bt-tabela-principal">${escaparHtml(item.localizacao || "Local")}</span>
          <span class="bt-tabela-sub">${escaparHtml(item.modalidade || "Modalidade")}</span>
        `;
        return info;
      }
    },
    {
      titulo: "Contrato",
      chave: "contrato",
      ordenavel: true
    },
    {
      titulo: "Status",
      chave: "status",
      ordenavel: true,
      render: val => {
        const badge = document.createElement("span");
        badge.className = "bt-badge-disponivel";
        badge.textContent = val;
        return badge;
      }
    }
  ];

  const tabelaInstancia = criarTabela(colunas, [], {
    container: colunaTabela,
    acoes: false,
    selecionavel: true
  });

  const barraPaginacao = document.createElement("div");
  barraPaginacao.className = "tabela-rodape mvr-barra-paginacao";
  barraPaginacao.style.display = "flex";
  barraPaginacao.style.alignItems = "center";
  barraPaginacao.style.justifyContent = "space-between";
  barraPaginacao.style.flexWrap = "wrap";
  barraPaginacao.style.gap = "12px";
  colunaTabela.appendChild(barraPaginacao);

  function sincronizarInteracoesTabela(totalItens, totalPaginas, inicio, fim) {
    const inicioTexto = totalItens === 0 ? 0 : inicio + 1;
    const fimTexto = Math.min(fim, totalItens);

    const textoResumo = carregandoVagas
      ? "Carregando vagas..."
      : erroCarregamento && totalItens === 0
        ? erroCarregamento
        : `Mostrando ${inicioTexto} a ${fimTexto} de ${totalItens} vagas`;

    barraPaginacao.innerHTML = `
      <span>${escaparHtml(textoResumo)}</span>
      <div class="bt-paginacao" style="display: flex; align-items: center; gap: 8px;">
        <span class="bt-pag-label">Itens por página:</span>
        <select id="mvr-select-por-pagina" class="bt-select-por-pagina" aria-label="Itens por página">
          <option value="6" ${itensPorPagina === 6 ? "selected" : ""}>6</option>
          <option value="10" ${itensPorPagina === 10 ? "selected" : ""}>10</option>
        </select>
        <button type="button" class="bt-btn-pag" data-pag="prev" ${paginaAtual <= 1 ? "disabled" : ""}>&lt;</button>
        ${Array.from({ length: totalPaginas }, (_, idx) => idx + 1)
          .map(
            num =>
              `<button type="button" class="bt-btn-pag ${num === paginaAtual ? "ativa" : ""}" data-pag="${num}">${num}</button>`
          )
          .join("")}
        <button type="button" class="bt-btn-pag" data-pag="next" ${paginaAtual >= totalPaginas ? "disabled" : ""}>&gt;</button>
      </div>
    `;

    barraPaginacao.querySelector("#mvr-select-por-pagina")?.addEventListener("change", e => {
      itensPorPagina = Number(e.target.value) || 6;
      paginaAtual = 1;
      atualizarTela();
    });

    barraPaginacao.querySelectorAll(".bt-btn-pag").forEach(btn => {
      btn.addEventListener("click", () => {
        const acao = btn.getAttribute("data-pag");
        if (acao === "prev" && paginaAtual > 1) paginaAtual--;
        else if (acao === "next" && paginaAtual < totalPaginas) paginaAtual++;
        else if (!Number.isNaN(Number(acao))) paginaAtual = Number(acao);
        atualizarTela();
      });
    });

    colunaTabela.querySelectorAll("tbody tr").forEach((tr, idx) => {
      const vaga = paginadasAtuais[idx];
      if (!vaga) return;
      if (vaga.id === vagaSelecionadaId) {
        tr.classList.add("bt-linha-ativa");
      }
      tr.style.cursor = "pointer";
      tr.addEventListener("click", e => {
        if (e.target.closest('input[type="checkbox"], button')) return;
        vagaSelecionadaId = vaga.id;
        renderPainelDetalhe(vaga);
        colunaTabela.querySelectorAll("tbody tr").forEach(r => r.classList.remove("bt-linha-ativa"));
        tr.classList.add("bt-linha-ativa");
      });
    });
  }

  function atualizarTela() {
    const filtradas = filtrarVagas();
    const totalItens = filtradas.length;
    const totalPaginas = Math.max(1, Math.ceil(totalItens / itensPorPagina));
    if (paginaAtual > totalPaginas) paginaAtual = totalPaginas;

    const inicio = (paginaAtual - 1) * itensPorPagina;
    const fim = inicio + itensPorPagina;
    paginadasAtuais = filtradas.slice(inicio, fim);

    if (vagaSelecionadaId !== null && !paginadasAtuais.some(v => v.id === vagaSelecionadaId)) {
      vagaSelecionadaId = null;
    }

    tabelaInstancia.atualizar(paginadasAtuais);
    sincronizarInteracoesTabela(totalItens, totalPaginas, inicio, fim);

    const selecionada = paginadasAtuais.find(v => v.id === vagaSelecionadaId) || null;
    renderPainelDetalhe(selecionada);
  }

  async function carregarVagas() {
    const token = obterTokenSessao();
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    try {
      const resp = await fetch(perfil === "empresa" ? "/api/vagas/empresa" : "/api/vagas/minhas", { headers });
      if (!resp.ok) {
        throw new Error(`Erro ao carregar vagas (HTTP ${resp.status}).`);
      }

      const dados = await resp.json();
      const listaBruta = Array.isArray(dados)
        ? dados
        : Array.isArray(dados?.vagas)
          ? dados.vagas
          : Array.isArray(dados?.data)
            ? dados.data
            : [];

      vagasRecrutador = listaBruta.map(item => normalizarVaga(item, empresaPadrao));
      erroCarregamento = "";
    } catch (err) {
      vagasRecrutador = [];
      erroCarregamento = err?.message || "Não foi possível carregar as vagas.";
    }

    carregandoVagas = false;
    atualizarFiltrosComDados();
    atualizarTela();
  }

  function aplicarFiltros() {
    filtros.busca = inputBusca.value;
    filtros.status = selectStatus.value;
    filtros.area = selectArea.value;
    filtros.modalidade = selectModalidade.value;
    paginaAtual = 1;
    atualizarTela();
  }

  inputBusca.addEventListener("input", aplicarFiltros);
  selectStatus.addEventListener("change", aplicarFiltros);
  selectArea.addEventListener("change", aplicarFiltros);
  selectModalidade.addEventListener("change", aplicarFiltros);

  barraFiltros.querySelector("#mvr-btn-limpar-inline").addEventListener("click", () => {
    inputBusca.value = "";
    selectStatus.value = "todos";
    selectArea.value = "todas";
    selectModalidade.value = "todas";
    aplicarFiltros();
  });

  atualizarFiltrosComDados();
  atualizarTela();
  carregarVagas();
  return containerPagina;
}