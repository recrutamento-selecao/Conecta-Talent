const ARQUIVOS_BANNER = {
    etapaEmail: ['banner-esqueci-senha.png'],
    etapaConfirmacao: ['banner-confirmacao-senha.png']
};

function gerarCandidatosDeImagem(nomesArquivos) {
    const listaNomes = Array.isArray(nomesArquivos) ? nomesArquivos : [nomesArquivos];
    const candidatos = [];

    for (const nome of listaNomes) {
        candidatos.push(
            `/assets/${nome}`,
            `./assets/${nome}`,
            `../assets/${nome}`,
            `../../assets/${nome}`,
            `/src/assets/${nome}`,
            `./src/assets/${nome}`,
            `../src/assets/${nome}`,
            `../../src/assets/${nome}`
        );

        try {
            candidatos.push(new URL(`../../assets/${nome}`, import.meta.url).href);
            candidatos.push(new URL(`../assets/${nome}`, import.meta.url).href);
        } catch {
            // Ignora se import.meta.url não suportar URL relativa
        }
    }

    return [...new Set(candidatos)];
}

export const IMAGENS_RECUPERAR_SENHA = {
    etapaEmail: gerarCandidatosDeImagem(ARQUIVOS_BANNER.etapaEmail)[0],
    etapaConfirmacao: gerarCandidatosDeImagem(ARQUIVOS_BANNER.etapaConfirmacao)[0]
};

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

function aplicarImagemComTentativas(imgElement, candidatos, onEsgotou) {
    if (!imgElement || !Array.isArray(candidatos) || candidatos.length === 0) {
        if (typeof onEsgotou === 'function') onEsgotou();
        return;
    }

    let indice = 0;

    function tentarProximo() {
        if (indice >= candidatos.length) {
            if (typeof onEsgotou === 'function') onEsgotou();
            return;
        }
        const proximoSrc = candidatos[indice];
        indice += 1;
        imgElement.src = proximoSrc;
    }

    imgElement.addEventListener('error', tentarProximo);
    tentarProximo();
}

export function renderRecuperarSenha(callbacks = {}) {
    const container = document.createElement('section');
    container.className = 'pagina-recuperar-senha';

    const candidatosEmail = callbacks.imagens?.etapaEmail
        ? [callbacks.imagens.etapaEmail, ...gerarCandidatosDeImagem(ARQUIVOS_BANNER.etapaEmail)]
        : gerarCandidatosDeImagem(ARQUIVOS_BANNER.etapaEmail);

    const candidatosConfirmacao = callbacks.imagens?.etapaConfirmacao
        ? [callbacks.imagens.etapaConfirmacao, ...gerarCandidatosDeImagem(ARQUIVOS_BANNER.etapaConfirmacao)]
        : gerarCandidatosDeImagem(ARQUIVOS_BANNER.etapaConfirmacao);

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
        const altImagemAtual = ehEtapaForm
            ? 'Seu acesso é importante — Conecta Talent'
            : 'Encontre os talentos certos para sua empresa — Conecta Talent';

        const painelEsquerdoHtml = `
            <aside class="rec-painel-esq" id="rec-painel-esq">
                <img
                    alt="${escapar(altImagemAtual)}"
                    class="rec-banner-img"
                    id="rec-banner-img"
                />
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
                background: #f8fafc;
                display: grid;
                grid-template-columns: 44% 56%;
                align-items: stretch;
                box-shadow: 0 24px 60px rgba(8, 28, 78, 0.32);
                overflow: hidden;
               }
               
               .rec-painel-esq {
                position: relative;
                background: #f8fafc;
                width: 100%;
                height: 100%;
                align-self: stretch;
               overflow: hidden;
               }

                .rec-banner-img {
                display: block;
                width: 100%;
                height: 100%;
                object-fit: cover;
                object-position: center top;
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
                    .rec-painel-esq {
                        min-height: 360px;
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

        const bannerImg = container.querySelector('#rec-banner-img');
        const candidatosAtuais = ehEtapaForm ? candidatosEmail : candidatosConfirmacao;
        aplicarImagemComTentativas(bannerImg, candidatosAtuais);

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