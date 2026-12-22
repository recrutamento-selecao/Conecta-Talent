import { mostrarMensagem } from '../utils/modais.js';
import { criarSidebar } from "../components/sidebar.js";
import { criarStepper } from "../components/stepper.js";
import { criarCampo } from "../components/campos.js";

const PASSOS = [
  { id: 1, titulo: "Informações básicas" },
  { id: 2, titulo: "Requisitos" },
  { id: 3, titulo: "Processo seletivo" },
  { id: 4, titulo: "Revisão e publicação" }
];

const VAGAS_EXEMPLO = [
  {
    id: 1,
    titulo: "Analista de Dados Pleno",
    empresa: "Conecta Talent",
    recrutador: "Recrutador",
    area: "Dados",
    contrato: "CLT",
    modalidade: "Híbrido",
    localizacao: "Sorocaba - SP",
    status: "Ativa",
    descricao: "Atuação na análise de dados comerciais e operacionais, construção de painéis e apoio ao acompanhamento de indicadores.",
    responsabilidades: [
      "Extrair e tratar bases com SQL e Power Query",
      "Acompanhar indicadores e apoiar relatórios gerenciais"
    ],
    requisitosObrigatorios: [
      "Experiência com SQL, Excel e ferramentas de BI",
      "Boa organização e atenção aos detalhes"
    ],
    diferenciais: [
      "Conhecimento em Python",
      "Experiência com modelagem dimensional"
    ],
    etapas: [
      { nome: "Inscrição", perguntas: [] },
      { nome: "Triagem", perguntas: [] },
      { nome: "Teste", perguntas: [] },
      { nome: "Entrevista", perguntas: [] },
      { nome: "Contratação", perguntas: [] }
    ]
  }
];

export const vagasRecrutadorEstado = VAGAS_EXEMPLO.map(v => ({
  ...v,
  responsabilidades: [...v.responsabilidades],
  requisitosObrigatorios: [...v.requisitosObrigatorios],
  diferenciais: [...v.diferenciais],
  etapas: v.etapas.map(e => ({ ...e, perguntas: [...(e.perguntas || [])] }))
}));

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
        // Ignora chaves não-JSON
      }
    }
  }
  return "";
}

