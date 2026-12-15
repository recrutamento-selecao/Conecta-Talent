const ARQUIVOS_BANNER_REDEFINICAO = {
    etapaForm: ['banner-redefinir-senha.png', 'banner-confirmacao-senha.png', 'banner-confirmacao-senha.png.png'],
    etapaSucesso: ['banner-senha-redefinida.png', 'banner-confirmacao-senha.png', 'banner-confirmacao-senha.png.png']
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

export function renderRedefinirSenha(container, callbacks = {}) {
    if (!container) return;

    let etapaAtual = 'form'; // 'form' | 'sucesso'
    let erroMensagem = '';
    let enviando = false;

    const iconeOlhoAberto = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
            <circle cx="12" cy="12" r="3"></circle>
        </svg>
    `;

    const iconeOlhoFechado = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"></path>
            <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"></path>
            <line x1="1" y1="1" x2="23" y2="23"></line>
        </svg>
    `;

    const iconeCadeado = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
        </svg>
    `;

    const iconeEmailSucesso = `
        <svg width="68" height="56" viewBox="0 0 72 58" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <rect x="10" y="6" width="44" height="36" rx="5" fill="#93C5FD"/>
            <path d="M14 14H48" stroke="#1D4ED8" stroke-width="2.5" stroke-linecap="round"/>
            <path d="M14 21H40" stroke="#1D4ED8" stroke-width="2.5" stroke-linecap="round"/>
            <path d="M6 20L32 37L58 20V46C58 49.3137 55.3137 52 52 52H12C8.68629 52 6 49.3137 6 46V20Z" fill="#2563EB"/>
            <path d="M6 20L32 35L58 20" fill="#3B82F6"/>
            <circle cx="53" cy="41" r="11" fill="#1D4ED8" stroke="#FFFFFF" stroke-width="3"/>
            <path d="M48.5 41.2L51.5 44.2L57.8 37.8" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
    `;

    function validarSenha(senha) {
        return {
            tamanho: senha.length >= 8,
            letra: /[A-Za-zÀ-ÿ]/.test(senha),
            numero: /\d/.test(senha),
            especial: /[^A-Za-z0-9À-ÿ]/.test(senha)
        };
    }

    function renderizar() {
        const ehSucesso = etapaAtual === 'sucesso';

        container.innerHTML = `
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

                .redef-wrapper {
                    min-height: 100dvh;
                    width: 100%;
                    background: #f8fafc;
                    display: flex;
                    align-items: stretch;
                    justify-content: stretch;
                    padding: 0;
                    margin: 0;
                    box-sizing: border-box;
                    font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                }

                .redef-card {
                    width: 100%;
                    min-height: 100dvh;
                    background: #f8fafc;
                    display: grid;
                    grid-template-columns: clamp(380px, 68dvh, 46%) 1fr;
                    align-items: stretch;
                    box-shadow: none;
                    border-radius: 0;
                    overflow: hidden;
                }

                .redef-painel-esq {
                    position: relative;
                    background: #f8fafc;
                    width: 100%;
                    height: 100dvh;
                    margin: 0;
                    padding: 0;
                    align-self: stretch;
                    overflow: hidden;
                }

                .redef-banner-img {
                    display: block;
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    object-position: top center;
                    border-radius: 0;
                    image-rendering: -webkit-optimize-contrast;
                    backface-visibility: hidden;
                    transform: translateZ(0);
                }

                .redef-painel-dir {
                    background: #f8fafc;
                    width: 100%;
                    min-height: 100dvh;
                    padding: clamp(32px, 5vw, 80px) clamp(32px, 6vw, 110px);
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                    box-sizing: border-box;
                }

                .redef-conteudo-form {
                    width: 100%;
                    max-width: clamp(380px, 34vw, 560px);
                    margin: 0 auto;
                }

                .redef-titulo {
                    margin: 0 0 8px 0;
                    font-size: clamp(28px, 2.5vw, 38px);
                    line-height: 1.2;
                    font-weight: 800;
                    color: #0f172a;
                    letter-spacing: -0.02em;
                }

                .redef-subtitulo {
                    margin: 0 0 26px 0;
                    font-size: clamp(14px, 1.05vw, 15px);
                    line-height: 1.5;
                    color: #64748b;
                }

                .redef-campo {
                    margin-bottom: 18px;
                }

                .redef-label {
                    display: block;
                    margin-bottom: 7px;
                    font-size: clamp(13px, 0.95vw, 14px);
                    font-weight: 600;
                    color: #334155;
                }

                .redef-input-box {
                    position: relative;
                    display: flex;
                    align-items: center;
                    background: #ffffff;
                    border: 1px solid #cbd5e1;
                    border-radius: 6px;
                    height: clamp(44px, 3vw, 50px);
                    padding: 0 12px;
                    box-sizing: border-box;
                    transition: border-color 0.2s, box-shadow 0.2s;
                }

                .redef-input-box:focus-within {
                    border-color: #1d4ed8;
                    box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.14);
                }

                .redef-icone-esq {
                    color: #64748b;
                    display: inline-flex;
                    align-items: center;
                    margin-right: 10px;
                    flex-shrink: 0;
                }

                .redef-input {
                    flex: 1;
                    border: none;
                    outline: none;
                    background: transparent;
                    font-size: clamp(14px, 1vw, 15px);
                    color: #0f172a;
                    width: 100%;
                    min-width: 0;
                }

                .redef-btn-olho {
                    border: none;
                    background: transparent;
                    color: #64748b;
                    cursor: pointer;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    padding: 4px;
                    margin-left: 6px;
                    border-radius: 4px;
                }

                .redef-btn-olho:hover {
                    color: #0f172a;
                    background: #f1f5f9;
                }

                .redef-requisitos {
                    background: #eef2ff;
                    border-radius: 8px;
                    padding: 14px 16px;
                    margin-bottom: 22px;
                    font-size: clamp(12px, 0.9vw, 13px);
                    color: #475569;
                }

                .redef-req-titulo {
                    font-weight: 700;
                    color: #1e293b;
                    margin-bottom: 6px;
                }

                .redef-req-lista {
                    list-style: none;
                    margin: 0;
                    padding: 0;
                    display: grid;
                    gap: 4px;
                }

                .redef-req-item {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    color: #64748b;
                }

                .redef-req-item.ok {
                    color: #1d4ed8;
                    font-weight: 500;
                }

                .redef-erro {
                    background: #fef2f2;
                    border: 1px solid #fecaca;
                    color: #b91c1c;
                    font-size: 13px;
                    padding: 10px 12px;
                    border-radius: 6px;
                    margin-bottom: 16px;
                }

                .redef-btn-primario {
                    width: 100%;
                    height: clamp(44px, 3vw, 50px);
                    border: none;
                    border-radius: 6px;
                    background: #14369d;
                    color: #ffffff;
                    font-size: clamp(14px, 1.05vw, 15px);
                    font-weight: 600;
                    cursor: pointer;
                    transition: background 0.2s;
                }

                .redef-btn-primario:hover:not(:disabled) {
                    background: #0f297a;
                }

                .redef-btn-primario:disabled {
                    opacity: 0.65;
                    cursor: not-allowed;
                }

                .redef-rodape-link {
                    margin-top: 22px;
                    text-align: center;
                }

                .redef-link-login {
                    background: none;
                    border: none;
                    color: #1e293b;
                    font-size: 13px;
                    font-weight: 600;
                    cursor: pointer;
                    text-decoration: none;
                }

                .redef-link-login:hover {
                    text-decoration: underline;
                    color: #1d4ed8;
                }

                .redef-sucesso-box {
                    text-align: center;
                    max-width: 460px;
                    margin: 0 auto;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                }

                .redef-sucesso-icone {
                    margin-bottom: 18px;
                }

                .redef-sucesso-titulo {
                    margin: 0 0 10px 0;
                    font-size: clamp(26px, 2.3vw, 34px);
                    font-weight: 800;
                    color: #0f172a;
                    letter-spacing: -0.02em;
                }

                .redef-sucesso-texto {
                    margin: 0 0 28px 0;
                    font-size: clamp(14px, 1vw, 15px);
                    line-height: 1.55;
                    color: #64748b;
                    max-width: 380px;
                }

                .redef-btn-sucesso {
                    min-width: 260px;
                    width: auto;
                    padding: 0 28px;
                }

                @media (max-width: 960px) {
                    .redef-card {
                        grid-template-columns: 1fr;
                        min-height: 100dvh;
                    }

                    .redef-painel-esq {
                        height: 36dvh;
                        min-height: 260px;
                    }

                    .redef-painel-dir {
                        min-height: 64dvh;
                        padding: 32px 24px;
                    }

                    .redef-conteudo-form {
                        max-width: 100%;
                    }
                }
            </style>

            <div class="redef-wrapper">
                <div class="redef-card">
                    <div class="redef-painel-esq">
                        <img class="redef-banner-img" data-redef-banner alt="Banner Conecta Talent" />
                    </div>

                    <div class="redef-painel-dir">
                        ${!ehSucesso ? `
                            <form class="redef-conteudo-form" data-redef-form novalidate>
                                <h1 class="redef-titulo">Redefina sua senha</h1>
                                <p class="redef-subtitulo">Crie uma nova senha para recuperar o acesso à sua conta.</p>

                                ${erroMensagem ? `<div class="redef-erro" role="alert">${erroMensagem}</div>` : ''}

                                <div class="redef-campo">
                                    <label class="redef-label" for="redef-nova-senha">Nova senha</label>
                                    <div class="redef-input-box">
                                        <span class="redef-icone-esq">${iconeCadeado}</span>
                                        <input
                                            id="redef-nova-senha"
                                            class="redef-input"
                                            type="password"
                                            placeholder="••••••••••••"
                                            autocomplete="new-password"
                                        />
                                        <button
                                            type="button"
                                            class="redef-btn-olho"
                                            data-toggle-senha="redef-nova-senha"
                                            aria-label="Mostrar ou ocultar nova senha"
                                        >${iconeOlhoFechado}</button>
                                    </div>
                                </div>

                                <div class="redef-campo">
                                    <label class="redef-label" for="redef-confirmar-senha">Confirmar nova senha</label>
                                    <div class="redef-input-box">
                                        <span class="redef-icone-esq">${iconeCadeado}</span>
                                        <input
                                            id="redef-confirmar-senha"
                                            class="redef-input"
                                            type="password"
                                            placeholder="••••••••••••"
                                            autocomplete="new-password"
                                        />
                                        <button
                                            type="button"
                                            class="redef-btn-olho"
                                            data-toggle-senha="redef-confirmar-senha"
                                            aria-label="Mostrar ou ocultar confirmação de senha"
                                        >${iconeOlhoFechado}</button>
                                    </div>
                                </div>

                                <div class="redef-requisitos">
                                    <div class="redef-req-titulo">Sua senha deve conter:</div>
                                    <ul class="redef-req-lista">
                                        <li class="redef-req-item" data-req="tamanho">✓ Mínimo de 8 caracteres</li>
                                        <li class="redef-req-item" data-req="letra">✓ Pelo menos uma letra</li>
                                        <li class="redef-req-item" data-req="numero">✓ Pelo menos um número</li>
                                        <li class="redef-req-item" data-req="especial">✓ Pode conter caracteres especiais (ex: !@#)</li>
                                    </ul>
                                </div>

                                <button
                                    type="submit"
                                    class="redef-btn-primario"
                                    ${enviando ? 'disabled' : ''}
                                >${enviando ? 'Redefinindo...' : 'Redefinir senha'}</button>

                                <div class="redef-rodape-link">
                                    <button type="button" class="redef-link-login" data-ir-login>Ir para login</button>
                                </div>
                            </form>
                        ` : `
                            <div class="redef-sucesso-box">
                                <div class="redef-sucesso-icone">${iconeEmailSucesso}</div>
                                <h1 class="redef-sucesso-titulo">Senha redefinida com sucesso!</h1>
                                <p class="redef-sucesso-texto">
                                    Sua senha foi alterada. Agora você pode acessar a sua conta com sua nova senha
                                </p>
                                <button
                                    type="button"
                                    class="redef-btn-primario redef-btn-sucesso"
                                    data-ir-login
                                >Ir para o login</button>
                            </div>
                        `}
                    </div>
                </div>
            </div>
        `;

        const imgEl = container.querySelector('[data-redef-banner]');
        const imagemCustom = !ehSucesso
            ? callbacks?.imagens?.etapaForm
            : callbacks?.imagens?.etapaSucesso;
        const listaArquivos = !ehSucesso
            ? ARQUIVOS_BANNER_REDEFINICAO.etapaForm
            : ARQUIVOS_BANNER_REDEFINICAO.etapaSucesso;

        aplicarImagemComTentativas(
            imgEl,
            montarCandidatosImagem(listaArquivos, imagemCustom),
            !ehSucesso ? 'Redefina sua senha - Conecta Talent' : 'Senha redefinida com sucesso - Conecta Talent'
        );

        container.querySelectorAll('[data-ir-login]').forEach((btn) => {
            btn.addEventListener('click', () => {
                if (typeof callbacks.onIrParaLogin === 'function') {
                    callbacks.onIrParaLogin();
                } else {
                    window.location.hash = '#/login';
                }
            });
        });

        if (!ehSucesso) {
            const form = container.querySelector('[data-redef-form]');
            const inputNova = container.querySelector('#redef-nova-senha');
            const inputConfirmar = container.querySelector('#redef-confirmar-senha');

            const atualizarRequisitosVisual = () => {
                const status = validarSenha(inputNova?.value || '');
                Object.entries(status).forEach(([chave, atendido]) => {
                    const item = container.querySelector(`[data-req="${chave}"]`);
                    if (item) item.classList.toggle('ok', Boolean(atendido));
                });
            };

            inputNova?.addEventListener('input', atualizarRequisitosVisual);
            atualizarRequisitosVisual();

            container.querySelectorAll('[data-toggle-senha]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const idAlvo = btn.getAttribute('data-toggle-senha');
                    const campo = container.querySelector(`#${idAlvo}`);
                    if (!campo) return;

                    const visivel = campo.type === 'text';
                    campo.type = visivel ? 'password' : 'text';
                    btn.innerHTML = visivel ? iconeOlhoFechado : iconeOlhoAberto;
                });
            });

            form?.addEventListener('submit', async (evento) => {
                evento.preventDefault();
                erroMensagem = '';

                const senha = inputNova?.value || '';
                const confirmar = inputConfirmar?.value || '';
                const reqs = validarSenha(senha);

                if (!reqs.tamanho || !reqs.letra || !reqs.numero) {
                    erroMensagem = 'A senha precisa ter pelo menos 8 caracteres, uma letra e um número.';
                    renderizar();
                    return;
                }

                if (senha !== confirmar) {
                    erroMensagem = 'A confirmação de senha não confere com a nova senha.';
                    renderizar();
                    return;
                }

                enviando = true;
                renderizar();

                try {
                    if (typeof callbacks.onConfirmarNovaSenha === 'function') {
                        await callbacks.onConfirmarNovaSenha(senha);
                    }
                    etapaAtual = 'sucesso';
                } catch (err) {
                    erroMensagem = err?.message || 'Não foi possível redefinir a senha. Tente novamente.';
                } finally {
                    enviando = false;
                    renderizar();
                }
            });
        }
    }

    renderizar();
}