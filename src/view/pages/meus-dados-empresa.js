import { api } from "../utils/api.js";
import { validarCNPJ, mascararCNPJ } from "../utils/cnpj.js";
import { criarSidebar } from "../components/sidebar.js";

const DADOS_VAZIOS_EMPRESA = {
  razaoSocial: "",
  nomeFantasia: "",
  cnpj: "",
  unidade: "Matriz",
  tipoEmpresa: "",
  porteEmpresa: "ME",
  telefones: [
    {
      id: "tel-1",
      ddi: "55",
      ddd: "",
      numero: "",
      tipoTelefone: "Comercial"
    }
  ],
  cep: "",
  logradouro: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  estado: "SP"
};

const ESTADOS_BR = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA",
  "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN",
  "RS", "RO", "RR", "SC", "SP", "SE", "TO"
];

const TIPOS_TELEFONE = ["Comercial", "WhatsApp", "Celular", "Fixo", "SAC / Central"];

function escaparHtml(texto = "") {
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function clonarDados(dados) {
  return {
    ...dados,
    telefones: (dados.telefones || []).map(tel => ({ ...tel }))
  };
}

const formatarCnpj = mascararCNPJ;

function formatarNumeroTelefone(valor = "") {
  const digitos = String(valor).replace(/\D/g, "").slice(0, 9);
  if (digitos.length <= 8) {
    return digitos.replace(/^(\d{4})(\d)/, "$1-$2");
  }
  return digitos.replace(/^(\d{5})(\d)/, "$1-$2");
}

function formatarCep(valor = "") {
  const digitos = String(valor).replace(/\D/g, "").slice(0, 8);
  return digitos.replace(/^(\d{5})(\d)/, "$1-$2");
}

function normalizarDadosRecebidos(dados = {}) {
  const telefonesRecebidos =
    Array.isArray(dados.telefones) && dados.telefones.length > 0
      ? dados.telefones.map((t, index) => ({
          id: t.id || `tel-${index + 1}`,
          ddi: String(t.ddi || "55").replace(/\D/g, "").slice(0, 3) || "55",
          ddd: String(t.ddd || "").replace(/\D/g, "").slice(0, 2),
          numero: formatarNumeroTelefone(t.numero || ""),
          tipoTelefone: t.tipoTelefone || t.tipo_telefone || "Comercial"
        }))
      : clonarDados(DADOS_VAZIOS_EMPRESA).telefones;

  return {
    ...DADOS_VAZIOS_EMPRESA,
    ...dados,
    razaoSocial: dados.razaoSocial || "",
    nomeFantasia: dados.nomeFantasia || "",
    cnpj: formatarCnpj(dados.cnpj || ""),
    unidade: dados.unidade || "Matriz",
    tipoEmpresa: dados.tipoEmpresa || "",
    porteEmpresa: dados.porteEmpresa || "",
    telefones: telefonesRecebidos,
    cep: formatarCep(dados.cep || ""),
    logradouro: dados.logradouro || "",
    numero: dados.numero || "",
    complemento: dados.complemento || "",
    bairro: dados.bairro || "",
    cidade: dados.cidade || "",
    estado: dados.estado || "SP"
  };
}

export function renderMeusDadosEmpresa(usuarioLogado = "Empresa") {
  const container = document.createElement("div");
  container.className = "pagina-layout-dashboard de-layout";

  const sidebar = criarSidebar("empresa", usuarioLogado);
  container.appendChild(sidebar);

  const main = document.createElement("main");
  main.className = "conteudo-principal de-main";
  container.appendChild(main);

  let dadosSalvos = clonarDados(DADOS_VAZIOS_EMPRESA);
  let rascunho = clonarDados(dadosSalvos);
  let modoEdicao = false;
  let dadosCarregados = false;
  let carregando = true;
  let salvando = false;
  let mensagemFeedback = null;
  let contadorTelefone = rascunho.telefones.length + 1;

  function validarFormulario(dados) {
    if (!dados.razaoSocial.trim() || !dados.nomeFantasia.trim()) {
      return "Preencha a Razão social e o Nome fantasia.";
    }
    if (!validarCNPJ(dados.cnpj)) {
      return "Informe um CNPJ válido.";
    }
    if (!dados.tipoEmpresa.trim() || !dados.porteEmpresa.trim()) return "Informe o tipo e o porte da empresa.";

    const telefones = dados.telefones || [];
    if (telefones.length === 0) {
      return "Adicione pelo menos um telefone de contato.";
    }

    for (let i = 0; i < telefones.length; i++) {
      const tel = telefones[i];
      if (!/^[1-9]\d{0,2}$/.test(tel.ddi) || !/^[1-9]\d$/.test(tel.ddd) || !/^[1-9]\d{7,8}$/.test(tel.numero.replace(/\D/g, ""))) {
        return `Preencha o DDD e o número do telefone ${i + 1}.`;
      }
    }

    if (![dados.logradouro, dados.numero, dados.bairro, dados.cidade].every(v => String(v || "").trim()) || !ESTADOS_BR.includes(dados.estado) || dados.cep.replace(/\D/g, "").length !== 8) {
      return "Preencha o endereço completo, incluindo CEP e UF.";
    }
    return null;
  }

  function renderizarTelefones(telefones, disabledAttr) {
    return telefones
      .map((tel, index) => {
        const podeRemover = modoEdicao && !salvando && telefones.length > 1;

        return `
          <div class="de-telefone-item" data-tel-index="${index}">
            <div class="de-telefone-topo">
              <span class="de-telefone-rotulo">Telefone ${index + 1}</span>
              ${
                podeRemover
                  ? `<button type="button" class="de-btn-remover-tel" data-remover-tel="${index}">Remover</button>`
                  : ""
              }
            </div>

            <div class="de-grid-endereco">
              <div class="de-field de-span-2">
                <label for="de-ddi-${index}" class="de-label">DDI</label>
                <input
                  id="de-ddi-${index}"
                  data-tel-campo="ddi"
                  data-tel-index="${index}"
                  type="text"
                  inputmode="numeric"
                  maxlength="3"
                  class="de-input"
                  value="${escaparHtml(tel.ddi)}"
                  ${disabledAttr}
                />
              </div>

              <div class="de-field de-span-2">
                <label for="de-ddd-${index}" class="de-label">DDD <span class="de-required">*</span></label>
                <input
                  id="de-ddd-${index}"
                  data-tel-campo="ddd"
                  data-tel-index="${index}"
                  type="text"
                  inputmode="numeric"
                  maxlength="2"
                  class="de-input"
                  value="${escaparHtml(tel.ddd)}"
                  ${disabledAttr}
                />
              </div>

              <div class="de-field de-span-4">
                <label for="de-numero-tel-${index}" class="de-label">Número <span class="de-required">*</span></label>
                <input
                  id="de-numero-tel-${index}"
                  data-tel-campo="numero"
                  data-tel-index="${index}"
                  type="text"
                  inputmode="tel"
                  class="de-input"
                  value="${escaparHtml(tel.numero)}"
                  ${disabledAttr}
                />
              </div>

              <div class="de-field de-span-4">
                <label for="de-tipo-tel-${index}" class="de-label">Tipo de telefone</label>
                <select
                  id="de-tipo-tel-${index}"
                  data-tel-campo="tipoTelefone"
                  data-tel-index="${index}"
                  class="de-select"
                  ${disabledAttr}
                >
                  ${TIPOS_TELEFONE.map(
                    tipo =>
                      `<option value="${escaparHtml(tipo)}" ${tel.tipoTelefone === tipo ? "selected" : ""}>${escaparHtml(tipo)}</option>`
                  ).join("")}
                </select>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderizar() {
    const disabledAttr = modoEdicao && !salvando ? "" : "disabled";

    main.innerHTML = `
      <header class="de-header">
        <div>
          <h1 class="de-title">Dados da empresa</h1>
          <p class="de-subtitle">Gerencie as informações cadastrais, unidade, contato e endereço da empresa.</p>
        </div>

        <div class="de-header-actions">
          ${
            carregando
              ? ""
              : !dadosCarregados
                ? `<button type="button" id="btn-recarregar-empresa" class="de-btn-secondary">Tentar novamente</button>`
              : !modoEdicao
                ? `<button type="button" id="btn-editar-empresa" class="de-btn-primary">Editar dados</button>`
                : `
                  <button type="button" id="btn-cancelar-empresa" class="de-btn-secondary" ${salvando ? "disabled" : ""}>Cancelar</button>
                  <button type="submit" form="form-dados-empresa" id="btn-salvar-empresa" class="de-btn-primary" ${salvando ? "disabled" : ""}>
                    ${salvando ? "A guardar..." : "Salvar alterações"}
                  </button>
                `
          }
        </div>
      </header>

      ${
        mensagemFeedback
          ? `<div class="de-feedback de-feedback--${mensagemFeedback.tipo}" role="status">${escaparHtml(mensagemFeedback.texto)}</div>`
          : ""
      }

      ${
        carregando
          ? `<div class="de-card"><p>A carregar dados da empresa...</p></div>`
          : !dadosCarregados ? "" : `
      <form id="form-dados-empresa" class="de-form" novalidate>
        <section class="de-card" aria-labelledby="sec-institucional">
          <div class="de-card-header">
            <h2 id="sec-institucional" class="de-card-title">
              <span class="de-card-icon" aria-hidden="true">🏢</span>
              Identificação institucional
            </h2>
            <p class="de-card-desc">Dados principais de identificação e classificação da empresa.</p>
          </div>

          <div class="de-grid-2">
            <div class="de-field">
              <label for="de-razao-social" class="de-label">Razão social <span class="de-required">*</span></label>
              <input
                id="de-razao-social"
                name="razaoSocial"
                type="text"
                class="de-input"
                value="${escaparHtml(rascunho.razaoSocial)}"
                ${disabledAttr}
              />
            </div>

            <div class="de-field">
              <label for="de-nome-fantasia" class="de-label">Nome fantasia da matriz <span class="de-required">*</span></label>
              <input
                id="de-nome-fantasia"
                name="nomeFantasia"
                type="text"
                class="de-input"
                value="${escaparHtml(rascunho.nomeFantasia)}"
                ${disabledAttr}
              />
            </div>

            <div class="de-field">
              <label for="de-cnpj" class="de-label">CNPJ <span class="de-required">*</span></label>
              <input
                id="de-cnpj"
                name="cnpj"
                type="text"
                inputmode="text" maxlength="18"
                class="de-input"
                value="${escaparHtml(rascunho.cnpj)}"
                ${disabledAttr}
              />
            </div>

            <div class="de-field">
              <label for="de-unidade" class="de-label">Tipo de estabelecimento</label>
              <input
                id="de-unidade"
                name="unidade"
                type="text"
                class="de-input"
                value="${escaparHtml(rascunho.unidade)}"
                readonly aria-readonly="true"
              />
              <small>A matriz é a unidade principal. <a href="#gerenciar-filiais">Gerenciar filiais</a></small>
            </div>

            <div class="de-field">
              <label for="de-tipo-empresa" class="de-label">Tipo de empresa</label>
              <select id="de-tipo-empresa" name="tipoEmpresa" class="de-select" ${disabledAttr}>
                <option value="">Selecione</option>
                ${[...new Set([rascunho.tipoEmpresa, "Privada", "Pública", "ONG", "Empresa Privada", "Empresa Pública", "Instituição de Ensino", "ONG / Terceiro Setor"].filter(Boolean))]
                  .map(
                    tipo =>
                      `<option value="${escaparHtml(tipo)}" ${rascunho.tipoEmpresa === tipo ? "selected" : ""}>${escaparHtml(tipo)}</option>`
                  )
                  .join("")}
              </select>
            </div>

            <div class="de-field">
              <label for="de-porte-empresa" class="de-label">Porte da empresa</label>
              <select id="de-porte-empresa" name="porteEmpresa" class="de-select" ${disabledAttr}>
                <option value="">Selecione</option>
                ${["MEI", "ME", "EPP", "Médio Porte", "Grande Porte"]
                  .map(
                    porte =>
                      `<option value="${escaparHtml(porte)}" ${rascunho.porteEmpresa === porte ? "selected" : ""}>${escaparHtml(porte)}</option>`
                  )
                  .join("")}
              </select>
            </div>
          </div>
        </section>

        <section class="de-card" aria-labelledby="sec-contato">
          <div class="de-card-header de-card-header--row">
            <div>
              <h2 id="sec-contato" class="de-card-title">
                <span class="de-card-icon" aria-hidden="true">📞</span>
                Telefone de contato
              </h2>
              <p class="de-card-desc">Telefones vinculados à conta empresarial.</p>
            </div>

            ${
              modoEdicao
                ? `<button type="button" id="btn-adicionar-telefone" class="de-btn-adicionar-tel" ${salvando ? "disabled" : ""}>+ Novo telefone</button>`
                : ""
            }
          </div>

          <div class="de-telefones-lista">
            ${renderizarTelefones(rascunho.telefones, disabledAttr)}
          </div>
        </section>

        <section class="de-card" aria-labelledby="sec-endereco">
          <div class="de-card-header">
            <h2 id="sec-endereco" class="de-card-title">
              <span class="de-card-icon" aria-hidden="true">📍</span>
              Endereço da unidade
            </h2>
            <p class="de-card-desc">Localização física desta unidade da empresa.</p>
          </div>

          <div class="de-grid-endereco">
            <div class="de-field de-span-2">
              <label for="de-cep" class="de-label">CEP</label>
              <input
                id="de-cep"
                name="cep"
                type="text"
                inputmode="numeric"
                class="de-input"
                value="${escaparHtml(rascunho.cep)}"
                ${disabledAttr}
              />
            </div>

            <div class="de-field de-span-6">
              <label for="de-logradouro" class="de-label">Logradouro</label>
              <input
                id="de-logradouro"
                name="logradouro"
                type="text"
                class="de-input"
                value="${escaparHtml(rascunho.logradouro)}"
                ${disabledAttr}
              />
            </div>

            <div class="de-field de-span-2">
              <label for="de-numero" class="de-label">Número</label>
              <input
                id="de-numero"
                name="numero"
                type="text"
                class="de-input"
                value="${escaparHtml(rascunho.numero)}"
                ${disabledAttr}
              />
            </div>

            <div class="de-field de-span-2">
              <label for="de-complemento" class="de-label">Complemento</label>
              <input
                id="de-complemento"
                name="complemento"
                type="text"
                class="de-input"
                value="${escaparHtml(rascunho.complemento)}"
                ${disabledAttr}
              />
            </div>

            <div class="de-field de-span-5">
              <label for="de-bairro" class="de-label">Bairro</label>
              <input
                id="de-bairro"
                name="bairro"
                type="text"
                class="de-input"
                value="${escaparHtml(rascunho.bairro)}"
                ${disabledAttr}
              />
            </div>

            <div class="de-field de-span-5">
              <label for="de-cidade" class="de-label">Cidade <span class="de-required">*</span></label>
              <input
                id="de-cidade"
                name="cidade"
                type="text"
                class="de-input"
                value="${escaparHtml(rascunho.cidade)}"
                ${disabledAttr}
              />
            </div>

            <div class="de-field de-span-2">
              <label for="de-estado" class="de-label">Estado (UF) <span class="de-required">*</span></label>
              <select id="de-estado" name="estado" class="de-select" ${disabledAttr}>
                ${ESTADOS_BR.map(
                  uf => `<option value="${uf}" ${rascunho.estado === uf ? "selected" : ""}>${uf}</option>`
                ).join("")}
              </select>
            </div>
          </div>
        </section>

        ${
          modoEdicao
            ? `
              <div class="de-footer-actions">
                <button type="button" id="btn-cancelar-empresa-rodape" class="de-btn-secondary" ${salvando ? "disabled" : ""}>Cancelar</button>
                <button type="submit" class="de-btn-primary" ${salvando ? "disabled" : ""}>
                  ${salvando ? "A guardar..." : "Salvar alterações"}
                </button>
              </div>
            `
            : ""
        }
      </form>
      `
      }
    `;

    const form = main.querySelector("#form-dados-empresa");

    main.querySelector("#btn-recarregar-empresa")?.addEventListener("click", carregarDadosDoServidor);
    main.querySelector("#btn-editar-empresa")?.addEventListener("click", () => {
      rascunho = clonarDados(dadosSalvos);
      modoEdicao = true;
      mensagemFeedback = null;
      renderizar();
    });

    const cancelarEdicao = () => {
      rascunho = clonarDados(dadosSalvos);
      modoEdicao = false;
      mensagemFeedback = null;
      renderizar();
    };

    main.querySelector("#btn-cancelar-empresa")?.addEventListener("click", cancelarEdicao);
    main.querySelector("#btn-cancelar-empresa-rodape")?.addEventListener("click", cancelarEdicao);

    main.querySelector("#btn-adicionar-telefone")?.addEventListener("click", () => {
      const telefoneBase = rascunho.telefones[0] || { ddi: "55", ddd: "" };
      rascunho.telefones.push({
        id: `tel-${contadorTelefone++}`,
        ddi: telefoneBase.ddi || "55",
        ddd: telefoneBase.ddd || "",
        numero: "",
        tipoTelefone: "WhatsApp"
      });
      renderizar();
    });

    main.querySelectorAll("[data-remover-tel]").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-remover-tel"));
        if (!Number.isNaN(idx) && rascunho.telefones.length > 1) {
          rascunho.telefones.splice(idx, 1);
          renderizar();
        }
      });
    });

    form?.addEventListener("input", e => {
      const target = e.target;
      if (!target) return;

      const telCampo = target.getAttribute("data-tel-campo");
      const telIndex = Number(target.getAttribute("data-tel-index"));

      if (telCampo && !Number.isNaN(telIndex) && rascunho.telefones[telIndex]) {
        let valor = target.value;
        if (telCampo === "ddi") {
          valor = valor.replace(/\D/g, "").slice(0, 3);
          target.value = valor;
        } else if (telCampo === "ddd") {
          valor = valor.replace(/\D/g, "").slice(0, 2);
          target.value = valor;
        } else if (telCampo === "numero") {
          valor = formatarNumeroTelefone(valor);
          target.value = valor;
        }
        rascunho.telefones[telIndex][telCampo] = valor;
        return;
      }

      if (!target.name) return;

      let valor = target.value;
      if (target.name === "cnpj") {
        valor = formatarCnpj(valor);
        target.value = valor;
      } else if (target.name === "cep") {
        valor = formatarCep(valor);
        target.value = valor;
      }

      rascunho[target.name] = valor;
    });

    form?.addEventListener("change", e => {
      const target = e.target;
      if (!target) return;

      const telCampo = target.getAttribute("data-tel-campo");
      const telIndex = Number(target.getAttribute("data-tel-index"));

      if (telCampo && !Number.isNaN(telIndex) && rascunho.telefones[telIndex]) {
        rascunho.telefones[telIndex][telCampo] = target.value;
        return;
      }

      if (!target.name) return;
      rascunho[target.name] = target.value;
    });

    form?.addEventListener("submit", async e => {
      e.preventDefault();
      if (!modoEdicao || salvando) return;
      // Captura também valores alterados por autofill antes de validar.
      for (const campo of form.elements) {
        if (campo.disabled) continue;
        const chaveTel = campo.dataset?.telCampo;
        if (chaveTel && rascunho.telefones[Number(campo.dataset.telIndex)]) {
          rascunho.telefones[Number(campo.dataset.telIndex)][chaveTel] = campo.value;
        } else if (campo.name) rascunho[campo.name] = campo.value;
      }
      const erro = validarFormulario(rascunho);
      if (erro) {
        mensagemFeedback = { tipo: "erro", texto: erro };
        renderizar();
        return;
      }

      salvando = true;
      mensagemFeedback = null;
      renderizar();

      try {
        const resultado = await api("/api/empresas/meus-dados", { method: "PUT", body: JSON.stringify(rascunho) });

        if (!resultado?.dados) throw new Error("O servidor não retornou os dados atualizados. Recarregue a página.");
        const atualizados = normalizarDadosRecebidos(resultado.dados);
        try {
          const usuario = JSON.parse(localStorage.getItem("usuarioLogado") || "{}");
          usuario.user_metadata = { ...usuario.user_metadata, name: atualizados.nomeFantasia, full_name: atualizados.nomeFantasia, display_name: atualizados.nomeFantasia, nomeEmpresa: atualizados.razaoSocial };
          localStorage.setItem("usuarioLogado", JSON.stringify(usuario));
          const nomeSidebar = sidebar.querySelector(".nome-usuario");
          if (nomeSidebar) nomeSidebar.textContent = atualizados.nomeFantasia;
        } catch { /* Não impede a confirmação do banco. */ }
        dadosSalvos = clonarDados(atualizados);
        rascunho = clonarDados(atualizados);
        contadorTelefone = rascunho.telefones.length + 1;
        modoEdicao = false;
        mensagemFeedback = {
          tipo: "sucesso",
          texto: resultado.mensagem || "Dados da empresa atualizados com sucesso."
        };
      } catch (err) {
        mensagemFeedback = { tipo: "erro", texto: err.message };
      } finally {
        salvando = false;
        renderizar();
      }
    });
  }

  async function carregarDadosDoServidor() {
    carregando = true;
    dadosCarregados = false;
    mensagemFeedback = null;
    renderizar();

    try {
      const resultado = await api("/api/empresas/meus-dados");

      const dadosFormatados = normalizarDadosRecebidos(resultado);
      dadosCarregados = true;
      dadosSalvos = clonarDados(dadosFormatados);
      rascunho = clonarDados(dadosFormatados);
      contadorTelefone = rascunho.telefones.length + 1;
    } catch (err) {
      mensagemFeedback = { tipo: "erro", texto: err.message };
    } finally {
      carregando = false;
      renderizar();
    }
  }

  carregarDadosDoServidor();
  return container;
}