import { mostrarMensagem, confirmarAcao } from '../utils/modais.js';
import { api } from "../utils/api.js";
import { criarSidebar } from "../components/sidebar.js";
import { criarTabela } from "../components/table.js";

const ID_ESTILO_MINHAS_VAGAS = "ct-estilo-minhas-vagas-recrutador-v9";

function aplicarEstiloMinhasVagas() {
  let style = document.getElementById(ID_ESTILO_MINHAS_VAGAS);
  if (!style) {
    style = document.createElement("style");
    style.id = ID_ESTILO_MINHAS_VAGAS;
    document.head.appendChild(style);
  }

  style.textContent = `
    .pagina-layout-dashboard .conteudo-principal.mvr-pagina {
      position: relative;
      flex: 1;
      min-width: 0;
      padding: 32px 40px;
      background: #f8fafc;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #1e293b;
    }

    .mvr-pagina .mvr-container {
      position: relative;
      width: 100%;
      max-width: none;
    }

    .mvr-pagina .cabecalho-secao-acao {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      width: 100%;
      padding-right: 160px;
      margin-bottom: 20px;
    }

    .mvr-pagina .titulo-pagina {
      margin: 0;
      font-size: 28px;
      line-height: 1.2;
      font-weight: 700;
      color: #0f172a;
      letter-spacing: -0.02em;
    }

    .mvr-pagina .subtitulo-pagina {
      margin: 6px 0 0;
      font-size: 14px;
      color: #64748b;
    }

    .mvr-pagina .mvr-btn-criar {
      position: absolute !important;
      top: 32px !important;
      right: 40px !important;
      left: auto !important;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 38px;
      padding: 0 16px;
      margin: 0 !important;
      flex-shrink: 0;
      border: 1px solid #1d4ed8;
      border-radius: 8px;
      background: #1d4ed8;
      color: #ffffff;
      font-size: 13.5px;
      font-weight: 600;
      white-space: nowrap;
      cursor: pointer;
      z-index: 5;
      transition: background-color 0.15s ease;
    }

    .mvr-pagina .mvr-btn-criar:hover {
      background: #1e40af;
    }

    .mvr-pagina .bt-barra-filtros-inline {
      display: grid;
      grid-template-columns: minmax(220px, 1.7fr) repeat(3, minmax(135px, 1fr)) auto;
      gap: 10px;
      align-items: center;
      padding: 14px 16px;
      margin-bottom: 18px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
    }

    .mvr-pagina .bt-campo-busca-wrap {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
      height: 38px;
      padding: 0 12px;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }

    .mvr-pagina .bt-campo-busca-wrap:focus-within {
      border-color: #94a3b8;
      box-shadow: 0 0 0 3px rgba(148, 163, 184, 0.16);
    }

    .mvr-pagina .bt-select-inline:focus {
      border-color: #1d4ed8;
      outline: none;
      box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.12);
    }

    .mvr-pagina .bt-campo-busca-wrap .bt-icone-lupa {
      position: static !important;
      flex: 0 0 16px !important;
      width: 16px !important;
      height: 16px !important;
      min-width: 16px !important;
      margin-right: 2px !important;
      color: #64748b;
      pointer-events: none;
    }

    .mvr-pagina .bt-campo-busca-wrap .bt-input-busca-inline,
    .mvr-pagina .bt-campo-busca-wrap .bt-input-busca-inline:focus,
    .mvr-pagina .bt-campo-busca-wrap .bt-input-busca-inline:active,
    .mvr-pagina .bt-campo-busca-wrap .bt-input-busca-inline:autofill,
    .mvr-pagina .bt-campo-busca-wrap .bt-input-busca-inline:-webkit-autofill {
      position: static !important;
      flex: 1 1 auto !important;
      width: auto !important;
      min-width: 0 !important;
      height: 100%;
      padding: 0 0 0 2px !important;
      margin: 0 !important;
      border: none !important;
      border-radius: 0 !important;
      outline: none !important;
      background: transparent !important;
      background-color: transparent !important;
      box-shadow: none !important;
      -webkit-box-shadow: 0 0 0 1000px #ffffff inset !important;
      -webkit-text-fill-color: #0f172a !important;
      font-size: 13.5px;
      line-height: 1.3;
      color: #0f172a;
      appearance: none;
      -webkit-appearance: none;
    }

    .mvr-pagina .bt-campo-busca-wrap .bt-input-busca-inline::placeholder {
      color: #94a3b8 !important;
      -webkit-text-fill-color: #94a3b8 !important;
      opacity: 1;
    }

    .mvr-pagina .bt-select-inline {
      min-width: 0;
      height: 38px;
      padding: 0 28px 0 12px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      background-color: #ffffff;
      color: #0f172a;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      appearance: none;
      -webkit-appearance: none;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%23475569' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
      background-repeat: no-repeat;
      background-position: right 10px center;
    }

    .mvr-pagina .bt-btn-limpar-inline {
      height: 38px;
      padding: 0 14px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      background: #f8fafc;
      color: #334155;
      font-size: 13px;
      font-weight: 600;
      white-space: nowrap;
      cursor: pointer;
    }

    .mvr-pagina .bt-btn-limpar-inline:hover {
      background: #f1f5f9;
      color: #0f172a;
    }

    .mvr-pagina .bt-layout-split {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 20px;
      align-items: start;
    }

    .mvr-pagina .bt-layout-split.bt-painel-aberto {
      grid-template-columns: minmax(0, 1.55fr) minmax(320px, 385px);
    }

    .mvr-pagina .bt-coluna-tabela {
      min-width: 0;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      box-shadow: 0 8px 24px rgba(15, 23, 42, 0.05);
      overflow: hidden;
    }

    .mvr-pagina .bt-coluna-tabela .tabela-container,
    .mvr-pagina .bt-coluna-tabela .tabela-wrapper {
      width: 100%;
      overflow-x: auto;
      border: none !important;
      border-radius: 0 !important;
      box-shadow: none !important;
      margin: 0 !important;
    }

    .mvr-pagina .bt-coluna-tabela table {
      width: 100%;
      table-layout: fixed;
      border-collapse: collapse;
      font-size: 13px;
    }

    .mvr-pagina .bt-coluna-tabela thead th {
      padding: 12px 12px;
      text-align: left;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #64748b;
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .mvr-pagina .bt-coluna-tabela tbody td {
      padding: 13px 12px;
      border-bottom: 1px solid #f1f5f9;
      vertical-align: middle;
      color: #334155;
      overflow: hidden;
    }

    .mvr-pagina .bt-coluna-tabela tbody tr:hover {
      background: #f8fafc;
    }

    .mvr-pagina .bt-coluna-tabela tbody tr.bt-linha-ativa {
      background: #eff6ff;
    }

    .mvr-pagina .bt-celula-candidato {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }

    .mvr-pagina .bt-celula-candidato > div {
      min-width: 0;
      flex: 1;
    }

    .mvr-pagina .bt-avatar-tabela {
      flex: 0 0 34px;
      width: 34px;
      height: 34px;
      border-radius: 999px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      color: #1d4ed8;
      font-size: 12px;
      font-weight: 700;
    }

    .mvr-pagina .bt-tabela-nome,
    .mvr-pagina .bt-tabela-principal {
      display: block;
      font-size: 13px;
      font-weight: 600;
      color: #0f172a;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .mvr-pagina .bt-tabela-sub {
      display: block;
      font-size: 11.5px;
      color: #64748b;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .mvr-pagina .bt-badge-disponivel {
      display: inline-flex;
      align-items: center;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 700;
      white-space: nowrap;
      background: #f0fdf4;
      color: #166534;
      border: 1px solid #bbf7d0;
    }

    .mvr-pagina .bt-badge-disponivel.pausada {
      background: #fffbeb;
      color: #92400e;
      border-color: #fde68a;
    }

    .mvr-pagina .bt-badge-disponivel.agendada {
      background: #eff6ff;
      color: #1d4ed8;
      border-color: #bfdbfe;
    }

    .mvr-pagina .bt-badge-disponivel.encerrada {
      background: #f1f5f9;
      color: #475569;
      border-color: #cbd5e1;
    }

    .mvr-pagina .mvr-barra-paginacao {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      padding: 12px 16px;
      background: #f8fafc;
      border-top: 1px solid #e2e8f0;
      font-size: 12.5px;
      color: #64748b;
    }

    .mvr-pagina .bt-paginacao {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .mvr-pagina .bt-select-por-pagina {
      height: 32px;
      padding: 0 8px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      background: #ffffff;
      color: #0f172a;
      font-size: 12.5px;
    }

    .mvr-pagina .bt-btn-pag {
      min-width: 30px;
      height: 30px;
      padding: 0 8px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      background: #ffffff;
      color: #334155;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
    }

    .mvr-pagina .bt-btn-pag.ativa {
      background: #1d4ed8;
      border-color: #1d4ed8;
      color: #ffffff;
    }

    .mvr-pagina .bt-btn-pag:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    .mvr-pagina .bt-painel-detalhe {
      position: sticky;
      top: 24px;
      min-width: 0;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      box-shadow: 0 8px 24px rgba(15, 23, 42, 0.05);
      overflow: hidden;
    }

    .mvr-pagina .mvr-acoes-painel {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      padding: 12px 18px;
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
    }

    .mvr-pagina .mvr-btn-acao {
      height: 34px;
      padding: 0 12px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      background: #ffffff;
      color: #0f172a;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      transition: background-color 0.15s ease, border-color 0.15s ease;
    }

    .mvr-pagina .mvr-btn-acao:hover {
      background: #f1f5f9;
    }

    .mvr-pagina .mvr-btn-acao--primario {
      background: #1d4ed8;
      border-color: #1d4ed8;
      color: #ffffff;
    }

    .mvr-pagina .mvr-btn-acao--primario:hover {
      background: #1e40af;
    }

    .mvr-pagina .mvr-btn-acao--perigo {
      background: #fff5f5;
      border-color: #fecaca;
      color: #b91c1c;
    }

    .mvr-pagina .mvr-btn-acao--perigo:hover {
      background: #fee2e2;
    }

    .mvr-pagina .bt-figma-topo {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 16px 18px;
      border-bottom: 1px solid #e2e8f0;
    }

    .mvr-pagina .bt-figma-nome {
      margin: 0;
      font-size: 16px;
      font-weight: 700;
      color: #0f172a;
    }

    .mvr-pagina .bt-figma-cargo-topo {
      margin: 2px 0 0;
      font-size: 12.5px;
      color: #64748b;
    }

    .mvr-pagina .bt-btn-fechar-painel {
      width: 32px;
      height: 32px;
      border: 1px solid transparent;
      border-radius: 8px;
      background: transparent;
      color: #64748b;
      font-size: 16px;
      cursor: pointer;
    }

    .mvr-pagina .bt-btn-fechar-painel:hover {
      background: #f1f5f9;
      color: #0f172a;
    }

    .mvr-pagina .bt-figma-chips-linha {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      padding: 12px 18px;
      border-bottom: 1px solid #f1f5f9;
    }

    .mvr-pagina .bt-figma-chip {
      padding: 4px 10px;
      border-radius: 999px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      color: #334155;
      font-size: 12px;
      font-weight: 500;
    }

    .mvr-pagina .bt-figma-corpo {
      padding: 16px 18px;
    }

    .mvr-pagina .bt-figma-bloco h4 {
      margin: 0 0 6px;
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #64748b;
    }

    .mvr-pagina .bt-figma-texto {
      margin: 0;
      font-size: 13.5px;
      line-height: 1.55;
      color: #334155;
    }

    .mvr-pagina .bt-figma-divisor {
      border: none;
      border-top: 1px solid #f1f5f9;
      margin: 14px 0;
    }

    .mvr-pagina .bt-figma-formacao-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
    }

    .mvr-pagina .bt-figma-box-formacao {
      padding: 10px;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      background: #f8fafc;
    }

    .mvr-pagina .bt-figma-box-label {
      display: block;
      font-size: 10.5px;
      font-weight: 700;
      color: #64748b;
    }

    .mvr-pagina .bt-figma-box-valor {
      display: block;
      margin-top: 2px;
      font-size: 12.5px;
      color: #0f172a;
    }

    @media (max-width: 1200px) {
      .mvr-pagina .bt-layout-split.bt-painel-aberto {
        grid-template-columns: minmax(0, 1fr);
      }

      .mvr-pagina .bt-painel-detalhe {
        position: static;
      }
    }

    @media (max-width: 960px) {
      .pagina-layout-dashboard .conteudo-principal.mvr-pagina {
        padding: 20px 16px 28px;
      }

      .mvr-pagina .cabecalho-secao-acao {
        flex-direction: column;
        align-items: flex-start;
        padding-right: 0;
      }

      .mvr-pagina .mvr-btn-criar {
        position: static !important;
        margin-top: 12px !important;
      }

      .mvr-pagina .bt-barra-filtros-inline {
        grid-template-columns: 1fr;
      }
    }
  `;
}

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

