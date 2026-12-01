function escapar(texto = '') {
    return String(texto)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

export function mascararEmail(email = '') {
    const limpo = String(email).trim().toLowerCase();
    const partes = limpo.split('@');
    if (partes.length !== 2) return 'j********25@gmail.com';

    const [usuario, dominio] = partes;
    if (usuario.length <= 2) {
        return `${usuario[0] || 'j'}********@${dominio}`;
    }
    const inicio = usuario[0];
    const fim = usuario.slice(-2);
    const meio = '*'.repeat(Math.min(Math.max(usuario.length - 3, 4), 8));
    return `${inicio}${meio}${fim}@${dominio}`;
}

const SVG_LOGO_CONECTA = `
    <span class="rec-logo">
        <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <circle cx="8" cy="9" r="3.4" fill="#ffffff"/>
            <circle cx="17" cy="7" r="2.9" fill="#ffffff" fill-opacity="0.9"/>
            <circle cx="8" cy="18" r="3.4" fill="#ffffff"/>
            <circle cx="17" cy="19" r="3.4" fill="#ffffff"/>
            <path d="M11 9.5L14.5 8M11 18L14.5 19" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>
        </svg>
        <span>Conecta Talent</span>
    </span>
`;

const SVG_CENA_NOTEBOOK = `
    <div class="rec-cena-notebook" aria-hidden="true">
        <div class="rec-nota-flutuante">Novas<br/>oportunidades<br/>sempre ao<br/>seu alcance</div>

        <svg class="rec-svg-notebook" viewBox="0 0 360 230" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <linearGradient id="bgOfficeGrad" x1="0" y1="0" x2="360" y2="230" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#e8eef6" stop-opacity="0.92"/>
                    <stop offset="55%" stop-color="#dbe5f2" stop-opacity="0.95"/>
                    <stop offset="100%" stop-color="#c6d5ea" stop-opacity="0.98"/>
                </linearGradient>
                <linearGradient id="laptopLidGrad" x1="125" y1="22" x2="315" y2="155" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#cbd5e1"/>
                    <stop offset="100%" stop-color="#94a3b8"/>
                </linearGradient>
                <linearGradient id="padlockBlueGrad" x1="115" y1="78" x2="182" y2="166" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#3b82f6"/>
                    <stop offset="100%" stop-color="#1d4ed8"/>
                </linearGradient>
            </defs>

            <!-- Fundo claro de mesa e escritório -->
            <rect width="360" height="230" rx="8" fill="url(#bgOfficeGrad)"/>
            <rect x="0" y="166" width="360" height="64" fill="#eef3f9"/>
            <line x1="0" y1="166" x2="360" y2="166" stroke="#cbd5e1" stroke-width="1.5"/>

            <!-- Planta decorativa suave ao fundo -->
            <ellipse cx="322" cy="42" rx="18" ry="9" transform="rotate(-24 322 42)" fill="#94a3b8" fill-opacity="0.32"/>
            <ellipse cx="342" cy="56" rx="20" ry="9" transform="rotate(18 342 56)" fill="#94a3b8" fill-opacity="0.28"/>
            <path d="M326 85C326 62 332 45 338 30" stroke="#94a3b8" stroke-width="2" stroke-opacity="0.4"/>

            <!-- Caderno e caneta na mesa à esquerda -->
            <rect x="28" y="174" width="82" height="36" rx="3" fill="#ffffff" stroke="#cbd5e1"/>
            <line x1="36" y1="184" x2="96" y2="184" stroke="#cbd5e1" stroke-width="1.5"/>
            <line x1="36" y1="192" x2="88" y2="192" stroke="#cbd5e1" stroke-width="1.5"/>
            <line x1="122" y1="196" x2="186" y2="184" stroke="#475569" stroke-width="3" stroke-linecap="round"/>

            <!-- Caneca à direita -->
            <rect x="308" y="170" width="32" height="36" rx="4" fill="#ffffff" stroke="#cbd5e1"/>
            <path d="M340 177H346C349 177 351 179 351 182V191C351 194 349 196 346 196H340" stroke="#cbd5e1" stroke-width="2.5"/>

            <!-- Tampa e tela do notebook -->
            <path d="M138 26C138 21.5817 141.582 18 146 18H302C306.418 18 310 21.5817 310 26V158H138V26Z" fill="url(#laptopLidGrad)"/>
            <rect x="145" y="25" width="158" height="126" rx="3" fill="#f8fafc"/>

            <!-- Mini interface na tela do notebook -->
            <circle cx="255" cy="44" r="3.5" fill="#2563eb"/>
            <circle cx="264" cy="42" r="3" fill="#3b82f6"/>
            <circle cx="255" cy="53" r="3.5" fill="#1d4ed8"/>
            <circle cx="264" cy="54" r="3.5" fill="#2563eb"/>
            <rect x="160" y="68" width="96" height="14" rx="3" fill="#e2e8f0"/>
            <circle cx="171" cy="75" r="2.2" fill="#2563eb"/>
            <circle cx="179" cy="75" r="2.2" fill="#2563eb"/>
            <circle cx="187" cy="75" r="2.2" fill="#2563eb"/>
            <circle cx="195" cy="75" r="2.2" fill="#2563eb"/>
            <circle cx="203" cy="75" r="2.2" fill="#2563eb"/>
            <circle cx="211" cy="75" r="2.2" fill="#2563eb"/>
            <rect x="160" y="90" width="76" height="14" rx="4" fill="#2563eb"/>

            <!-- Base do notebook -->
            <path d="M92 158H334L348 167H78L92 158Z" fill="#cbd5e1"/>
            <rect x="195" y="159" width="54" height="3" rx="1.5" fill="#94a3b8"/>

            <!-- Cadeado azul em destaque -->
            <path d="M126 104V86C126 73.8497 135.85 64 148 64C160.15 64 170 73.8497 170 86V104" stroke="#60a5fa" stroke-width="8" stroke-linecap="round"/>
            <rect x="112" y="102" width="72" height="62" rx="10" fill="url(#padlockBlueGrad)"/>
            <circle cx="148" cy="127" r="6" fill="#eff6ff"/>
            <path d="M145.5 131H150.5L152 143H144L145.5 131Z" fill="#eff6ff"/>
        </svg>

        <div class="rec-card-senha-rodape">
            <div class="rec-card-senha-linha">
                <span class="rec-card-cadeado-mini">🔒</span>
                <div class="rec-card-campo-mini">
                    <span class="rec-card-dots">•••••••</span>
                    <span class="rec-card-refresh">↻</span>
                </div>
            </div>
            <div class="rec-card-legenda">PESSOAS CONECTAM RESULTADOS</div>
        </div>
    </div>
`;

const SVG_ICONE_EMAIL_CHECK = `
    <div class="rec-icone-envelope" aria-hidden="true">
        <svg width="68" height="60" viewBox="0 0 68 60" fill="none">
            <rect x="10" y="14" width="38" height="26" rx="4" fill="#2563eb"/>
            <path d="M12 17L29 29L46 17" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M17 11H41V22H17V11Z" fill="#dbeafe"/>
            <line x1="21" y1="15" x2="37" y2="15" stroke="#1d4ed8" stroke-width="2" stroke-linecap="round"/>
            <line x1="21" y1="19" x2="32" y2="19" stroke="#93c5fd" stroke-width="2" stroke-linecap="round"/>
            <circle cx="46" cy="39" r="10" fill="#1d4ed8" stroke="#ffffff" stroke-width="2.5"/>
            <path d="M41.8 39.2L44.6 42L50.4 36.2" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M51 10L54 7M55 14L59 13M47 7L47.5 4" stroke="#2563eb" stroke-width="2.2" stroke-linecap="round"/>
        </svg>
    </div>
`;

const SVG_ICONE_RELOGIO = `
    <span class="rec-relogio-icone" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="9" stroke="#1d4ed8" stroke-width="2"/>
            <path d="M12 7.5V12L15 13.8" stroke="#1d4ed8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
    </span>
`;

export function renderRecuperarSenha(callbacks = {}) {
    const container = document.createElement('section');
    container.className = 'pagina-recuperar-senha';

    let etapa = 'form'; // 'form' | 'verifique' | 'reenviado'
    let emailDigitado = '';
    let emailMascarado = 'j********25@gmail.com';
    let erroEmail = '';

    const irParaLogin = callbacks.onVoltarLogin || (() => {
        window.location.hash = '#/login';
    });

    function renderizar() {
        const ehEtapaForm = etapa === 'form';
        const ehVerifique = etapa === 'verifique';

        const painelEsquerdoHtml = ehEtapaForm
            ? `
            <aside class="rec-painel-esq">
                <div class="rec-painel-esq-conteudo">
                    ${SVG_LOGO_CONECTA}
                    <h2 class="rec-esq-titulo">Seu acesso<br/>é importante</h2>
                    <p class="rec-esq-sub">
                        Recupere sua senha e continue sua jornada no Conecta Talent. Estamos aqui para manter você sempre conectado às oportunidades que movem o seu futuro.
                    </p>
                    <ul class="rec-beneficios">
                        <li>
                            <span class="rec-ben-icone">🔒</span>
                            <span>Mais segurança<br/>para a sua conta</span>
                        </li>
                        <li>
                            <span class="rec-ben-icone">📊</span>
                            <span>Acesso rápido<br/>e descomplicado</span>
                        </li>
                        <li>
                            <span class="rec-ben-icone">☆</span>
                            <span>Continue explorando<br/>tudo o que o Conecta Talent<br/>tem para você</span>
                        </li>
                    </ul>
                    <div class="rec-selo-caligrafico">Grandes<br/>conexões começam<br/>com você</div>
                </div>
                ${SVG_CENA_NOTEBOOK}
            </aside>
        `
            : `
            <aside class="rec-painel-esq">
                <div class="rec-painel-esq-conteudo">
                    ${SVG_LOGO_CONECTA}
                    <h2 class="rec-esq-titulo">Encontre<br/>os talentos certos<br/>para sua empresa</h2>
                    <p class="rec-esq-sub">
                        Crie sua conta, publique suas vagas e conecte-se a profissionais qualificados de forma simples e eficiente.
                    </p>
                    <ul class="rec-beneficios">
                        <li>
                            <span class="rec-ben-icone">👥</span>
                            <span>Publique vagas<br/>de forma rápida</span>
                        </li>
                        <li>
                            <span class="rec-ben-icone">📊</span>
                            <span>Acompanhe<br/>candidaturas em<br/>tempo real</span>
                        </li>
                        <li>
                            <span class="rec-ben-icone">☆</span>
                            <span>Construa um banco<br/>de talentos qualificados</span>
                        </li>
                    </ul>
                    <div class="rec-selo-caligrafico">Grandes<br/>equipes constroem<br/>grandes resultados</div>
                </div>
                <div class="rec-foto-overlay" aria-hidden="true">
                    <div class="rec-foto-badge">PESSOAS<br/>IMPULSIONAM<br/>RESULTADOS</div>
                    <div class="rec-retrato-ilustrativo">
                        <div class="rec-retrato-cabeca"></div>
                        <div class="rec-retrato-blazer"></div>
                    </div>
                </div>
            </aside>
        `;

        const painelDireitoHtml = ehEtapaForm
            ? `
            <div class="rec-painel-dir">
                <div class="rec-box-form">
                    <h1 class="rec-titulo-dir">Esqueci minha senha</h1>
                    <p class="rec-sub-dir">
                        Informe o seu e-mail cadastrado para receber as instruções de recuperação de senha.
                    </p>

                    <form id="rec-form" novalidate>
                        <label class="rec-label" for="rec-email">E-mail</label>
                        <div class="rec-campo-wrap ${erroEmail ? 'tem-erro' : ''}">
                            <span class="rec-input-icone" aria-hidden="true">✉</span>
                            <input
                                type="email"
                                id="rec-email"
                                class="rec-input"
                                placeholder=""
                                value="${escapar(emailDigitado)}"
                                autocomplete="email"
                                required
                            />
                        </div>
                        ${erroEmail ? `<div class="rec-erro-msg">${escapar(erroEmail)}</div>` : ''}

                        <button type="submit" class="rec-btn-primario" id="rec-btn-redefinir">
                            Redefinir senha
                        </button>
                    </form>
                </div>
            </div>
        `
            : `
            <div class="rec-painel-dir">
                <div class="rec-box-confirmacao">
                    ${SVG_ICONE_EMAIL_CHECK}

                    <h1 class="rec-titulo-dir rec-centro">
                        ${ehVerifique ? 'Verifique seu e-mail' : 'E-mail reenviado com sucesso!'}
                    </h1>

                    <p class="rec-texto-envio">
                        ${
                            ehVerifique
                                ? 'Enviamos um e-mail de recuperação para'
                                : 'Enviamos novamente o link de recuperação para'
                        }<br/>
                        <strong class="rec-email-mascarado">${escapar(emailMascarado)}</strong>
                    </p>

                    <p class="rec-instrucao-link">
                        Clique no link para continuar e redefinir sua senha.
                    </p>

                    <div class="rec-aviso-expiracao">
                        ${SVG_ICONE_RELOGIO}
                        <div>
                            <strong class="rec-exp-titulo">O link de confirmação é válido por 30 minutos</strong>
                            <span class="rec-exp-desc">Se o link expirar, você pode solicitar um novo link.</span>
                        </div>
                    </div>

                    ${
                        ehVerifique
                            ? `
                        <button type="button" class="rec-btn-primario" id="rec-btn-reenviar">
                            Reenviar e-mail
                        </button>
                        <button type="button" class="rec-link-login" id="rec-ir-login">
                            Ir para login
                        </button>
                    `
                            : `
                        <button type="button" class="rec-btn-primario" id="rec-voltar-login">
                            Voltar para login
                        </button>
                    `
                    }
                </div>
            </div>
        `;

        container.innerHTML = `
            <style>
                .pagina-recuperar-senha {
                    min-height: 100vh;
                    width: 100%;
                    background: #1447b8;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 1.5rem;
                    box-sizing: border-box;
                    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                }
                .rec-card-principal {
                    width: 100%;
                    max-width: 1120px;
                    min-height: 620px;
                    background: #ffffff;
                    display: grid;
                    grid-template-columns: 42% 58%;
                    box-shadow: 0 24px 60px rgba(8, 28, 78, 0.32);
                    overflow: hidden;
                }
                .rec-painel-esq {
                    position: relative;
                    background: linear-gradient(155deg, #1d56d8 0%, #103ea8 58%, #0c2f82 100%);
                    color: #ffffff;
                    padding: 1.8rem 2rem;
                    display: flex;
                    flex-direction: column;
                    justify-content: space-between;
                    overflow: hidden;
                }
                .rec-painel-esq::after {
                    content: "";
                    position: absolute;
                    top: -60px;
                    right: -95px;
                    width: 290px;
                    height: 520px;
                    background: radial-gradient(circle at 30% 45%, rgba(56, 132, 255, 0.55), rgba(20, 74, 196, 0.15) 70%);
                    border-radius: 50%;
                    pointer-events: none;
                }
                .rec-painel-esq-conteudo {
                    position: relative;
                    z-index: 2;
                }
                .rec-logo {
                    display: inline-flex;
                    align-items: center;
                    gap: 0.55rem;
                    font-size: 1.12rem;
                    font-weight: 700;
                    color: #ffffff;
                    letter-spacing: -0.01em;
                    margin-bottom: 1.35rem;
                }
                .rec-esq-titulo {
                    margin: 0 0 0.65rem;
                    font-size: 1.9rem;
                    line-height: 1.12;
                    font-weight: 800;
                    color: #ffffff;
                }
                .rec-esq-sub {
                    margin: 0 0 1.2rem;
                    font-size: 0.76rem;
                    line-height: 1.48;
                    color: rgba(255, 255, 255, 0.88);
                    max-width: 280px;
                }
                .rec-beneficios {
                    list-style: none;
                    margin: 0 0 1rem;
                    padding: 0;
                    display: flex;
                    flex-direction: column;
                    gap: 0.75rem;
                }
                .rec-beneficios li {
                    display: flex;
                    align-items: center;
                    gap: 0.65rem;
                    font-size: 0.73rem;
                    line-height: 1.32;
                    color: rgba(255, 255, 255, 0.92);
                }
                .rec-ben-icone {
                    width: 28px;
                    height: 28px;
                    border-radius: 50%;
                    background: rgba(255, 255, 255, 0.16);
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 0.82rem;
                    flex-shrink: 0;
                }
                .rec-selo-caligrafico {
                    font-family: "Segoe Script", "Comic Sans MS", cursive;
                    font-size: 0.85rem;
                    line-height: 1.22;
                    color: rgba(255, 255, 255, 0.95);
                    transform: rotate(-4deg);
                    margin-top: 0.35rem;
                }
                .rec-cena-notebook {
                    position: relative;
                    z-index: 2;
                    margin-top: 0.85rem;
                    background: rgba(255, 255, 255, 0.96);
                    border-radius: 10px;
                    padding: 0.65rem 0.75rem 0.7rem;
                    color: #0f172a;
                    box-shadow: 0 12px 26px rgba(7, 22, 62, 0.28);
                }
                .rec-nota-flutuante {
                    position: absolute;
                    top: -64px;
                    right: 6px;
                    background: rgba(255, 255, 255, 0.96);
                    color: #163a8a;
                    font-family: "Segoe Script", "Comic Sans MS", cursive;
                    font-size: 0.7rem;
                    line-height: 1.18;
                    padding: 0.42rem 0.6rem;
                    border-radius: 8px;
                    transform: rotate(6deg);
                    box-shadow: 0 6px 14px rgba(10, 30, 80, 0.22);
                    z-index: 3;
                }
                .rec-svg-notebook {
                    display: block;
                    width: 100%;
                    height: auto;
                    max-height: 155px;
                    border-radius: 6px;
                }
                .rec-card-senha-rodape {
                    margin-top: 0.55rem;
                    padding-top: 0.45rem;
                    border-top: 1px solid #e2e8f0;
                }
                .rec-card-senha-linha {
                    display: flex;
                    align-items: center;
                    gap: 0.55rem;
                }
                .rec-card-cadeado-mini {
                    width: 34px;
                    height: 36px;
                    border-radius: 6px;
                    background: #2563eb;
                    color: #ffffff;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 0.95rem;
                    flex-shrink: 0;
                }
                .rec-card-campo-mini {
                    flex: 1;
                    background: #ffffff;
                    border: 1px solid #cbd5e1;
                    border-radius: 6px;
                    padding: 0.35rem 0.55rem;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                }
                .rec-card-dots {
                    color: #1d4ed8;
                    font-size: 0.8rem;
                    letter-spacing: 0.14em;
                    font-weight: 700;
                }
                .rec-card-refresh {
                    width: 22px;
                    height: 22px;
                    border-radius: 50%;
                    background: #2563eb;
                    color: #ffffff;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 0.8rem;
                    font-weight: 700;
                }
                .rec-card-legenda {
                    margin-top: 0.35rem;
                    font-size: 0.6rem;
                    font-weight: 700;
                    letter-spacing: 0.08em;
                    color: #64748b;
                }
                .rec-foto-overlay {
                    position: relative;
                    z-index: 2;
                    margin-top: 1rem;
                    background: linear-gradient(135deg, rgba(226, 232, 240, 0.25), rgba(148, 163, 184, 0.2));
                    border: 1px solid rgba(255, 255, 255, 0.22);
                    border-radius: 10px;
                    padding: 0.85rem 1rem;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 0.75rem;
                }
                .rec-foto-badge {
                    font-size: 0.64rem;
                    font-weight: 700;
                    letter-spacing: 0.06em;
                    line-height: 1.3;
                    color: rgba(255, 255, 255, 0.85);
                }
                .rec-retrato-ilustrativo {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                }
                .rec-retrato-cabeca {
                    width: 26px;
                    height: 26px;
                    border-radius: 50%;
                    background: #fde68a;
                    border: 2px solid #ffffff;
                }
                .rec-retrato-blazer {
                    width: 44px;
                    height: 22px;
                    background: #1e293b;
                    border-radius: 10px 10px 4px 4px;
                    margin-top: 2px;
                }
                .rec-painel-dir {
                    background: #f8fafc;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 2.5rem 3rem;
                }
                .rec-box-form {
                    width: 100%;
                    max-width: 420px;
                }
                .rec-box-confirmacao {
                    width: 100%;
                    max-width: 440px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    text-align: center;
                }
                .rec-icone-envelope {
                    margin-bottom: 1rem;
                }
                .rec-titulo-dir {
                    margin: 0 0 0.5rem;
                    font-size: 2rem;
                    font-weight: 700;
                    color: #0f172a;
                    letter-spacing: -0.02em;
                }
                .rec-titulo-dir.rec-centro {
                    font-size: 1.85rem;
                }
                .rec-sub-dir {
                    margin: 0 0 1.75rem;
                    font-size: 0.9rem;
                    line-height: 1.5;
                    color: #64748b;
                }
                .rec-label {
                    display: block;
                    font-size: 0.84rem;
                    font-weight: 600;
                    color: #334155;
                    margin-bottom: 0.45rem;
                }
                .rec-campo-wrap {
                    position: relative;
                    display: flex;
                    align-items: center;
                    background: #ffffff;
                    border: 1px solid #cbd5e1;
                    border-radius: 6px;
                    margin-bottom: 1.1rem;
                    transition: border-color 0.15s ease, box-shadow 0.15s ease;
                }
                .rec-campo-wrap:focus-within {
                    border-color: #1d4ed8;
                    box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.12);
                }
                .rec-campo-wrap.tem-erro {
                    border-color: #dc2626;
                }
                .rec-input-icone {
                    padding-left: 0.85rem;
                    color: #94a3b8;
                    font-size: 0.95rem;
                    user-select: none;
                }
                .rec-input {
                    width: 100%;
                    border: none;
                    background: transparent;
                    padding: 0.72rem 0.8rem;
                    font-size: 0.92rem;
                    color: #0f172a;
                    outline: none;
                }
                .rec-erro-msg {
                    color: #dc2626;
                    font-size: 0.78rem;
                    margin: -0.75rem 0 0.95rem;
                }
                .rec-texto-envio {
                    margin: 0.25rem 0 0.55rem;
                    font-size: 0.88rem;
                    line-height: 1.55;
                    color: #64748b;
                }
                .rec-email-mascarado {
                    color: #0f172a;
                    font-weight: 700;
                }
                .rec-instrucao-link {
                    margin: 0 0 1.25rem;
                    font-size: 0.82rem;
                    color: #64748b;
                }
                .rec-aviso-expiracao {
                    width: 100%;
                    box-sizing: border-box;
                    background: #f1f5f9;
                    border-radius: 8px;
                    padding: 0.85rem 1rem;
                    display: flex;
                    align-items: center;
                    gap: 0.75rem;
                    text-align: left;
                    margin-bottom: 1.35rem;
                }
                .rec-relogio-icone {
                    width: 30px;
                    height: 30px;
                    border-radius: 50%;
                    background: #dbeafe;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                }
                .rec-exp-titulo {
                    display: block;
                    font-size: 0.8rem;
                    font-weight: 700;
                    color: #1e293b;
                }
                .rec-exp-desc {
                    display: block;
                    font-size: 0.74rem;
                    color: #64748b;
                    margin-top: 0.1rem;
                }
                .rec-btn-primario {
                    width: 100%;
                    background: #1a47b8;
                    color: #ffffff;
                    border: none;
                    border-radius: 6px;
                    padding: 0.82rem 1.2rem;
                    font-size: 0.92rem;
                    font-weight: 600;
                    cursor: pointer;
                    transition: background 0.15s ease;
                }
                .rec-btn-primario:hover {
                    background: #143894;
                }
                .rec-link-login {
                    margin-top: 1.1rem;
                    background: none;
                    border: none;
                    color: #1a47b8;
                    font-size: 0.86rem;
                    font-weight: 600;
                    cursor: pointer;
                    padding: 0.25rem 0.5rem;
                }
                .rec-link-login:hover {
                    text-decoration: underline;
                }
                @media (max-width: 900px) {
                    .rec-card-principal {
                        grid-template-columns: 1fr;
                    }
                    .rec-painel-dir {
                        padding: 2rem 1.5rem;
                    }
                }
            </style>

            <div class="rec-card-principal">
                ${painelEsquerdoHtml}
                ${painelDireitoHtml}
            </div>
        `;

        if (ehEtapaForm) {
            const form = container.querySelector('#rec-form');
            const inputEmail = container.querySelector('#rec-email');

            form.addEventListener('submit', (e) => {
                e.preventDefault();
                const valor = inputEmail.value.trim();
                const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor);

                if (!valor || !emailValido) {
                    emailDigitado = valor;
                    erroEmail = 'Informe um endereço de e-mail válido.';
                    renderizar();
                    container.querySelector('#rec-email')?.focus();
                    return;
                }

                erroEmail = '';
                emailDigitado = valor;
                emailMascarado = mascararEmail(valor);
                etapa = 'verifique';
                renderizar();
            });
        } else if (ehVerifique) {
            container.querySelector('#rec-btn-reenviar')?.addEventListener('click', () => {
                etapa = 'reenviado';
                renderizar();
            });
            container.querySelector('#rec-ir-login')?.addEventListener('click', irParaLogin);
        } else {
            container.querySelector('#rec-voltar-login')?.addEventListener('click', irParaLogin);
        }
    }

    renderizar();
    return container;
}