function obterUsuarioLogado() {
  try {
    const raw = localStorage.getItem("usuarioLogado") || localStorage.getItem("user") || localStorage.getItem("usuario");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function hojeISO() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}

function estaAgendada(dataAbertura) {
  return Boolean(dataAbertura && dataAbertura > hojeISO());
}

function formatarDataBR(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || "—";
  const [ano, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${ano}`;
}

function dataDaquiADiasISO(dias = 30) {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  return d.toISOString().slice(0, 10);
}

function extrairLinhas(valor) {
  if (!valor) return [];
  return String(valor)
    .split(/\r?\n/)
    .map(item => item.trim())
    .filter(Boolean);
}

function escaparHtml(texto = "") {
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function ehEtapaDeTeste(nome = "") {
  return /teste/i.test(String(nome).trim());
}

function formatarLocalUnidade(unidade) {
  const end = unidade?.endereco;
  if (!end) return "";
  const cidade = end.cidade ? String(end.cidade).trim() : "";
  const uf = end.estado ? String(end.estado).trim().toUpperCase() : "";
  if (cidade && uf) return `${cidade} - ${uf}`;
  return cidade || uf || "";
}

function criarEstadoInicial(metaUsuario = {}) {
  return {
    basicos: {
      titulo: "",
      id_unidade: "",
      empresa: metaUsuario.nomeEmpresa || metaUsuario.nomeFantasia || "",
      area: "",
      contratacao: "CLT",
      modalidade: "Presencial",
      local: "",
      quantidade_vagas: "1",
      remuneracao: "0.00",
      carga_horaria: "40",
      data_abertura: hojeISO(),
      data_encerramento: dataDaquiADiasISO(30),
      status_vaga: "Ativa",
      descricao: ""
    },
    requisitos: {
      responsabilidades: [],
      obrigatorios: [],
      diferenciais: []
    },
    processo: {
      etapas: [
        { nome: "Inscrição", perguntas: [] },
        { nome: "Triagem", perguntas: [] },
        { nome: "Teste", perguntas: [] },
        { nome: "Entrevista", perguntas: [] },
        { nome: "Contratação", perguntas: [] }
      ]
    }
  };
}

export function renderCriarVaga(vagaEdicao = null) {
  const usuarioSessao = obterUsuarioLogado();
  const metaUsuario = usuarioSessao?.user_metadata || {};
  const recrutadorLogado =
    metaUsuario.full_name ||
    metaUsuario.display_name ||
    metaUsuario.name ||
    usuarioSessao?.email ||
    "Recrutador";

  const containerPagina = document.createElement("div");
  containerPagina.className = "pagina-layout-dashboard";

  const sidebar = criarSidebar(
    String(usuarioSessao?.perfil_usuario || usuarioSessao?.perfil || localStorage.getItem("perfilUsuario") || "recrutador").toLowerCase() === "empresa"
      ? "empresa"
      : "recrutador",
    recrutadorLogado
  );
  containerPagina.appendChild(sidebar);

  const conteudoPrincipal = document.createElement("main");
  conteudoPrincipal.className = "conteudo-principal";
  containerPagina.appendChild(conteudoPrincipal);

  const cabecalhoSecao = document.createElement("div");
  cabecalhoSecao.className = "cabecalho-secao-acao";
  cabecalhoSecao.innerHTML = `
    <div>
      <h1 class="titulo-pagina">${vagaEdicao ? "Editar vaga" : "Criar vaga"}</h1>
      <p class="subtitulo-pagina">Preencha as informações da vaga para publicá-la e atrair os melhores talentos.</p>
    </div>
  `;
  conteudoPrincipal.appendChild(cabecalhoSecao);

  const feedbackBox = document.createElement("div");
  feedbackBox.style.cssText =
    "display:none;margin-bottom:1rem;padding:0.85rem 1rem;border-radius:8px;font-size:0.95rem;";
  conteudoPrincipal.appendChild(feedbackBox);

  function rolarParaFeedback() {
    feedbackBox.scrollIntoView({ behavior: "smooth", block: "center" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function limparFeedback() {
    feedbackBox.style.display = "none";
    feedbackBox.innerHTML = "";
  }

  function mostrarFeedback(tipo, mensagem) {
    feedbackBox.style.display = "block";
    if (tipo === "erro") {
      feedbackBox.style.background = "#fef2f2";
      feedbackBox.style.color = "#991b1b";
      feedbackBox.style.border = "1px solid #fecaca";
    } else {
      feedbackBox.style.background = "#f0fdf4";
      feedbackBox.style.color = "#166534";
      feedbackBox.style.border = "1px solid #bbf7d0";
    }
    feedbackBox.textContent = mensagem;
    rolarParaFeedback();
  }

  const estado = criarEstadoInicial(metaUsuario);
  if (vagaEdicao) {
    const v = vagaEdicao;
    Object.assign(estado.basicos, {
      titulo: v.titulo_vaga,
      id_unidade: String(v.id_unidade),
      area: v.area || '',
      contratacao: v.tipo_contrato,
      modalidade: v.modalidade,
      local: v.localizacao || '',
      quantidade_vagas: String(v.quantidade_vagas),
      remuneracao: String(v.remuneracao),
      carga_horaria: String(v.carga_horaria || ''),
      data_abertura: v.data_abertura,
      data_encerramento: v.data_encerramento,
      status_vaga: v.status_vaga,
      descricao: v.descricao
    });
    const linhas = x => String(x || '').split(/\r?\n/).filter(Boolean);
    estado.requisitos = {
      responsabilidades: linhas(v.responsabilidades),
      obrigatorios: linhas(v.requisito),
      diferenciais: linhas(v.diferenciais)
    };
    estado.processo.etapas = (v.etapa_processo || [])
      .sort((a, b) => a.ordem_etapa - b.ordem_etapa)
      .map(e => ({ nome: e.nome_etapa, perguntas: e.perguntas || [] }));
  }

  let etapaAtual = 1;
  let unidadesEmpresa = [];
  let carregandoUnidades = true;
  let selectUnidadeEl = null;
  let inputLocalEl = null;

  const stepperArea = document.createElement("section");
  stepperArea.className = "cartao stepper-cartao";
  conteudoPrincipal.appendChild(stepperArea);

  const layout = document.createElement("div");
  layout.className = "layout-vaga";

  const cartaoFormulario = document.createElement("section");
  cartaoFormulario.className = "cartao cartao-formulario";

  const corpoFormulario = document.createElement("div");
  corpoFormulario.className = "corpo-formulario";

  const rodape = document.createElement("footer");
  rodape.className = "acoes-formulario-vaga";

  const anterior = document.createElement("button");
  anterior.type = "button";
  anterior.className = "botao-secundario";
  anterior.textContent = "Cancelar";

  const avancar = document.createElement("button");
  avancar.type = "button";
  avancar.className = "botao-primario";
  avancar.textContent = "Próximo";

  rodape.append(anterior, avancar);
  cartaoFormulario.append(corpoFormulario, rodape);

  const preview = document.createElement("aside");
  preview.className = "cartao preview-vaga";

  layout.append(cartaoFormulario, preview);
  conteudoPrincipal.appendChild(layout);

  function obterStatusEfetivo() {
    const statusAtual = estado.basicos.status_vaga || "Ativa";
    if (!vagaEdicao && estaAgendada(estado.basicos.data_abertura) && statusAtual === "Ativa") {
      return "Agendada";
    }
    return statusAtual;
  }

  function sincronizarUnidadePadrao() {
    if (unidadesEmpresa.length === 0) return;

    const atualExiste = unidadesEmpresa.some(
      u => String(u.id_unidade) === String(estado.basicos.id_unidade)
    );
    const selecionada = atualExiste
      ? unidadesEmpresa.find(u => String(u.id_unidade) === String(estado.basicos.id_unidade))
      : unidadesEmpresa[0];

    estado.basicos.id_unidade = String(selecionada.id_unidade);
    estado.basicos.empresa = selecionada.nome_fantasia || estado.basicos.empresa;

    if (!estado.basicos.local) {
      const localSugerido = formatarLocalUnidade(selecionada);
      if (localSugerido) {
        estado.basicos.local = localSugerido;
        if (inputLocalEl) inputLocalEl.value = localSugerido;
      }
    }
  }

  function resetarParaNovaVaga() {
    const novo = criarEstadoInicial(metaUsuario);
    estado.basicos = novo.basicos;
    estado.requisitos = novo.requisitos;
    estado.processo = novo.processo;
    sincronizarUnidadePadrao();
    etapaAtual = 1;
    renderizarEtapa();
    popularSelectUnidades(selectUnidadeEl);
    if (inputLocalEl) inputLocalEl.value = estado.basicos.local;
  }

  function mostrarConfirmacaoPosPublicacao(mensagemCadastro) {
    feedbackBox.style.display = "block";
    feedbackBox.style.background = "#f0fdf4";
    feedbackBox.style.color = "#166534";
    feedbackBox.style.border = "1px solid #bbf7d0";
    feedbackBox.innerHTML = "";

    const linhaTexto = document.createElement("div");
    linhaTexto.style.marginBottom = "0.75rem";
    linhaTexto.innerHTML = `
      <strong>${escaparHtml(mensagemCadastro)}</strong>
      <div style="margin-top:0.25rem;">Deseja ir para ver as vagas ou cadastrar uma nova vaga?</div>
    `;

    const botoesBox = document.createElement("div");
    botoesBox.style.cssText = "display:flex;flex-wrap:wrap;gap:0.65rem;";

    const btnVerVagas = document.createElement("button");
    btnVerVagas.type = "button";
    btnVerVagas.className = "botao-primario";
    btnVerVagas.textContent = "Ver vagas";
    btnVerVagas.addEventListener("click", () => {
      window.location.hash = "#minhas-vagas";
    });

    const btnNovaVaga = document.createElement("button");
    btnNovaVaga.type = "button";
    btnNovaVaga.className = "botao-secundario";
    btnNovaVaga.textContent = "Cadastrar nova vaga";
    btnNovaVaga.addEventListener("click", () => {
      limparFeedback();
      resetarParaNovaVaga();
    });

    botoesBox.append(btnVerVagas);
    if (!vagaEdicao) botoesBox.append(btnNovaVaga);
    feedbackBox.append(linhaTexto, botoesBox);
    rolarParaFeedback();
  }

  function popularSelectUnidades(selectEl) {
    if (!selectEl) return;
    selectEl.innerHTML = "";

    if (carregandoUnidades) {
      const optLoading = document.createElement("option");
      optLoading.value = "";
      optLoading.textContent = "Carregando unidades...";
      selectEl.appendChild(optLoading);
      selectEl.disabled = true;
      return;
    }

    selectEl.disabled = false;

    if (unidadesEmpresa.length === 0) {
      const optVazio = document.createElement("option");
      optVazio.value = "";
      optVazio.textContent = estado.basicos.empresa || "Nenhuma unidade encontrada";
      selectEl.appendChild(optVazio);
      return;
    }

    unidadesEmpresa.forEach((u) => {
      const opt = document.createElement("option");
      opt.value = String(u.id_unidade);
      const tipo = u.tipo_estabelecimento ? ` (${u.tipo_estabelecimento})` : "";
      const cidadeUf = formatarLocalUnidade(u);
      const sufixoLocal = cidadeUf ? ` — ${cidadeUf}` : "";
      opt.textContent = `${u.nome_fantasia}${tipo}${sufixoLocal}`;
      if (String(estado.basicos.id_unidade) === String(u.id_unidade)) {
        opt.selected = true;
      }
      selectEl.appendChild(opt);
    });
  }

  async function carregarUnidadesDaEmpresa() {
    const token = obterTokenSessao();
    if (!token) {
      carregandoUnidades = false;
      popularSelectUnidades(selectUnidadeEl);
      return;
    }

    try {
      const resp = await fetch("/api/vagas/unidades", {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!resp.ok) {
        throw new Error("Falha ao buscar unidades.");
      }

      const dados = await resp.json();
      unidadesEmpresa = Array.isArray(dados) ? dados : [];
      sincronizarUnidadePadrao();
    } catch {
      unidadesEmpresa = [];
    } finally {
      carregandoUnidades = false;
      popularSelectUnidades(selectUnidadeEl);
      atualizarPreview();
    }
  }

  function atualizarPreview() {
    const iniciais = (estado.basicos.empresa || "CT")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(p => p[0]?.toUpperCase() || "")
      .join("") || "CT";

    const responsabilidadesHtml = estado.requisitos.responsabilidades.length > 0
      ? estado.requisitos.responsabilidades.map(r => `<li>${escaparHtml(r)}</li>`).join("")
      : `<li class="preview-lista-vazia">Nenhuma responsabilidade informada.</li>`;

    const obrigatoriosHtml = estado.requisitos.obrigatorios.length > 0
      ? estado.requisitos.obrigatorios.map(r => `<li>${escaparHtml(r)}</li>`).join("")
      : `<li class="preview-lista-vazia">Nenhum requisito obrigatório informado.</li>`;

    const diferenciaisHtml = estado.requisitos.diferenciais.length > 0
      ? estado.requisitos.diferenciais.map(d => `<li>${escaparHtml(d)}</li>`).join("")
      : `<li class="preview-lista-vazia">Nenhum diferencial informado.</li>`;

    const etapasPreviewHtml = estado.processo.etapas.map(e => {
      const perguntas = Array.isArray(e.perguntas) ? e.perguntas : [];
      if (!ehEtapaDeTeste(e.nome) || perguntas.length === 0) {
        return `<li>${escaparHtml(e.nome)}</li>`;
      }

      const itensPergunta = perguntas
        .map((p, idx) => {
          const rotulo = p.obrigatoria ? "Obrigatória" : "Optativa";
          const enunciado = p.enunciado.trim() || `Pergunta ${idx + 1}`;
          return `<li>${escaparHtml(enunciado)} <em>(${rotulo})</em></li>`;
        })
        .join("");

      return `
        <li>
          ${escaparHtml(e.nome)}
          <ul class="preview-lista-perguntas-etapa">
            ${itensPergunta}
          </ul>
        </li>
      `;
    }).join("");

    const remNum = Number(estado.basicos.remuneracao);
    const remFormatada = !Number.isNaN(remNum) && remNum > 0
      ? remNum.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
      : "A combinar";

    const statusEfetivo = obterStatusEfetivo();
    const avisoAgendamento = estaAgendada(estado.basicos.data_abertura)
      ? `<div class="preview-aviso-agendamento" style="margin-top:0.75rem;padding:0.6rem 0.75rem;border-radius:8px;background:#eff6ff;color:#1d4ed8;font-size:0.85rem;border:1px solid #bfdbfe;">
           Agendada: será exibida para os candidatos a partir de <strong>${escaparHtml(formatarDataBR(estado.basicos.data_abertura))}</strong>.
         </div>`
      : "";

    preview.innerHTML = `
      <div class="preview-cabecalho-bloco">
        <strong class="preview-titulo-principal">Pré-visualização da vaga</strong>
        <span class="preview-subtitulo-principal">Veja como sua vaga será exibida para os candidatos.</span>
      </div>
      <div class="preview-card-interno">
        <div class="preview-topo-empresa">
          <div class="preview-icone-empresa">${escaparHtml(iniciais)}</div>
          <div>
            <h3 class="preview-titulo-vaga">${escaparHtml(estado.basicos.titulo || "Título da vaga")}</h3>
            <span class="preview-empresa-nome">${escaparHtml(estado.basicos.empresa || "Nome da empresa")}</span>
          </div>
        </div>
        <div class="preview-chips-container">
          <span class="chip-preview">📍 ${escaparHtml(estado.basicos.local || "Local")}</span>
          <span class="chip-preview">💼 ${escaparHtml(estado.basicos.contratacao || "Contrato")}</span>
          <span class="chip-preview">🏠 ${escaparHtml(estado.basicos.modalidade || "Modalidade")}</span>
          <span class="chip-preview">📁 ${escaparHtml(estado.basicos.area || "Área")}</span>
        </div>
        ${avisoAgendamento}
        <div class="preview-secao">
          <strong class="preview-rotulo-secao">Descrição da vaga</strong>
          <p class="preview-texto-descricao">${escaparHtml(estado.basicos.descricao || "Sem descrição informada.")}</p>
        </div>
        <div class="preview-secao">
          <strong class="preview-rotulo-secao">Principais responsabilidades</strong>
          <ul class="preview-lista-responsabilidades">
            ${responsabilidadesHtml}
          </ul>
        </div>
        <div class="preview-secao">
          <strong class="preview-rotulo-secao">Requisitos obrigatórios</strong>
          <ul class="preview-lista-requisitos">
            ${obrigatoriosHtml}
          </ul>
        </div>
        <div class="preview-secao">
          <strong class="preview-rotulo-secao">Diferenciais</strong>
          <ul class="preview-lista-diferenciais">
            ${diferenciaisHtml}
          </ul>
        </div>
        <div class="preview-secao">
          <strong class="preview-rotulo-secao">Processo seletivo</strong>
          <ol class="preview-lista-etapas">
            ${etapasPreviewHtml}
          </ol>
        </div>
        <div class="preview-grid-detalhes">
          <div class="preview-item-detalhe">
            <span class="preview-detalhe-rotulo">Vagas</span>
            <strong class="preview-detalhe-valor">${escaparHtml(estado.basicos.quantidade_vagas || "1")}</strong>
          </div>
          <div class="preview-item-detalhe">
            <span class="preview-detalhe-rotulo">Remuneração</span>
            <strong class="preview-detalhe-valor">${escaparHtml(remFormatada)}</strong>
          </div>
          <div class="preview-item-detalhe">
            <span class="preview-detalhe-rotulo">Status</span>
            <strong class="preview-detalhe-valor">${escaparHtml(statusEfetivo)}</strong>
          </div>
        </div>
      </div>
    `;
  }

  function renderPassoUm() {
    const div = document.createElement("div");
    div.className = "passo-container";
    div.innerHTML = `
      <h2 class="passo-titulo">Informações básicas</h2>
      <p class="passo-subtitulo">Defina os principais dados da vaga.</p>
    `;

    const grid = document.createElement("div");
    grid.className = "grade-campos-dupla";

    const cTitulo = criarCampo({
      rotulo: "Título da vaga",
      nome: "titulo",
      obrigatorio: true,
      valor: estado.basicos.titulo,
      placeholder: "Ex: Analista de Dados"
    });

    const grupoEmpresa = document.createElement("div");
    grupoEmpresa.className = "grupo-campo";

    const rotuloEmpresa = document.createElement("label");
    rotuloEmpresa.className = "campo-rotulo";
    rotuloEmpresa.htmlFor = "select-unidade-empresa";
    rotuloEmpresa.innerHTML = `Empresa / Unidade <span class="obrigatorio">*</span>`;

    selectUnidadeEl = document.createElement("select");
    selectUnidadeEl.id = "select-unidade-empresa";
    selectUnidadeEl.name = "id_unidade";
    selectUnidadeEl.required = true;
    popularSelectUnidades(selectUnidadeEl);

    grupoEmpresa.append(rotuloEmpresa, selectUnidadeEl);

    const cArea = criarCampo({
      rotulo: "Área",
      nome: "area",
      tipo: "text",
      obrigatorio: true,
      valor: estado.basicos.area,
      placeholder: "Ex: Dados, Tecnologia..."
    });

    const cContrato = criarCampo({
      rotulo: "Tipo de contrato",
      nome: "contratacao",
      tipo: "select",
      obrigatorio: true,
      valor: estado.basicos.contratacao,
      opcoes: ["CLT", "PJ", "Estágio", "Temporário"]
    });

    const cModalidade = criarCampo({
      rotulo: "Modalidade",
      nome: "modalidade",
      tipo: "select",
      obrigatorio: true,
      valor: estado.basicos.modalidade,
      opcoes: ["Presencial", "Hibrido", "Remoto", "Trabalho externo"]
    });

    const cLocal = criarCampo({
      rotulo: "Localização",
      nome: "local",
      obrigatorio: true,
      valor: estado.basicos.local,
      placeholder: "Ex: Sorocaba - SP"
    });
    inputLocalEl = cLocal.campo;

    const cQtdVagas = criarCampo({
      rotulo: "Quantidade de vagas",
      nome: "quantidade_vagas",
      tipo: "number",
      obrigatorio: true,
      valor: estado.basicos.quantidade_vagas,
      placeholder: "1"
    });

    const cRemuneracao = criarCampo({
      rotulo: "Remuneração (R$)",
      nome: "remuneracao",
      tipo: "text",
      obrigatorio: true,
      valor: Number(estado.basicos.remuneracao || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
      placeholder: "0,00"
    });

    const cCargaHoraria = criarCampo({
      rotulo: "Carga horária (h/semana)",
      nome: "carga_horaria",
      tipo: "number",
      obrigatorio: false,
      valor: estado.basicos.carga_horaria,
      placeholder: "40"
    });

    const cStatusVaga = criarCampo({
      rotulo: "Status da vaga",
      nome: "status_vaga",
      tipo: "select",
      obrigatorio: true,
      valor: estado.basicos.status_vaga,
      opcoes: ["Ativa", "Agendada", "Pausada", "Concluída"]
    });

    const cDataAbertura = criarCampo({
      rotulo: "Data de abertura",
      nome: "data_abertura",
      tipo: "date",
      obrigatorio: true,
      valor: estado.basicos.data_abertura
    });

    const cDataEncerramento = criarCampo({
      rotulo: "Data de encerramento",
      nome: "data_encerramento",
      tipo: "date",
      obrigatorio: true,
      valor: estado.basicos.data_encerramento
    });

    const cDescricao = criarCampo({
      rotulo: "Descrição da vaga",
      nome: "descricao",
      tipo: "textarea",
      obrigatorio: true,
      valor: estado.basicos.descricao,
      placeholder: "Descreva o contexto da vaga e o que você espera..."
    });

    cTitulo.campo.addEventListener("input", (e) => {
      estado.basicos.titulo = e.target.value;
      atualizarPreview();
    });

    selectUnidadeEl.addEventListener("change", (e) => {
      const idSelecionado = e.target.value;
      estado.basicos.id_unidade = idSelecionado;

      const unidadeEscolhida = unidadesEmpresa.find(
        u => String(u.id_unidade) === String(idSelecionado)
      );

      if (unidadeEscolhida) {
        estado.basicos.empresa = unidadeEscolhida.nome_fantasia || estado.basicos.empresa;
        const localUnidade = formatarLocalUnidade(unidadeEscolhida);
        if (localUnidade) {
          estado.basicos.local = localUnidade;
          cLocal.campo.value = localUnidade;
        }
      }

      atualizarPreview();
    });

    cArea.campo.addEventListener("input", (e) => {
      estado.basicos.area = e.target.value;
      atualizarPreview();
    });

    cContrato.campo.addEventListener("change", (e) => {
      estado.basicos.contratacao = e.target.value;
      atualizarPreview();
    });

    cModalidade.campo.addEventListener("change", (e) => {
      estado.basicos.modalidade = e.target.value;
      atualizarPreview();
    });

    cLocal.campo.addEventListener("input", (e) => {
      estado.basicos.local = e.target.value;
      atualizarPreview();
    });

    cQtdVagas.campo.addEventListener("input", (e) => {
      estado.basicos.quantidade_vagas = e.target.value;
      atualizarPreview();
    });

    cRemuneracao.campo.addEventListener("input", (e) => {
      const cents = Number(e.target.value.replace(/\D/g, "").slice(0, 12)) / 100;
      estado.basicos.remuneracao = String(cents);
      e.target.value = cents.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      atualizarPreview();
    });

    cCargaHoraria.campo.addEventListener("input", (e) => {
      estado.basicos.carga_horaria = e.target.value;
    });

    cStatusVaga.campo.addEventListener("change", (e) => {
      estado.basicos.status_vaga = e.target.value;
      atualizarPreview();
    });

    cRemuneracao.campo.inputMode = "numeric";
    cDataAbertura.campo.min = vagaEdicao?.data_abertura < hojeISO() ? vagaEdicao.data_abertura : hojeISO();

    const atualizarMin = () => {
      const d = new Date(estado.basicos.data_abertura + "T12:00:00Z");
      d.setUTCDate(d.getUTCDate() + 1);
      if (!isNaN(d)) cDataEncerramento.campo.min = d.toISOString().slice(0, 10);
    };
    atualizarMin();

    cDataAbertura.campo.addEventListener("change", (e) => {
      estado.basicos.data_abertura = e.target.value;
      atualizarMin();

      if (e.target.value < hojeISO() && e.target.value !== vagaEdicao?.data_abertura) {
        mostrarMensagem("A abertura deve ser a partir de hoje.");
      } else if (estado.basicos.data_encerramento <= e.target.value) {
        mostrarMensagem("O encerramento deve ser posterior à abertura.");
      }

      if (!vagaEdicao) {
        if (estaAgendada(e.target.value) && estado.basicos.status_vaga === "Ativa") {
          estado.basicos.status_vaga = "Agendada";
          cStatusVaga.campo.value = "Agendada";
        } else if (!estaAgendada(e.target.value) && estado.basicos.status_vaga === "Agendada") {
          estado.basicos.status_vaga = "Ativa";
          cStatusVaga.campo.value = "Ativa";
        }
      }

      atualizarPreview();
    });

    cDataEncerramento.campo.addEventListener("change", (e) => {
      estado.basicos.data_encerramento = e.target.value;
      if (e.target.value <= estado.basicos.data_abertura) {
        mostrarMensagem("O encerramento deve ser posterior à abertura.");
      }
    });

    cDescricao.campo.addEventListener("input", (e) => {
      estado.basicos.descricao = e.target.value;
      atualizarPreview();
    });

    grid.append(
      cTitulo.grupo,
      grupoEmpresa,
      cArea.grupo,
      cContrato.grupo,
      cModalidade.grupo,
      cLocal.grupo,
      cQtdVagas.grupo,
      cRemuneracao.grupo,
      cCargaHoraria.grupo,
      cStatusVaga.grupo,
      cDataAbertura.grupo,
      cDataEncerramento.grupo
    );

    div.appendChild(grid);
    div.appendChild(cDescricao.grupo);
    return div;
  }

  function renderPassoDois() {
    const div = document.createElement("div");
    div.className = "passo-container";
    div.innerHTML = `
      <h2 class="passo-titulo">Requisitos e competências</h2>
      <p class="passo-subtitulo">Defina as responsabilidades, requisitos obrigatórios e diferenciais.</p>
    `;

    const cResponsabilidades = criarCampo({
      rotulo: "Principais responsabilidades (uma por linha)",
      nome: "responsabilidades",
      tipo: "textarea",
      obrigatorio: true,
      valor: estado.requisitos.responsabilidades.join("\n"),
      placeholder: "Ex: Analisar e tratar dados de diferentes fontes\nCriar dashboards no Power BI"
    });

    const cObrigatorios = criarCampo({
      rotulo: "Requisitos obrigatórios (uma por linha)",
      nome: "obrigatorios",
      tipo: "textarea",
      obrigatorio: true,
      valor: estado.requisitos.obrigatorios.join("\n"),
      placeholder: "Ex: Domínio de SQL e Excel"
    });

    const cDiferenciais = criarCampo({
      rotulo: "Diferenciais (uma por linha)",
      nome: "diferenciais",
      tipo: "textarea",
      obrigatorio: false,
      valor: estado.requisitos.diferenciais.join("\n"),
      placeholder: "Ex: Experiência com Python"
    });

    cResponsabilidades.campo.addEventListener("input", (e) => {
      estado.requisitos.responsabilidades = extrairLinhas(e.target.value);
      atualizarPreview();
    });

    cObrigatorios.campo.addEventListener("input", (e) => {
      estado.requisitos.obrigatorios = extrairLinhas(e.target.value);
      atualizarPreview();
    });

    cDiferenciais.campo.addEventListener("input", (e) => {
      estado.requisitos.diferenciais = extrairLinhas(e.target.value);
      atualizarPreview();
    });

    div.append(cResponsabilidades.grupo, cObrigatorios.grupo, cDiferenciais.grupo);
    return div;
  }

  function renderPassoTres() {
    const div = document.createElement("div");
    div.className = "passo-container";
    div.innerHTML = `
      <h2 class="passo-titulo">Processo seletivo</h2>
      <p class="passo-subtitulo">Defina as etapas que os candidatos deverão seguir nesta vaga. Você pode adicionar novas etapas.</p>
    `;

    const listaEtapas = document.createElement("ul");
    listaEtapas.className = "lista-etapas-processo";

    const caixaAdicionar = document.createElement("div");
    caixaAdicionar.className = "adicionar-etapa-box";

    const campoNovaEtapa = criarCampo({
      rotulo: "Nova etapa",
      nome: "novaEtapa",
      tipo: "text",
      obrigatorio: false,
      valor: "",
      placeholder: "Ex: Entrevista com o gestor"
    });

    const botaoAdicionar = document.createElement("button");
    botaoAdicionar.type = "button";
    botaoAdicionar.className = "botao-adicionar-etapa";
    botaoAdicionar.textContent = "+ Adicionar etapa";

    function criarBlocoPerguntasEtapa(etapa) {
      if (!Array.isArray(etapa.perguntas)) {
        etapa.perguntas = [];
      }

      const wrapper = document.createElement("div");
      wrapper.className = "secao-perguntas-teste";

      const cabecalho = document.createElement("div");
      cabecalho.className = "cabecalho-perguntas-teste";
      cabecalho.innerHTML = `
        <div>
          <h4 class="titulo-perguntas-teste">Perguntas do teste</h4>
          <p class="subtitulo-perguntas-teste">Escolha se cada pergunta será obrigatória ou optativa.</p>
        </div>
      `;

      const btnAddPergunta = document.createElement("button");
      btnAddPergunta.type = "button";
      btnAddPergunta.className = "btn-add-pergunta";
      btnAddPergunta.textContent = "+ Adicionar pergunta";
      btnAddPergunta.addEventListener("click", () => {
        etapa.perguntas.push({
          id: Date.now() + Math.random(),
          enunciado: "",
          tipo: "dissertativa",
          obrigatoria: true,
          alternativas: ["", ""]
        });
        renderListaEtapas();
        atualizarPreview();
      });

      cabecalho.appendChild(btnAddPergunta);
      wrapper.appendChild(cabecalho);

      const listaPerguntas = document.createElement("div");
      listaPerguntas.className = "lista-perguntas-teste";

      if (etapa.perguntas.length === 0) {
        const vazio = document.createElement("div");
        vazio.className = "estado-vazio-perguntas";
        vazio.textContent = "Nenhuma pergunta adicionada nesta etapa.";
        listaPerguntas.appendChild(vazio);
      } else {
        etapa.perguntas.forEach((pergunta, pIdx) => {
          const card = document.createElement("div");
          card.className = "card-pergunta";

          const topo = document.createElement("div");
          topo.className = "card-pergunta-topo";

          const tituloPergunta = document.createElement("span");
          tituloPergunta.className = "numero-pergunta";
          tituloPergunta.textContent = `Pergunta ${pIdx + 1}`;

          const controles = document.createElement("div");
          controles.className = "controles-pergunta-topo";

          const labelObrigatoria = document.createElement("label");
          labelObrigatoria.className = "toggle-obrigatoria";

          const checkObrigatoria = document.createElement("input");
          checkObrigatoria.type = "checkbox";
          checkObrigatoria.className = "check-obrigatoria";
          checkObrigatoria.checked = Boolean(pergunta.obrigatoria);

          const badge = document.createElement("span");
          badge.className = `badge-obrigatoriedade ${pergunta.obrigatoria ? "obrigatoria" : "optativa"}`;
          badge.textContent = pergunta.obrigatoria ? "Obrigatória" : "Optativa";

          checkObrigatoria.addEventListener("change", (e) => {
            pergunta.obrigatoria = e.target.checked;
            badge.className = `badge-obrigatoriedade ${pergunta.obrigatoria ? "obrigatoria" : "optativa"}`;
            badge.textContent = pergunta.obrigatoria ? "Obrigatória" : "Optativa";
            atualizarPreview();
          });

          labelObrigatoria.append(checkObrigatoria, badge);

          const btnRemoverPergunta = document.createElement("button");
          btnRemoverPergunta.type = "button";
          btnRemoverPergunta.className = "btn-remover-pergunta";
          btnRemoverPergunta.textContent = "Remover";
          btnRemoverPergunta.addEventListener("click", () => {
            etapa.perguntas.splice(pIdx, 1);
            renderListaEtapas();
            atualizarPreview();
          });

          controles.append(labelObrigatoria, btnRemoverPergunta);
          topo.append(tituloPergunta, controles);
          configurarOrdem(card, topo, etapa.perguntas, pIdx, etapa);

          const grupoEnunciado = document.createElement("div");
          grupoEnunciado.className = "grupo-campo";

          const rotuloEnunciado = document.createElement("label");
          rotuloEnunciado.className = "campo-rotulo";
          rotuloEnunciado.textContent = "Enunciado da pergunta";

          const textareaEnunciado = document.createElement("textarea");
          textareaEnunciado.placeholder = "Digite a pergunta do teste...";
          textareaEnunciado.value = pergunta.enunciado || "";
          textareaEnunciado.addEventListener("input", (e) => {
            pergunta.enunciado = e.target.value;
            atualizarPreview();
          });

          grupoEnunciado.append(rotuloEnunciado, textareaEnunciado);

          const grupoTipo = document.createElement("div");
          grupoTipo.className = "grupo-campo";

          const rotuloTipo = document.createElement("label");
          rotuloTipo.className = "campo-rotulo";
          rotuloTipo.textContent = "Tipo de resposta";

          const selectTipo = document.createElement("select");
          selectTipo.innerHTML = `
            <option value="dissertativa" ${pergunta.tipo === "dissertativa" ? "selected" : ""}>Dissertativa</option>
            <option value="objetiva" ${pergunta.tipo === "objetiva" ? "selected" : ""}>Objetiva (múltipla escolha)</option>
          `;
          selectTipo.addEventListener("change", (e) => {
            pergunta.tipo = e.target.value;
            if (pergunta.tipo === "objetiva" && (!Array.isArray(pergunta.alternativas) || pergunta.alternativas.length < 2)) {
              pergunta.alternativas = ["", ""];
            }
            renderListaEtapas();
          });

          grupoTipo.append(rotuloTipo, selectTipo);
          card.append(topo, grupoEnunciado, grupoTipo);

          if (pergunta.tipo === "objetiva") {
            const blocoAlternativas = document.createElement("div");
            blocoAlternativas.className = "bloco-alternativas";

            const rotuloAlt = document.createElement("label");
            rotuloAlt.className = "campo-rotulo";
            rotuloAlt.textContent = "Alternativas";
            blocoAlternativas.appendChild(rotuloAlt);

            const listaAlt = document.createElement("div");
            listaAlt.className = "lista-alternativas";

            pergunta.alternativas.forEach((alt, aIdx) => {
              const linhaAlt = document.createElement("div");
              linhaAlt.className = "linha-alternativa";

              const inputAlt = document.createElement("input");
              inputAlt.type = "text";
              inputAlt.placeholder = `Alternativa ${aIdx + 1}`;
              inputAlt.value = alt;
              inputAlt.addEventListener("input", (e) => {
                pergunta.alternativas[aIdx] = e.target.value;
              });

              linhaAlt.appendChild(inputAlt);

              if (pergunta.alternativas.length > 2) {
                const btnRemoverAlt = document.createElement("button");
                btnRemoverAlt.type = "button";
                btnRemoverAlt.className = "btn-remover-alt";
                btnRemoverAlt.textContent = "✕";
                btnRemoverAlt.addEventListener("click", () => {
                  pergunta.alternativas.splice(aIdx, 1);
                  renderListaEtapas();
                });
                linhaAlt.appendChild(btnRemoverAlt);
              }

              listaAlt.appendChild(linhaAlt);
            });

            const btnAddAlt = document.createElement("button");
            btnAddAlt.type = "button";
            btnAddAlt.className = "btn-add-alternativa";
            btnAddAlt.textContent = "+ Adicionar alternativa";
            btnAddAlt.addEventListener("click", () => {
              pergunta.alternativas.push("");
              renderListaEtapas();
            });

            blocoAlternativas.append(listaAlt, btnAddAlt);
            card.appendChild(blocoAlternativas);
          }

          listaPerguntas.appendChild(card);
        });
      }

      wrapper.appendChild(listaPerguntas);
      return wrapper;
    }

    function renderListaEtapas() {
      listaEtapas.innerHTML = "";

      estado.processo.etapas.forEach((etapa, index) => {
        const item = document.createElement("li");
        item.className = "item-etapa-card item-etapa-card-coluna";

        const topoEtapa = document.createElement("div");
        topoEtapa.className = "item-etapa-topo";

        const spanNome = document.createElement("span");
        spanNome.className = "item-etapa-nome";
        spanNome.textContent = `${index + 1}. ${etapa.nome}`;

        const btnRemover = document.createElement("button");
        btnRemover.type = "button";
        btnRemover.className = "botao-remover-etapa";
        btnRemover.textContent = "Remover";
        btnRemover.addEventListener("click", () => {
          estado.processo.etapas.splice(index, 1);
          renderListaEtapas();
          atualizarPreview();
        });

        topoEtapa.append(spanNome, btnRemover);
        configurarOrdem(item, topoEtapa, estado.processo.etapas, index, estado.processo);
        item.appendChild(topoEtapa);

        if (ehEtapaDeTeste(etapa.nome)) {
          item.appendChild(criarBlocoPerguntasEtapa(etapa));
        }

        listaEtapas.appendChild(item);
      });
    }

    function configurarOrdem(item, topo, lista, index, grupo) {
      const mover = (destino) => {
        if (destino < 0 || destino >= lista.length || destino === index) return;
        lista.splice(destino, 0, lista.splice(index, 1)[0]);
        renderListaEtapas();
        atualizarPreview();
      };

      const controlesOrdem = document.createElement("div");
      controlesOrdem.className = "ct-ordem-controles";

      const handle = document.createElement("button");
      handle.type = "button";
      handle.textContent = "⠿";
      handle.title = "Arrastar para reordenar";
      handle.draggable = true;
      handle.className = "ct-drag";
      handle.addEventListener("dragstart", (e) => {
        e.stopPropagation();
        grupoDrag = grupo;
        indiceDrag = index;
        e.dataTransfer.setData("text/plain", String(index));
      });

      item.addEventListener("dragover", (e) => {
        if (grupoDrag === grupo) {
          e.preventDefault();
          e.stopPropagation();
        }
      });

      item.addEventListener("drop", (e) => {
        if (grupoDrag === grupo) {
          e.preventDefault();
          e.stopPropagation();
          if (indiceDrag !== index) {
            lista.splice(index, 0, lista.splice(indiceDrag, 1)[0]);
            renderListaEtapas();
            atualizarPreview();
          }
          grupoDrag = null;
        }
      });

      controlesOrdem.appendChild(handle);

      for (const [label, delta] of [["↑", -1], ["↓", 1]]) {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = label;
        b.className = "ct-drag";
        b.title = delta < 0 ? "Mover para cima" : "Mover para baixo";
        b.disabled = index + delta < 0 || index + delta >= lista.length;
        b.onclick = () => mover(index + delta);
        controlesOrdem.appendChild(b);
      }

      topo.prepend(controlesOrdem);
    }

    let grupoDrag = null;
    let indiceDrag = -1;

    function adicionarEtapa() {
      const nomeLimpo = campoNovaEtapa.campo.value.trim();
      if (!nomeLimpo) return;

      estado.processo.etapas.push({ nome: nomeLimpo, perguntas: [] });
      campoNovaEtapa.campo.value = "";
      campoNovaEtapa.campo.focus();
      renderListaEtapas();
      atualizarPreview();
    }

    botaoAdicionar.addEventListener("click", adicionarEtapa);
    campoNovaEtapa.campo.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        adicionarEtapa();
      }
    });

    renderListaEtapas();
    caixaAdicionar.append(campoNovaEtapa.grupo, botaoAdicionar);
    div.append(listaEtapas, caixaAdicionar);
    return div;
  }

  function renderPassoQuatro() {
    const div = document.createElement("div");
    div.className = "passo-container";

    const obrigatoriosHtml = estado.requisitos.obrigatorios.length > 0
      ? `<ul class="revisao-lista">${estado.requisitos.obrigatorios.map(r => `<li>${escaparHtml(r)}</li>`).join("")}</ul>`
      : `<p class="revisao-vazio">Nenhum requisito obrigatório informado.</p>`;

    const diferenciaisHtml = estado.requisitos.diferenciais.length > 0
      ? `<ul class="revisao-lista">${estado.requisitos.diferenciais.map(d => `<li>${escaparHtml(d)}</li>`).join("")}</ul>`
      : `<p class="revisao-vazio">Nenhum diferencial informado.</p>`;

    const responsabilidadesHtml = estado.requisitos.responsabilidades.length > 0
      ? `<ul class="revisao-lista">${estado.requisitos.responsabilidades.map(r => `<li>${escaparHtml(r)}</li>`).join("")}</ul>`
      : `<p class="revisao-vazio">Nenhuma responsabilidade informada.</p>`;

    const etapasHtml = estado.processo.etapas.length > 0
      ? `<ol class="revisao-lista-numerada">${estado.processo.etapas.map(e => {
          const perguntas = Array.isArray(e.perguntas) ? e.perguntas : [];
          if (!ehEtapaDeTeste(e.nome) || perguntas.length === 0) {
            return `<li>${escaparHtml(e.nome)}</li>`;
          }
          const listaP = perguntas
            .map((p, idx) => `<li>${escaparHtml(p.enunciado.trim() || `Pergunta ${idx + 1}`)} — <strong>${p.obrigatoria ? "Obrigatória" : "Optativa"}</strong></li>`)
            .join("");
          return `<li>${escaparHtml(e.nome)}<ul>${listaP}</ul></li>`;
        }).join("")}</ol>`
      : `<p class="revisao-vazio">Nenhuma etapa configurada.</p>`;

    const statusRevisao = obterStatusEfetivo();
    const avisoAgendamentoRevisao = estaAgendada(estado.basicos.data_abertura)
      ? `<div style="margin-top:0.75rem;padding:0.75rem 0.9rem;border-radius:8px;background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;font-size:0.9rem;">
           Esta vaga será salva como <strong>${escaparHtml(statusRevisao)}</strong> e ficará visível para os candidatos a partir de <strong>${escaparHtml(formatarDataBR(estado.basicos.data_abertura))}</strong>.
         </div>`
      : "";

    div.innerHTML = `
      <h2 class="passo-titulo">Revisão e publicação</h2>
      <p class="passo-subtitulo">Confira como ficou a vaga antes de publicar.</p>

      <div class="revisao-bloco">
        <div class="revisao-bloco-cabecalho">
          <h3 class="revisao-bloco-titulo">Informações básicas</h3>
          <button type="button" class="botao-link-editar" data-ir-passo="1">Editar</button>
        </div>
        <div class="revisao-grade-dados">
          <div class="revisao-dado">
            <span class="revisao-rotulo">Título da vaga</span>
            <strong class="revisao-valor">${escaparHtml(estado.basicos.titulo || "—")}</strong>
          </div>
          <div class="revisao-dado">
            <span class="revisao-rotulo">Empresa / Unidade</span>
            <strong class="revisao-valor">${escaparHtml(estado.basicos.empresa || "—")}</strong>
          </div>
          <div class="revisao-dado">
            <span class="revisao-rotulo">Área</span>
            <strong class="revisao-valor">${escaparHtml(estado.basicos.area || "—")}</strong>
          </div>
          <div class="revisao-dado">
            <span class="revisao-rotulo">Tipo de contrato</span>
            <strong class="revisao-valor">${escaparHtml(estado.basicos.contratacao || "—")}</strong>
          </div>
          <div class="revisao-dado">
            <span class="revisao-rotulo">Modalidade</span>
            <strong class="revisao-valor">${escaparHtml(estado.basicos.modalidade || "—")}</strong>
          </div>
          <div class="revisao-dado">
            <span class="revisao-rotulo">Localização</span>
            <strong class="revisao-valor">${escaparHtml(estado.basicos.local || "—")}</strong>
          </div>
          <div class="revisao-dado">
            <span class="revisao-rotulo">Quantidade de vagas</span>
            <strong class="revisao-valor">${escaparHtml(estado.basicos.quantidade_vagas || "1")}</strong>
          </div>
          <div class="revisao-dado">
            <span class="revisao-rotulo">Remuneração</span>
            <strong class="revisao-valor">${escaparHtml(estado.basicos.remuneracao || "0.00")}</strong>
          </div>
          <div class="revisao-dado">
            <span class="revisao-rotulo">Status</span>
            <strong class="revisao-valor">${escaparHtml(statusRevisao)}</strong>
          </div>
          <div class="revisao-dado">
            <span class="revisao-rotulo">Abertura / Encerramento</span>
            <strong class="revisao-valor">${escaparHtml(formatarDataBR(estado.basicos.data_abertura))} a ${escaparHtml(formatarDataBR(estado.basicos.data_encerramento))}</strong>
          </div>
        </div>
        ${avisoAgendamentoRevisao}
      </div>

      <div class="revisao-bloco">
        <div class="revisao-bloco-cabecalho">
          <h3 class="revisao-bloco-titulo">Descrição da vaga</h3>
          <button type="button" class="botao-link-editar" data-ir-passo="1">Editar</button>
        </div>
        <p class="revisao-descricao-texto">${escaparHtml(estado.basicos.descricao || "Sem descrição informada.")}</p>
      </div>

      <div class="revisao-bloco">
        <div class="revisao-bloco-cabecalho">
          <h3 class="revisao-bloco-titulo">Requisitos e responsabilidades</h3>
          <button type="button" class="botao-link-editar" data-ir-passo="2">Editar</button>
        </div>
        <div class="revisao-subsecao">
          <span class="revisao-rotulo">Principais responsabilidades</span>
          ${responsabilidadesHtml}
        </div>
        <div class="revisao-colunas-requisitos">
          <div class="revisao-coluna-card">
            <span class="revisao-rotulo">Requisitos obrigatórios</span>
            ${obrigatoriosHtml}
          </div>
          <div class="revisao-coluna-card">
            <span class="revisao-rotulo">Diferenciais</span>
            ${diferenciaisHtml}
          </div>
        </div>
      </div>

      <div class="revisao-bloco">
        <div class="revisao-bloco-cabecalho">
          <h3 class="revisao-bloco-titulo">Processo seletivo</h3>
          <button type="button" class="botao-link-editar" data-ir-passo="3">Editar</button>
        </div>
        ${etapasHtml}
      </div>
    `;

    div.querySelectorAll("[data-ir-passo]").forEach((btn) => {
      btn.addEventListener("click", () => {
        etapaAtual = Number(btn.getAttribute("data-ir-passo"));
        renderizarEtapa();
      });
    });

    return div;
  }

  async function publicarVagaNoBackend() {
    limparFeedback();
    if (
      (estado.basicos.data_abertura < hojeISO() && estado.basicos.data_abertura !== vagaEdicao?.data_abertura) ||
      estado.basicos.data_encerramento <= estado.basicos.data_abertura
    ) {
      mostrarMensagem("Informe abertura a partir de hoje e encerramento posterior à abertura.");
      return false;
    }

    const token = obterTokenSessao();
    if (!token) {
      mostrarFeedback("erro", "Sessão expirada. Faça login como recrutador novamente.");
      return false;
    }

    const vagaAgendada = estaAgendada(estado.basicos.data_abertura);
    const statusFinal = obterStatusEfetivo();

    const textoRequisitos = estado.requisitos.obrigatorios.join("\n");
    const payload = {
      id_unidade: estado.basicos.id_unidade ? Number(estado.basicos.id_unidade) : null,
      titulo_vaga: estado.basicos.titulo.trim(),
      descricao: estado.basicos.descricao.trim(),
      tipo_contrato: estado.basicos.contratacao || "CLT",
      modalidade: estado.basicos.modalidade || "Presencial",
      carga_horaria: estado.basicos.carga_horaria ? Number(estado.basicos.carga_horaria) : null,
      responsabilidades: estado.requisitos.responsabilidades.join("\n"),
      requisito: textoRequisitos || "Conforme perfil da vaga.",
      diferenciais: estado.requisitos.diferenciais.join("\n"),
      data_abertura: estado.basicos.data_abertura,
      data_encerramento: estado.basicos.data_encerramento,
      quantidade_vagas: Number(estado.basicos.quantidade_vagas || 1),
      remuneracao: Number(estado.basicos.remuneracao || 0),
      status_vaga: statusFinal,
      area: estado.basicos.area.trim(),
      localizacao: estado.basicos.local.trim(),
      requisitos: estado.requisitos,
      etapas: estado.processo.etapas
    };

    if (vagaEdicao) {
      const normalizar = lista => lista.map(e => ({
        nome: e.nome || e.nome_etapa,
        perguntas: (e.perguntas || []).map(p => ({
          enunciado: p.enunciado,
          tipo: p.tipo,
          obrigatoria: Boolean(p.obrigatoria),
          alternativas: (p.alternativas || []).filter(Boolean)
        }))
      }));
      const anteriores = (vagaEdicao.etapa_processo || []).sort((a, b) => a.ordem_etapa - b.ordem_etapa);
      if (JSON.stringify(normalizar(anteriores)) === JSON.stringify(normalizar(payload.etapas))) {
        delete payload.etapas;
      }
    }

    avancar.disabled = true;
    avancar.textContent = "Publicando...";

    try {
      const resposta = await fetch(vagaEdicao ? `/api/vagas/${vagaEdicao.id_vaga}` : "/api/vagas", {
        method: vagaEdicao ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const textoResposta = await resposta.text();
      let resultado = {};
      try {
        resultado = textoResposta ? JSON.parse(textoResposta) : {};
      } catch {
        resultado = { erro: `Resposta inesperada do servidor (HTTP ${resposta.status}).` };
      }

      if (!resposta.ok) {
        throw new Error(resultado.erro || resultado.mensagem || "Não foi possível publicar a vaga.");
      }

      vagasRecrutadorEstado.unshift({
        id: resultado?.id_vaga || Date.now(),
        titulo: resultado?.titulo_vaga || payload.titulo_vaga,
        empresa: estado.basicos.empresa.trim() || "Empresa",
        recrutador: recrutadorLogado,
        area: estado.basicos.area.trim() || "—",
        contrato: resultado?.tipo_contrato || payload.tipo_contrato,
        modalidade: resultado?.modalidade || payload.modalidade,
        localizacao: estado.basicos.local.trim() || "—",
        status: resultado?.status_vaga || statusFinal,
        descricao: resultado?.descricao || payload.descricao,
        responsabilidades: estado.requisitos.responsabilidades.length
          ? [...estado.requisitos.responsabilidades]
          : ["Nenhuma responsabilidade informada."],
        requisitosObrigatorios: estado.requisitos.obrigatorios.length
          ? [...estado.requisitos.obrigatorios]
          : ["Nenhum requisito obrigatório informado."],
        diferenciais: estado.requisitos.diferenciais.length
          ? [...estado.requisitos.diferenciais]
          : ["Nenhum diferencial informado."],
        etapas: estado.processo.etapas.map(e => ({
          nome: e.nome,
          perguntas: Array.isArray(e.perguntas) ? [...e.perguntas] : []
        }))
      });

      const msgSucesso = resultado.mensagem || (
        vagaEdicao
          ? "Vaga atualizada com sucesso!"
          : vagaAgendada
            ? `Vaga agendada com sucesso! Ela aparecerá para os candidatos em ${formatarDataBR(estado.basicos.data_abertura)}.`
            : "Vaga cadastrada com sucesso!"
      );

      mostrarConfirmacaoPosPublicacao(msgSucesso);
      return true;
    } catch (err) {
      mostrarFeedback("erro", err.message || "Erro ao publicar vaga.");
      return false;
    } finally {
      avancar.disabled = false;
      avancar.textContent = etapaAtual === 4 ? "Publicar vaga" : "Próximo";
    }
  }

  function renderizarEtapa() {
    stepperArea.replaceChildren(criarStepper({
      etapas: PASSOS,
      etapaAtual,
      onChange: (id) => {
        etapaAtual = id;
        renderizarEtapa();
      }
    }));

    corpoFormulario.innerHTML = "";
    if (etapaAtual === 1) corpoFormulario.appendChild(renderPassoUm());
    if (etapaAtual === 2) corpoFormulario.appendChild(renderPassoDois());
    if (etapaAtual === 3) corpoFormulario.appendChild(renderPassoTres());
    if (etapaAtual === 4) corpoFormulario.appendChild(renderPassoQuatro());

    anterior.textContent = etapaAtual === 1 ? "Cancelar" : "Voltar";
    avancar.textContent = etapaAtual === 4 ? "Publicar vaga" : "Próximo";
    atualizarPreview();
  }

  anterior.addEventListener("click", (e) => {
    e.preventDefault();
    if (etapaAtual > 1) {
      etapaAtual--;
      renderizarEtapa();
    } else {
      window.location.hash = "#minhas-vagas";
    }
  });

  avancar.addEventListener("click", async (e) => {
    e.preventDefault();
    if (etapaAtual < 4) {
      etapaAtual++;
      renderizarEtapa();
    } else {
      await publicarVagaNoBackend();
    }
  });

  renderizarEtapa();
  carregarUnidadesDaEmpresa();
  return containerPagina;
}