function classeBadgeStatusVaga(status = "") {
  const s = String(status).toLowerCase();
  if (s.includes("paus")) return "bt-badge-disponivel pausada";
  if (s.includes("agend")) return "bt-badge-disponivel agendada";
  if (s.includes("conclu") || s.includes("encerr")) return "bt-badge-disponivel encerrada";
  return "bt-badge-disponivel";
}

export function renderMinhasVagasRecrutador(recrutadorLogado = "Recrutador", perfil = "recrutador") {
  aplicarEstiloMinhasVagas();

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
  conteudoPrincipal.className = "conteudo-principal mvr-pagina";
  containerPagina.appendChild(conteudoPrincipal);

  const containerInterno = document.createElement("div");
  containerInterno.className = "mvr-container";
  conteudoPrincipal.appendChild(containerInterno);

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
      <p class="subtitulo-pagina">Acompanhe todas as vagas cadastradas por você e veja os respectivos detalhes.</p>
    </div>
  `;
  containerInterno.appendChild(cabecalho);

  const btnCriarVaga = document.createElement("button");
  btnCriarVaga.type = "button";
  btnCriarVaga.id = "mvr-btn-criar-vaga";
  btnCriarVaga.className = "mvr-btn-criar";
  btnCriarVaga.textContent = "+ Criar vaga";
  btnCriarVaga.addEventListener("click", () => {
    sessionStorage.removeItem("vagaEdicaoV4");
    window.location.hash = "#criar-vaga";
  });
  conteudoPrincipal.appendChild(btnCriarVaga);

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
        autocomplete="off"
        placeholder="Pesquisar por título, área ou localidade..."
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
  containerInterno.appendChild(barraFiltros);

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
  containerInterno.appendChild(gradePrincipal);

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

    const acoes = document.createElement("div");
    acoes.className = "mvr-acoes-painel";

    const executar = async (metodo, dados) => {
      try {
        await api(`/api/vagas/${vaga.id}`, {
          method: metodo,
          ...(dados ? { body: JSON.stringify(dados) } : {})
        });
        await carregarVagas();
      } catch (erro) {
        mostrarMensagem(erro.message);
      }
    };

    const botao = (texto, acao, variante = "") => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `mvr-btn-acao${variante ? ` ${variante}` : ""}`;
      b.textContent = texto;
      b.onclick = acao;
      acoes.append(b);
    };

    botao(
      "Editar",
      () => {
        sessionStorage.setItem("vagaEdicaoV4", String(vaga.id));
        window.location.hash = "#criar-vaga";
      },
      "mvr-btn-acao--primario"
    );
    botao(vaga.status === "Pausada" ? "Reativar" : "Pausar", () =>
      executar("PUT", { status_vaga: vaga.status === "Pausada" ? "Ativa" : "Pausada" })
    );
    botao("Duplicar", async () => {
      if (await confirmarAcao("Duplicar como rascunho?")) {
        try {
          await api(`/api/vagas/${vaga.id}/duplicar`, { method: "POST" });
          await carregarVagas();
        } catch (erro) {
          mostrarMensagem(erro.message);
        }
      }
    });
    botao("Encerrar", async () => {
      if (await confirmarAcao("Encerrar esta vaga?")) executar("PUT", { status_vaga: "Concluída" });
    });
    botao(
      "Excluir",
      async () => {
        if (await confirmarAcao("Excluir esta vaga? As vagas com candidaturas serão preservadas.")) {
          executar("DELETE");
        }
      },
      "mvr-btn-acao--perigo"
    );

    const topoPainel = painelDetalhe.querySelector(".bt-figma-topo");
    topoPainel?.insertAdjacentElement("afterend", acoes);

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
        const tituloEscapado = escaparHtml(item.titulo);
        const empresaEscapada = escaparHtml(item.empresa || "Nome da empresa");
        info.innerHTML = `
          <strong class="bt-tabela-nome" title="${tituloEscapado}">${tituloEscapado}</strong>
          <span class="bt-tabela-sub" title="${empresaEscapada}">${empresaEscapada}</span>
        `;

        wrap.append(avatar, info);
        return wrap;
      }
    },
    {
      titulo: "Área",
      chave: "area",
      ordenavel: true,
      render: val => {
        const span = document.createElement("span");
        span.className = "bt-tabela-principal";
        span.title = String(val || "—");
        span.textContent = val || "—";
        return span;
      }
    },
    {
      titulo: "Localização",
      chave: "localizacao",
      ordenavel: true,
      render: (_, item) => {
        const info = document.createElement("div");
        const localEscapado = escaparHtml(item.localizacao || "Local");
        const modEscapada = escaparHtml(item.modalidade || "Modalidade");
        info.innerHTML = `
          <span class="bt-tabela-principal" title="${localEscapado}">${localEscapado}</span>
          <span class="bt-tabela-sub" title="${modEscapada}">${modEscapada}</span>
        `;
        return info;
      }
    },
    {
      titulo: "Contrato",
      chave: "contrato",
      ordenavel: true,
      render: val => {
        const span = document.createElement("span");
        span.className = "bt-tabela-principal";
        span.textContent = val || "—";
        return span;
      }
    },
    {
      titulo: "Status",
      chave: "status",
      ordenavel: true,
      render: val => {
        const badge = document.createElement("span");
        badge.className = classeBadgeStatusVaga(val);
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
  colunaTabela.appendChild(barraPaginacao);

  function aplicarLargurasColunas() {
    const ths = colunaTabela.querySelectorAll("thead th");
    if (ths.length < 6) return;
    const painelEstaAberto = gradePrincipal.classList.contains("bt-painel-aberto");
    const larguras = painelEstaAberto
      ? ["38px", "36%", "13%", "21%", "11%", "19%"]
      : ["42px", "38%", "13%", "20%", "11%", "18%"];

    ths.forEach((th, i) => {
      if (larguras[i]) {
        th.style.width = larguras[i];
      }
    });
  }

  function sincronizarInteracoesTabela(totalItens, totalPaginas, inicio, fim) {
    aplicarLargurasColunas();

    const inicioTexto = totalItens === 0 ? 0 : inicio + 1;
    const fimTexto = Math.min(fim, totalItens);

    const textoResumo = carregandoVagas
      ? "A carregar vagas..."
      : erroCarregamento && totalItens === 0
        ? erroCarregamento
        : `A mostrar ${inicioTexto} a ${fimTexto} de ${totalItens} vagas`;

    barraPaginacao.innerHTML = `
      <span>${escaparHtml(textoResumo)}</span>
      <div class="bt-paginacao">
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
        aplicarLargurasColunas();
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
    const selecionada = paginadasAtuais.find(v => v.id === vagaSelecionadaId) || null;
    renderPainelDetalhe(selecionada);
    sincronizarInteracoesTabela(totalItens, totalPaginas, inicio, fim);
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