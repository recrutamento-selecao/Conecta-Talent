import { encerrarSessao } from "../utils/sessao.js";
import { mostrarMensagem } from "../utils/modais.js";
import { api } from "../utils/api.js";
import { criarSidebar } from "../components/sidebar.js";
import { criarSeletorSenha, criarCampo } from "../components/campos.js";

const ID_ESTILO_CONFIG_CONTA = "ct-estilo-config-conta-v5-empilhado";

const REQUISITOS_SENHA = [
  { id: "tamanho", texto: "Mínimo de 8 caracteres", testar: s => s.length >= 8 },
  { id: "maiuscula", texto: "Uma letra maiúscula", testar: s => /[A-Z]/.test(s) },
  { id: "minuscula", texto: "Uma letra minúscula", testar: s => /[a-z]/.test(s) },
  { id: "numero", texto: "Um número", testar: s => /\d/.test(s) },
  { id: "especial", texto: "Um caractere especial (@, #, $, %)", testar: s => /[@#$%]/.test(s) }
];

function aplicarEstiloConfigConta() {
  let style = document.getElementById(ID_ESTILO_CONFIG_CONTA);
  if (!style) {
    style = document.createElement("style");
    style.id = ID_ESTILO_CONFIG_CONTA;
    document.head.appendChild(style);
  }

  style.textContent = `
    .pagina-layout-dashboard .conteudo-principal.config-conta-page {
      flex: 1;
      min-width: 0;
      padding: 32px 40px;
      background: #f8fafc;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #1e293b;
    }

    .config-conta-page .conta-cabecalho,
    .config-conta-page .conta-cartao {
      max-width: 920px;
    }

    .config-conta-page .conta-cabecalho {
      display: block !important;
      margin: 0 0 20px !important;
      padding: 0 !important;
      background: transparent !important;
      border: none !important;
      border-radius: 0 !important;
      box-shadow: none !important;
      text-align: left !important;
    }

    .config-conta-page .conta-titulo {
      margin: 0;
      font-size: 28px;
      line-height: 1.2;
      font-weight: 700;
      color: #0f172a;
      letter-spacing: -0.02em;
    }

    .config-conta-page .conta-subtitulo {
      margin: 6px 0 0;
      font-size: 14px;
      color: #64748b;
    }

    .config-conta-page .conta-cartao {
      position: relative;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 22px 24px;
      box-shadow: 0 8px 24px rgba(15, 23, 42, 0.05);
      margin-bottom: 18px;
    }

    .config-conta-page .conta-cartao-topo {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0;
      font-size: 15px;
      font-weight: 700;
      color: #0f172a;
    }

    .config-conta-page .conta-cartao-desc {
      margin: 4px 0 18px;
      font-size: 13px;
      color: #64748b;
    }

    .config-conta-page .conta-grade-dupla {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
    }

    /* Campos de senha empilhados um embaixo do outro */
    .config-conta-page .conta-form {
      display: flex;
      flex-direction: column;
      gap: 14px;
      max-width: 540px;
    }

    .config-conta-page label {
      display: block;
      margin: 0 0 6px;
      font-size: 12.5px;
      font-weight: 600;
      color: #334155;
    }

    .config-conta-page .conta-form > div:has(input[type="password"]),
    .config-conta-page .conta-form > div:has(input[type="text"]) {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }

    .config-conta-page .conta-form > div > label {
      width: 100%;
      margin-bottom: 2px;
    }

    .config-conta-page .conta-form input {
      flex: 1 1 240px;
      min-width: 0;
      height: 40px;
      box-sizing: border-box;
      padding: 0 12px;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      background: #f8fafc;
      color: #0f172a;
      font-family: inherit;
      font-size: 13px;
      transition: border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
    }

    .config-conta-page .conta-form > div > button {
      height: 40px;
      padding: 0 14px;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      background: #ffffff;
      color: #334155;
      font-size: 12.5px;
      font-weight: 600;
      white-space: nowrap;
      cursor: pointer;
    }

    .config-conta-page .conta-form > div > button:hover {
      background: #f1f5f9;
      color: #0f172a;
    }

    .config-conta-page .conta-grade-dupla input {
      width: 100%;
      height: 40px;
      box-sizing: border-box;
      padding: 0 12px;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      background: #f1f5f9;
      color: #475569;
      font-family: inherit;
      font-size: 13px;
      cursor: not-allowed;
    }

    .config-conta-page input:focus {
      outline: none;
      background: #ffffff;
      border-color: #1d4ed8;
      box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.12);
    }

    .config-conta-page .requisitos-senha-box {
      margin-top: 2px;
      padding: 14px 16px;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      background: #f8fafc;
    }

    .config-conta-page .requisitos-senha-titulo {
      display: block;
      margin-bottom: 10px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.04em;
      color: #64748b;
    }

    .config-conta-page .lista-requisitos-senha {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px 16px;
      font-size: 12.5px;
    }

    .config-conta-page .lista-requisitos-senha li {
      display: flex;
      align-items: center;
      gap: 6px;
      line-height: 1.35;
    }

    .config-conta-page .requisito-ok {
      color: #166534;
      font-weight: 600;
    }

    .config-conta-page .requisito-pendente {
      color: #64748b;
    }

    .config-conta-page .mensagem-feedback-senha {
      margin: 0;
      padding: 10px 14px;
      border-radius: 10px;
      font-size: 13px;
      font-weight: 600;
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      color: #334155;
    }

    .config-conta-page .mensagem-feedback-senha[data-tipo="erro"] {
      border-color: #fecaca;
      background: #fef2f2;
      color: #991b1b;
    }

    .config-conta-page .mensagem-feedback-senha[data-tipo="sucesso"] {
      border-color: #86efac;
      background: #f0fdf4;
      color: #166534;
    }

    /* Fixa os botões no fluxo normal do cartão (evita position: fixed global) */
    .config-conta-page .conta-acoes {
      position: static !important;
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 8px;
    }

    .config-conta-page .conta-btn-secundario,
    .config-conta-page .conta-btn-primario {
      position: static !important;
      height: 40px;
      padding: 0 18px;
      border-radius: 10px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: background-color 0.15s ease, border-color 0.15s ease;
    }

    .config-conta-page .conta-btn-secundario {
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #334155;
    }

    .config-conta-page .conta-btn-secundario:hover {
      background: #f1f5f9;
      color: #0f172a;
    }

    .config-conta-page .conta-btn-primario {
      border: 1px solid #1d4ed8 !important;
      background: #1d4ed8 !important;
      color: #ffffff !important;
    }

    .config-conta-page .conta-btn-primario:hover:not(:disabled) {
      background: #1e40af !important;
    }

    .config-conta-page .conta-btn-primario:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }

    @media (max-width: 960px) {
      .pagina-layout-dashboard .conteudo-principal.config-conta-page {
        padding: 20px 16px 28px;
      }

      .config-conta-page .conta-grade-dupla,
      .config-conta-page .lista-requisitos-senha {
        grid-template-columns: 1fr;
      }

      .config-conta-page .conta-form {
        max-width: 100%;
      }

      .config-conta-page .conta-acoes {
        flex-direction: column-reverse;
      }

      .config-conta-page .conta-btn-secundario,
      .config-conta-page .conta-btn-primario {
        width: 100%;
      }
    }
  `;
}

function validarRequisitos(senha) {
  return REQUISITOS_SENHA.map(req => ({
    ...req,
    atendido: req.testar(senha)
  }));
}

export function renderMeusDados(recrutadorLogado = "Thaeny Soares", emailRecrutador = "thaeny.soares@empresa.com") {
  aplicarEstiloConfigConta();

  const containerPagina = document.createElement("div");
  containerPagina.className = "pagina-layout-dashboard";

  const sidebar = criarSidebar("recrutador", recrutadorLogado);
  containerPagina.appendChild(sidebar);

  const conteudoPrincipal = document.createElement("main");
  conteudoPrincipal.className = "conteudo-principal config-conta-page";
  containerPagina.appendChild(conteudoPrincipal);

  const cabecalho = document.createElement("div");
  cabecalho.className = "conta-cabecalho";
  cabecalho.innerHTML = `
    <div>
      <h1 class="conta-titulo">Meus dados</h1>
      <p class="conta-subtitulo">Gerencie sua senha. A exclusão de conta é gerenciada pela empresa.</p>
    </div>
  `;
  conteudoPrincipal.appendChild(cabecalho);

  const cartaoAcesso = document.createElement("section");
  cartaoAcesso.className = "conta-cartao";
  cartaoAcesso.innerHTML = `
    <div class="conta-cartao-topo">
      <span>👤</span>
      <span>Dados do recrutador</span>
    </div>
    <p class="conta-cartao-desc">Informações vinculadas pela empresa à sua conta.</p>
  `;

  const gradeAcesso = document.createElement("div");
  gradeAcesso.className = "conta-grade-dupla";

  const campoNome = criarCampo({
    rotulo: "Nome",
    nome: "nomeRecrutador",
    id: "nome-recrutador",
    valor: recrutadorLogado
  });
  campoNome.campo.readOnly = true;
  campoNome.campo.disabled = true;

  const campoEmail = criarCampo({
    rotulo: "E-mail",
    nome: "emailRecrutador",
    id: "email-recrutador",
    tipo: "email",
    valor: emailRecrutador
  });
  campoEmail.campo.readOnly = true;
  campoEmail.campo.disabled = true;

  gradeAcesso.append(campoNome.grupo, campoEmail.grupo);
  cartaoAcesso.appendChild(gradeAcesso);
  conteudoPrincipal.appendChild(cartaoAcesso);

  const cartaoSenha = document.createElement("section");
  cartaoSenha.className = "conta-cartao";
  cartaoSenha.innerHTML = `
    <div class="conta-cartao-topo">
      <span>🔒</span>
      <span>Alterar senha</span>
    </div>
    <p class="conta-cartao-desc">Atualize sua senha de acesso para manter sua conta segura.</p>
  `;

  const formSenha = document.createElement("form");
  formSenha.className = "conta-form";
  formSenha.noValidate = true;

  const campoSenhaAtual = criarSeletorSenha("Senha atual", "senhaAtual", {
    obrigatorio: true,
    autocomplete: "current-password"
  });

  const campoNovaSenha = criarSeletorSenha("Nova senha", "novaSenha", {
    obrigatorio: true,
    autocomplete: "new-password"
  });

  const campoConfirmarSenha = criarSeletorSenha("Confirmar nova senha", "confirmarSenha", {
    obrigatorio: true,
    autocomplete: "new-password"
  });

  const caixaRequisitos = document.createElement("div");
  caixaRequisitos.className = "requisitos-senha-box";
  caixaRequisitos.innerHTML = `
    <strong class="requisitos-senha-titulo">REQUISITOS PARA SUA NOVA SENHA:</strong>
    <ul class="lista-requisitos-senha" id="lista-requisitos-senha"></ul>
  `;

  const mensagemFeedback = document.createElement("p");
  mensagemFeedback.className = "mensagem-feedback-senha";
  mensagemFeedback.setAttribute("role", "status");
  mensagemFeedback.style.display = "none";

  const rodapeAcoes = document.createElement("div");
  rodapeAcoes.className = "conta-acoes";

  const btnCancelar = document.createElement("button");
  btnCancelar.type = "button";
  btnCancelar.className = "conta-btn-secundario";
  btnCancelar.textContent = "Cancelar";

  const btnSalvarSenha = document.createElement("button");
  btnSalvarSenha.type = "submit";
  btnSalvarSenha.className = "conta-btn-primario";
  btnSalvarSenha.textContent = "Salvar nova senha";

  rodapeAcoes.append(btnCancelar, btnSalvarSenha);
  formSenha.append(
    campoSenhaAtual.grupo,
    campoNovaSenha.grupo,
    campoConfirmarSenha.grupo,
    caixaRequisitos,
    mensagemFeedback,
    rodapeAcoes
  );
  cartaoSenha.appendChild(formSenha);
  conteudoPrincipal.appendChild(cartaoSenha);

  const listaRequisitosEl = caixaRequisitos.querySelector("#lista-requisitos-senha");

  function atualizarRequisitosVisual() {
    const statusLista = validarRequisitos(campoNovaSenha.campo.value);
    listaRequisitosEl.innerHTML = statusLista
      .map(req => `
        <li class="${req.atendido ? "requisito-ok" : "requisito-pendente"}">
          <span>${req.atendido ? "✓" : "•"}</span>
          <span>${req.texto}</span>
        </li>
      `)
      .join("");
  }

  function mostrarFeedback(texto, tipo = "info") {
    mensagemFeedback.textContent = texto;
    mensagemFeedback.dataset.tipo = tipo;
    mensagemFeedback.style.display = "block";
  }

  function limparFormularioSenha() {
    campoSenhaAtual.campo.value = "";
    campoNovaSenha.campo.value = "";
    campoConfirmarSenha.campo.value = "";
    mensagemFeedback.textContent = "";
    mensagemFeedback.style.display = "none";
    atualizarRequisitosVisual();
  }

  campoNovaSenha.campo.addEventListener("input", () => {
    atualizarRequisitosVisual();
    if (mensagemFeedback.style.display !== "none") {
      mensagemFeedback.style.display = "none";
    }
  });

  campoConfirmarSenha.campo.addEventListener("input", () => {
    if (mensagemFeedback.style.display !== "none") {
      mensagemFeedback.style.display = "none";
    }
  });

  btnCancelar.addEventListener("click", () => {
    limparFormularioSenha();
    window.location.hash = "#dashboard-recrutador";
  });

  formSenha.addEventListener("submit", async (e) => {
    e.preventDefault();
    const senhaAtual = campoSenhaAtual.campo.value;
    const novaSenha = campoNovaSenha.campo.value;
    const confirmarSenha = campoConfirmarSenha.campo.value;

    if (!senhaAtual || !novaSenha || !confirmarSenha) {
      mostrarFeedback("Preencha a senha atual, a nova senha e a confirmação.", "erro");
      return;
    }

    if (senhaAtual === novaSenha) {
      mostrarFeedback("A nova senha deve ser diferente da atual.", "erro");
      return;
    }

    const todosAtendidos = validarRequisitos(novaSenha).every(r => r.atendido);
    if (!todosAtendidos) {
      mostrarFeedback("A nova senha ainda não atende a todos os requisitos obrigatórios.", "erro");
      return;
    }

    if (novaSenha !== confirmarSenha) {
      mostrarFeedback("A confirmação da senha não confere com a nova senha.", "erro");
      return;
    }

    btnSalvarSenha.disabled = true;
    try {
      const resultado = await api("/autenticacao/alterar-senha", {
        method: "PUT",
        body: JSON.stringify({ senhaAtual, novaSenha, confirmarSenha })
      });
      limparFormularioSenha();
      await encerrarSessao();
      await mostrarMensagem(resultado.mensagem);
      window.location.hash = "#login";
    } catch (erro) {
      mostrarFeedback(erro.message, "erro");
    } finally {
      btnSalvarSenha.disabled = false;
    }
  });

  api("/api/auth/me")
    .then(({ user }) => {
      campoNome.campo.value = user.user_metadata?.nome || user.user_metadata?.display_name || "";
      campoEmail.campo.value = user.email || "";
    })
    .catch(erro => mostrarFeedback(erro.message, "erro"));

  atualizarRequisitosVisual();
  return containerPagina;
}