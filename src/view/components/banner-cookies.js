const CHAVE_CONSENTIMENTO_COOKIES = "conectatalent_consentimento_cookies";

export function obterConsentimentoCookies() {
  try {
    const bruto = sessionStorage.getItem(CHAVE_CONSENTIMENTO_COOKIES);
    return bruto ? JSON.parse(bruto) : null;
  } catch {
    return null;
  }
}

export function criarBannerCookies({
  linkPoliticaPrivacidade = "#sobre-nos",
  onAlterarConsentimento
} = {}) {
  const existente = document.getElementById("banner-cookies-conectatalent");
  if (existente) existente.remove();

  const banner = document.createElement("aside");
  banner.id = "banner-cookies-conectatalent";
  banner.className = "banner-cookies";
  banner.setAttribute("role", "dialog");
  banner.setAttribute("aria-label", "Aviso de cookies");

  let preferencias = {
    essenciais: true,
    analytics: true,
    marketing: true
  };

  let modoPersonalizar = false;

  function fecharBanner() {
    banner.classList.add("banner-cookies--fechando");
    banner.addEventListener(
      "animationend",
      (ev) => {
        if (ev.animationName === "saidaCookie") {
          banner.remove();
        }
      },
      { once: true }
    );
    setTimeout(() => {
      if (banner.isConnected) banner.remove();
    }, 450);
  }

  function guardarEFechar(tipoEscolha) {
    const registro = {
      tipo: tipoEscolha,
      preferencias: { ...preferencias },
      atualizadoEm: new Date().toISOString()
    };

    try {
      sessionStorage.setItem(CHAVE_CONSENTIMENTO_COOKIES, JSON.stringify(registro));
    } catch {
      // ignora caso o storage esteja bloqueado
    }

    if (typeof onAlterarConsentimento === "function") {
      onAlterarConsentimento(registro);
    }

    fecharBanner();
  }

  function renderizar() {
    banner.innerHTML = `
      <button type="button" class="banner-cookies-fechar" aria-label="Fechar aviso de cookies">✕</button>

      <div class="banner-cookies-esquerda">
        <div class="banner-cookies-icone" aria-hidden="true">🍪</div>
        <div class="banner-cookies-texto">
          <strong>Este site utiliza cookies</strong>
          <p>
            Usamos cookies para garantir o funcionamento do sistema, melhorar sua experiência,
            analisar o uso da plataforma e personalizar conteúdos. Você pode aceitar todos os cookies,
            rejeitar os não essenciais ou definir suas preferências. Para saber mais, consulte
            nossa <a href="${linkPoliticaPrivacidade}" class="banner-cookies-link">Política de Privacidade</a>.
          </p>

          ${
            modoPersonalizar
              ? `
            <div class="banner-cookies-opcoes">
              <label class="banner-cookies-check">
                <input type="checkbox" checked disabled />
                <span>Essenciais (obrigatórios)</span>
              </label>
              <label class="banner-cookies-check">
                <input type="checkbox" id="cookie-opt-analytics" ${preferencias.analytics ? "checked" : ""} />
                <span>Desempenho e análise</span>
              </label>
              <label class="banner-cookies-check">
                <input type="checkbox" id="cookie-opt-marketing" ${preferencias.marketing ? "checked" : ""} />
                <span>Personalização e conteúdos</span>
              </label>
            </div>
          `
              : ""
          }
        </div>
      </div>

      <div class="banner-cookies-acoes">
        <button type="button" class="btn-cookie-secundario" id="btn-cookie-personalizar">
          ${modoPersonalizar ? "Guardar preferências" : "Personalizar"}
        </button>
        <button type="button" class="btn-cookie-secundario" id="btn-cookie-rejeitar">
          Rejeitar não essenciais
        </button>
        <button type="button" class="btn-cookie-primario" id="btn-cookie-aceitar">
          Aceitar todos
        </button>
      </div>
    `;

    banner.querySelector(".banner-cookies-fechar").addEventListener("click", fecharBanner);

    banner.querySelector("#btn-cookie-personalizar").addEventListener("click", () => {
      if (!modoPersonalizar) {
        modoPersonalizar = true;
        renderizar();
        return;
      }

      const chkAnalytics = banner.querySelector("#cookie-opt-analytics");
      const chkMarketing = banner.querySelector("#cookie-opt-marketing");

      preferencias = {
        essenciais: true,
        analytics: Boolean(chkAnalytics?.checked),
        marketing: Boolean(chkMarketing?.checked)
      };

      guardarEFechar("personalizado");
    });

    banner.querySelector("#btn-cookie-rejeitar").addEventListener("click", () => {
      preferencias = {
        essenciais: true,
        analytics: false,
        marketing: false
      };
      guardarEFechar("rejeitar_nao_essenciais");
    });

    banner.querySelector("#btn-cookie-aceitar").addEventListener("click", () => {
      preferencias = {
        essenciais: true,
        analytics: true,
        marketing: true
      };
      guardarEFechar("aceitar_todos");
    });
  }

  renderizar();
  document.body.appendChild(banner);
  return banner;
}