const ARQUIVOS_BANNER = {
    etapaEmail: ['banner-esqueci-senha.png', 'banner-esqueci-senha.png.png'],
    etapaConfirmacao: ['banner-confirmacao-senha.png', 'banner-confirmacao-senha.png.png']
};

function montarCandidatosImagem(listaNomes, imagemCustomizada) {
    const candidatos = [];
    if (imagemCustomizada) candidatos.push(imagemCustomizada);

    const nomes = Array.isArray(listaNomes) ? listaNomes : [listaNomes];
    nomes.forEach((nome) => {
        if (!nome) return;
        candidatos.push(`/assets/${nome}`);
        candidatos.push(`/src/assets/${nome}`);
    });

    return [...new Set(candidatos)];
}

function aplicarImagemComTentativas(imgEl, candidatos, altTexto) {
    if (!imgEl) return;
    imgEl.alt = altTexto || 'Banner Conecta Talent';

    let indice = 0;
    const tentarProximo = () => {
        if (indice >= candidatos.length) return;
        imgEl.src = candidatos[indice++];
    };

    imgEl.onerror = tentarProximo;
    tentarProximo();
}

export function renderRecuperarSenha(callbacks = {}) {
    const host = document.createElement('div');
    host.className = 'rec-host';

    let etapa = 'email'; // 'email' | 'enviado'
    let emailInformado = '';
    let mensagemErro = '';
    let enviando = false;

    const iconeEmail = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="2" y="4" width="20" height="16" rx="2"></rect>
            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path>
        </svg>
    `;

    const iconeSucesso = `
        <svg width="64" height="54" viewBox="0 0 72 58" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <rect x="10" y="6" width="44" height="36" rx="5" fill="#93C5FD"/>
            <path d="M14 14H48" stroke="#1D4ED8" stroke-width="2.5" stroke-linecap="round"/>
            <path d="M14 21H40" stroke="#1D4ED8" stroke-width="2.5" stroke-linecap="round"/>
            <path d="M6 20L32 37L58 20V46C58 49.3137 55.3137 52 52 52H12C8.68629 52 6 49.3137 6 46V20Z" fill="#2563EB"/>
            <path d="M6 20L32 35L58 20" fill="#3B82F6"/>
            <circle cx="53" cy="41" r="11" fill="#1D4ED8" stroke="#FFFFFF" stroke-width="3"/>
            <path d="M48.5 41.2L51.5 44.2L57.8 37.8" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
    `;

    function renderizar() {
        const ehEnviado = etapa === 'enviado';

        host.innerHTML = `
            <style>
                html, body, #app {
                    width: 100% !important;
                    max-width: none !important;
                    min-height: 100dvh;
                    margin: 0 !important;
                    padding: 0 !important;
                    background: #f8fafc !important;
                    overflow-x: hidden;
                }

                .rec-host {
                    width: 100vw;
                    min-height: 100dvh;
                    margin: 0;
                    padding: 0;
                    background: #f8fafc;
                    box-sizing: border-box;
                    font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                }

                .rec-wrapper {
                    width: 100%;
                    min-height: 100dvh;
                    background: #f8fafc;
                    display: flex;
                    align-items: stretch;
                    justify-content: stretch;
                    padding: 0;
                    margin: 0;
                    box-sizing: border-box;
                }

              .rec-card-principal {
               width: 100%;
              min-height: 100dvh;
              background: #f8fafc;
              display: grid;
             grid-template-columns: clamp(460px, 84dvh, 52%) 1fr;
             align-items: stretch;
             overflow: hidden;
           }
             
           .rec-card-principal[data-etapa="enviado"] {
           grid-template-columns: clamp(380px, 68dvh, 46%) 1fr;
}
                .rec-painel-esq {
                 position: relative;
                 width: 100%;
                 height: 100dvh;
                margin: 0;
                padding: 0;
                overflow: hidden;
                background: #103ea8;
                display: flex;
                align-items: flex-start;
                justify-content: flex-start;
}

               .rec-banner-img {
                display: block;
                 width: 100%;
                height: 100%;
                object-fit: cover;
                object-position: left top;
                image-rendering: -webkit-optimize-contrast;
                backface-visibility: hidden;
                transform: translateZ(0);
}

                .rec-painel-dir {
                    background: #f8fafc;
                    width: 100%;
                    min-height: 100dvh;
                    padding: clamp(32px, 5vw, 80px) clamp(32px, 6vw, 110px);
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                    box-sizing: border-box;
                }

                .rec-conteudo-form {
                    width: 100%;
                    max-width: clamp(380px, 34vw, 560px);
                    margin: 0 auto;
                }

                .rec-titulo {
                    margin: 0 0 10px 0;
                    font-size: clamp(30px, 2.6vw, 42px);
                    line-height: 1.18;
                    font-weight: 800;
                    color: #0f172a;
                    letter-spacing: -0.02em;
                }

                .rec-subtitulo {
                    margin: 0 0 28px 0;
                    font-size: clamp(14px, 1.05vw, 16px);
                    line-height: 1.55;
                    color: #64748b;
                }

                .rec-campo {
                    margin-bottom: 20px;
                }

                .rec-label {
                    display: block;
                    margin-bottom: 8px;
                    font-size: clamp(13px, 0.95vw, 14px);
                    font-weight: 600;
                    color: #334155;
                }

                .rec-input-box {
                    display: flex;
                    align-items: center;
                    width: 100%;
                    height: clamp(46px, 3.2vw, 54px);
                    background: #ffffff;
                    border: 1px solid #cbd5e1;
                    border-radius: 6px;
                    padding: 0 14px;
                    box-sizing: border-box;
                    transition: border-color 0.2s, box-shadow 0.2s;
                }

                .rec-input-box:focus-within {
                    border-color: #1d4ed8;
                    box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.14);
                }

                .rec-icone-esq {
                    display: inline-flex;
                    align-items: center;
                    color: #64748b;
                    margin-right: 10px;
                    flex-shrink: 0;
                }

                .rec-input {
                    flex: 1;
                    width: 100%;
                    min-width: 0;
                    border: none;
                    outline: none;
                    background: transparent;
                    font-size: clamp(14px, 1vw, 15px);
                    color: #0f172a;
                }

                .rec-erro {
                    background: #fef2f2;
                    border: 1px solid #fecaca;
                    color: #b91c1c;
                    font-size: 13px;
                    padding: 10px 12px;
                    border-radius: 6px;
                    margin-bottom: 16px;
                }

                .rec-btn-primario {
                    width: 100%;
                    height: clamp(46px, 3.2vw, 54px);
                    border: none;
                    border-radius: 6px;
                    background: #14369d;
                    color: #ffffff;
                    font-size: clamp(14px, 1.05vw, 16px);
                    font-weight: 600;
                    cursor: pointer;
                    transition: background 0.2s;
                }

                .rec-btn-primario:hover:not(:disabled) {
                    background: #0f297a;
                }

                .rec-btn-primario:disabled {
                    opacity: 0.65;
                    cursor: not-allowed;
                }

                .rec-acoes-extra {
                    margin-top: 20px;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 12px;
                    flex-wrap: wrap;
                }

                .rec-link-acao {
                    background: none;
                    border: none;
                    padding: 0;
                    color: #1e293b;
                    font-size: 13px;
                    font-weight: 600;
                    cursor: pointer;
                }

                .rec-link-acao:hover {
                    color: #1d4ed8;
                    text-decoration: underline;
                }

                .rec-enviado-box {
                    text-align: center;
                    width: 100%;
                    max-width: 480px;
                    margin: 0 auto;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                }

                .rec-enviado-icone {
                    margin-bottom: 16px;
                }

                @media (max-width: 960px) {
                    .rec-card-principal {
                        grid-template-columns: 1fr;
                        min-height: 100dvh;
                    }

                    .rec-painel-esq {
                        height: 36dvh;
                        min-height: 260px;
                    }

                    .rec-painel-dir {
                        min-height: 64dvh;
                        padding: 28px 20px;
                    }

                    .rec-conteudo-form {
                        max-width: 100%;
                    }
                }
            </style>

            <div class="rec-wrapper">
                <div class="rec-card-principal" data-etapa="${etapa}">
                    <div class="rec-painel-esq">
                        <img class="rec-banner-img" data-rec-banner alt="Banner Conecta Talent" />
                    </div>

                    <div class="rec-painel-dir">
                        ${!ehEnviado ? `
                            <form class="rec-conteudo-form" data-rec-form novalidate>
                                <h1 class="rec-titulo">Esqueci minha senha</h1>
                                <p class="rec-subtitulo">Informe o seu e-mail cadastrado para receber as instruções de recuperação de senha.</p>

                                ${mensagemErro ? `<div class="rec-erro" role="alert">${mensagemErro}</div>` : ''}

                                <div class="rec-campo">
                                    <label class="rec-label" for="rec-email">E-mail</label>
                                    <div class="rec-input-box">
                                        <span class="rec-icone-esq">${iconeEmail}</span>
                                        <input
                                            id="rec-email"
                                            class="rec-input"
                                            type="email"
                                            placeholder="seu.email@empresa.com"
                                            value="${emailInformado.replace(/"/g, '&quot;')}"
                                            autocomplete="email"
                                            required
                                        />
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    class="rec-btn-primario"
                                    ${enviando ? 'disabled' : ''}
                                >${enviando ? 'Enviando...' : 'Redefinir senha'}</button>

                                <div class="rec-acoes-extra">
                                    <button type="button" class="rec-link-acao" data-voltar-login>Voltar para o login</button>
                                    <button type="button" class="rec-link-acao" data-ir-redefinir>Já tenho código / redefinir</button>
                                </div>
                            </form>
                        ` : `
                            <div class="rec-enviado-box">
                                <div class="rec-enviado-icone">${iconeSucesso}</div>
                                <h1 class="rec-titulo">Verifique seu e-mail</h1>
                                <p class="rec-subtitulo">
                                    Enviamos as instruções de recuperação de senha para <strong>${emailInformado}</strong>.
                                </p>
                                <button
                                    type="button"
                                    class="rec-btn-primario"
                                    data-ir-redefinir
                                >Continuar para redefinir senha</button>

                                <div class="rec-acoes-extra" style="justify-content: center; width: 100%;">
                                    <button type="button" class="rec-link-acao" data-reenviar-email>Usar outro e-mail</button>
                                </div>
                            </div>
                        `}
                    </div>
                </div>
            </div>
        `;

        const imgEl = host.querySelector('[data-rec-banner]');
        const imagemCustom = !ehEnviado
            ? callbacks?.imagens?.etapaEmail
            : callbacks?.imagens?.etapaConfirmacao;
        const listaArquivos = !ehEnviado
            ? ARQUIVOS_BANNER.etapaEmail
            : ARQUIVOS_BANNER.etapaConfirmacao;

        aplicarImagemComTentativas(
            imgEl,
            montarCandidatosImagem(listaArquivos, imagemCustom),
            !ehEnviado ? 'Esqueci minha senha - Conecta Talent' : 'Confirmação de recuperação - Conecta Talent'
        );

        host.querySelector('[data-voltar-login]')?.addEventListener('click', () => {
            if (typeof callbacks?.onVoltarLogin === 'function') {
                callbacks.onVoltarLogin();
            } else {
                window.location.hash = '#login';
            }
        });

        host.querySelectorAll('[data-ir-redefinir]').forEach((btn) => {
            btn.addEventListener('click', () => {
                if (typeof callbacks?.onIrParaRedefinir === 'function') {
                    callbacks.onIrParaRedefinir(emailInformado);
                } else {
                    window.location.hash = '#/redefinir-senha';
                }
            });
        });

        host.querySelector('[data-reenviar-email]')?.addEventListener('click', () => {
            etapa = 'email';
            mensagemErro = '';
            renderizar();
        });

        if (!ehEnviado) {
            const form = host.querySelector('[data-rec-form]');
            const inputEmail = host.querySelector('#rec-email');

            form?.addEventListener('submit', async (evento) => {
                evento.preventDefault();
                mensagemErro = '';

                const valor = (inputEmail?.value || '').trim();
                const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor);

                if (!valor || !emailValido) {
                    mensagemErro = 'Por favor, informe um endereço de e-mail válido.';
                    renderizar();
                    return;
                }

                emailInformado = valor;
                enviando = true;
                renderizar();

                try {
                    if (typeof callbacks?.onEnviarSolicitacao === 'function') {
                        await callbacks.onEnviarSolicitacao(valor);
                    }
                    etapa = 'enviado';
                } catch (err) {
                    mensagemErro = err?.message || 'Não foi possível enviar as instruções agora.';
                } finally {
                    enviando = false;
                    renderizar();
                }
            });
        }
    }

    renderizar();
    return host;
}