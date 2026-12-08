function escaparHtml(texto = "") {
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatarMoeda(valor) {
  if (valor === null || valor === undefined || valor === "") return "A combinar";
  const numero = Number(valor);
  if (Number.isNaN(numero)) return String(valor);
  return numero.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function extrairItens(valor) {
  if (!valor) return [];
  if (Array.isArray(valor)) return valor.map(item => String(item).trim()).filter(Boolean);
  return String(valor)
    .split(/\s*\|\s*|\r?\n/)
    .map(item => item.trim())
    .filter(Boolean);
}

export function abrirModalDetalhesVaga(vaga = {}, { onCandidatar } = {}) {
  const modalExistente = document.getElementById("modal-detalhes-vaga-overlay");
  if (modalExistente) modalExistente.remove();

  const titulo = vaga.titulo_vaga || vaga.titulo || "Título da vaga";
  const empresa =
    vaga.unidade?.empresa?.nome_fantasia ||
    vaga.unidade?.empresa?.razao_social ||
    vaga.empresa ||
    "Nome da empresa";

  const cidade = vaga.unidade?.endereco?.cidade || vaga.cidade || "";
  const estado = vaga.unidade?.endereco?.estado || vaga.estado || "";
  const localizacao =
    cidade && estado
      ? `${cidade}, ${estado}`
      : vaga.localizacao || vaga.local || "Local";

  const contrato = vaga.tipo_contrato || vaga.contrato || "Contrato";
  const modalidade = vaga.modalidade || vaga.modelo || "Modalidade";
  const area = vaga.area || "Área";
  const cargaHoraria = vaga.carga_horaria ? `${vaga.carga_horaria}h/sem` : "—";
  const remuneracao = formatarMoeda(vaga.remuneracao ?? vaga.salario);
  const descricao = vaga.descricao || "Sem descrição informada.";

  const iniciais =
    empresa
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(p => p[0]?.toUpperCase() || "")
      .join("") || "CT";

  const responsabilidades = extrairItens(vaga.responsabilidades);
  const obrigatorios = extrairItens(
    vaga.requisitosObrigatorios || vaga.requisitos_obrigatorios || vaga.requisicao
  );
  const diferenciais = extrairItens(vaga.diferenciais);

  const etapas =
    Array.isArray(vaga.etapas) && vaga.etapas.length > 0
      ? vaga.etapas.map(e => (typeof e === "string" ? e : e.nome))
      : ["Inscrição", "Triagem", "Teste", "Entrevista", "Contratação"];

  const renderLista = (itens, vazio) =>
    itens.length > 0
      ? `<ul class="detalhe-vaga-lista">${itens.map(i => `<li>${escaparHtml(i)}</li>`).join("")}</ul>`
      : `<p class="detalhe-vaga-vazio">${escaparHtml(vazio)}</p>`;

  const overlay = document.createElement("div");
  overlay.id = "modal-detalhes-vaga-overlay";
  overlay.className = "detalhe-vaga-backdrop";

  overlay.innerHTML = `
    <div class="detalhe-vaga-modal" role="dialog" aria-modal="true" aria-labelledby="titulo-detalhe-vaga">
      <div class="detalhe-vaga-topo">
        <div>
          <h2 id="titulo-detalhe-vaga" class="detalhe-vaga-modal-titulo">Detalhes da vaga</h2>
          <p class="detalhe-vaga-modal-subtitulo">Confira as informações, requisitos e etapas antes de se candidatar.</p>
        </div>
        <button type="button" class="detalhe-vaga-btn-fechar" aria-label="Fechar detalhes">✕</button>
      </div>

      <div class="detalhe-vaga-corpo">
        <div class="detalhe-vaga-painel">
          <div class="detalhe-vaga-cabecalho-empresa">
            <div class="detalhe-vaga-iniciais">${escaparHtml(iniciais)}</div>
            <div>
              <h3 class="detalhe-vaga-cargo">${escaparHtml(titulo)}</h3>
              <span class="detalhe-vaga-razao">${escaparHtml(empresa)}</span>
            </div>
          </div>

          <div class="detalhe-vaga-chips">
            <span class="detalhe-vaga-chip">📍 ${escaparHtml(localizacao)}</span>
            <span class="detalhe-vaga-chip">💼 ${escaparHtml(contrato)}</span>
            <span class="detalhe-vaga-chip">🏠 ${escaparHtml(modalidade)}</span>
            <span class="detalhe-vaga-chip">📁 ${escaparHtml(area)}</span>
            <span class="detalhe-vaga-chip">💵 ${escaparHtml(remuneracao)}</span>
          </div>

          <div class="detalhe-vaga-bloco">
            <h4>Descrição da vaga</h4>
            <p>${escaparHtml(descricao)}</p>
          </div>

          <div class="detalhe-vaga-bloco">
            <h4>Principais responsabilidades</h4>
            ${renderLista(responsabilidades, "Nenhuma responsabilidade informada.")}
          </div>

          <div class="detalhe-vaga-bloco">
            <h4>Requisitos obrigatórios</h4>
            ${renderLista(obrigatorios, "Nenhum requisito obrigatório informado.")}
          </div>

          <div class="detalhe-vaga-bloco">
            <h4>Diferenciais</h4>
            ${renderLista(diferenciais, "Nenhum diferencial informado.")}
          </div>

          <div class="detalhe-vaga-bloco">
            <h4>Processo seletivo</h4>
            <ol class="detalhe-vaga-etapas">
              ${etapas.map(etapa => `<li>${escaparHtml(etapa)}</li>`).join("")}
            </ol>
          </div>

          <div class="detalhe-vaga-metricas">
            <div class="detalhe-vaga-metrica">
              <span>ÁREA</span>
              <strong>${escaparHtml(area)}</strong>
            </div>
            <div class="detalhe-vaga-metrica">
              <span>CONTRATO</span>
              <strong>${escaparHtml(contrato)}</strong>
            </div>
            <div class="detalhe-vaga-metrica">
              <span>MODALIDADE</span>
              <strong>${escaparHtml(modalidade)}</strong>
            </div>
            <div class="detalhe-vaga-metrica">
              <span>CARGA HORÁRIA</span>
              <strong>${escaparHtml(cargaHoraria)}</strong>
            </div>
          </div>
        </div>
      </div>

      <div class="detalhe-vaga-rodape">
        <button type="button" class="detalhe-vaga-btn-secundario" id="btn-fechar-modal-vaga">Fechar</button>
        <button type="button" class="detalhe-vaga-btn-primario" id="btn-candidatar-modal-vaga">Candidatar-se</button>
      </div>
    </div>
  `;

  function fecharModal() {
    document.removeEventListener("keydown", aoPressionarEsc);
    overlay.remove();
  }

  function aoPressionarEsc(e) {
    if (e.key === "Escape") fecharModal();
  }

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) fecharModal();
  });

  overlay.querySelector(".detalhe-vaga-btn-fechar").addEventListener("click", fecharModal);
  overlay.querySelector("#btn-fechar-modal-vaga").addEventListener("click", fecharModal);

  overlay.querySelector("#btn-candidatar-modal-vaga").addEventListener("click", () => {
    fecharModal();
    if (typeof onCandidatar === "function") {
      onCandidatar(vaga);
    } else {
      sessionStorage.setItem("vagaCandidatura", JSON.stringify(vaga));
      window.location.hash = "#candidatura-enviada";
    }
  });

  document.addEventListener("keydown", aoPressionarEsc);
  document.body.appendChild(overlay);
  return overlay;
}

export function renderModalDetalhesVaga(vagaInicial = null) {
  const wrapper = document.createElement("div");
  abrirModalDetalhesVaga(vagaInicial || {});
  return wrapper;
}