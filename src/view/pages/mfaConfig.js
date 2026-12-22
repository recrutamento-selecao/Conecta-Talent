<<<<<<< Updated upstream
import { supabase } from '../utils/supabaseClient.js';

export function renderMFAConfig() {
=======
import { mostrarMensagem, confirmarAcao } from '../utils/modais.js';
import { supabase } from '../utils/supabaseClient.js';

const ENDPOINT_RESET_MFA_PADRAO = '/api/auth/mfa/resetar';

let moduloQRCodeCache = null;

async function carregarGeradorQRCode() {
    if (moduloQRCodeCache) return moduloQRCodeCache;
    try {
        const mod = await import('https://esm.sh/qrcode@1.5.4');
        moduloQRCodeCache = mod?.default || mod;
        return moduloQRCodeCache;
    } catch {
        return null;
    }
}

function decodificarSvgSeguro(payload) {
    try {
        return decodeURIComponent(payload);
    } catch {
        try {
            return atob(payload);
        } catch {
            return payload;
        }
    }
}

async function renderizarQRCodeMFA(containerQR, { qrCode = '', uri = '', secret = '' } = {}) {
    containerQR.replaceChildren();

    const valor = String(qrCode || '').trim();
    const uriOtp = String(uri || '').trim();
    const chaveManual = String(secret || '').trim();

    const montarImagem = (src) => {
        const img = document.createElement('img');
        img.alt = 'QR Code do autenticador';
        img.src = src;
        img.style.cssText = 'display: block; width: 200px; height: 200px; object-fit: contain;';
        containerQR.appendChild(img);
    };

    const prefixoDataSvg = /^data:image\/svg\+xml(;charset=[^,]+|,utf-8)?,/i;
    const prefixoDataRaster = /^data:image\/(png|jpe?g|webp|gif);base64,/i;

    if (prefixoDataRaster.test(valor)) {
        montarImagem(valor);
        return;
    }

    if (prefixoDataSvg.test(valor)) {
        const payload = valor.replace(prefixoDataSvg, '');
        const svgDecodificado = decodificarSvgSeguro(payload).trim();
        if (/^<svg[\s>]/i.test(svgDecodificado)) {
            montarImagem(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgDecodificado)}`);
        } else {
            montarImagem(valor);
        }
        return;
    }

    if (/^<svg[\s>]/i.test(valor)) {
        const doc = new DOMParser().parseFromString(valor, 'image/svg+xml');
        const svgEl = doc.querySelector('svg');
        if (svgEl && !doc.querySelector('parsererror')) {
            svgEl.setAttribute('width', svgEl.getAttribute('width') || '200');
            svgEl.setAttribute('height', svgEl.getAttribute('height') || '200');
            svgEl.style.display = 'block';
            containerQR.appendChild(document.importNode(svgEl, true));
            return;
        }
    }

    if (/^https?:\/\//i.test(valor)) {
        montarImagem(valor);
        return;
    }

    const textoParaQR = uriOtp || (/^otpauth:\/\//i.test(valor) ? valor : '');
    if (textoParaQR) {
        const qrLib = await carregarGeradorQRCode();
        if (qrLib?.toDataURL) {
            const dataUrl = await qrLib.toDataURL(textoParaQR, {
                width: 200,
                margin: 2,
                color: { dark: '#0f172a', light: '#ffffff' }
            });
            montarImagem(dataUrl);
            return;
        }
    }

    const fallback = document.createElement('div');
    fallback.style.cssText = 'max-width: 220px; font-size: 12px; color: #334155; word-break: break-all;';
    fallback.textContent = chaveManual ? `Chave manual: ${chaveManual}` : 'QR Code indisponível.';
    containerQR.appendChild(fallback);
}

async function atualizarSessaoLocalSegura() {
    try {
        if (typeof supabase?.auth?.refreshSession === 'function') {
            await supabase.auth.refreshSession();
        }
    } catch {
        // Ignora falhas de refresh caso o wrapper não suporte ou a sessão seja gerida via token
    }
}

async function solicitarResetBackendSeConfigurado(endpointReset) {
    const alvo = endpointReset || ENDPOINT_RESET_MFA_PADRAO;
    try {
        const { data: { session } } = await supabase.auth.getSession();
        const headers = { 'Content-Type': 'application/json' };
        const token = session?.access_token || localStorage.getItem('token');
        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }

        const resp = await fetch(alvo, {
            method: 'POST',
            headers,
            credentials: 'include'
        });

        const payload = await resp.json().catch(() => ({}));
        if (!resp.ok) {
            return {
                ok: false,
                status: resp.status,
                erro: payload?.erro || payload?.error || payload?.message || `HTTP ${resp.status}`
            };
        }

        await atualizarSessaoLocalSegura();
        return { ok: true, status: resp.status, erro: '' };
    } catch (err) {
        return {
            ok: false,
            status: 0,
            erro: err?.message || 'Falha de rede ao chamar reset MFA.'
        };
    }
}

function erroExigeAAL2(err) {
    const codigo = String(err?.code || '').toLowerCase();
    const msg = String(err?.message || '');
    return codigo === 'insufficient_aal' || /aal2 required/i.test(msg);
}

/**
 * @param {Object} options
 * @param {'enroll' | 'verify'} options.mode
 * @param {string} [options.factorId]
 * @param {string} [options.destinoSucesso]
 * @param {Function} [options.aoConcluir]
 * @param {string} [options.endpointResetMFA]
 */
export function renderMFAConfig(options = {}) {
    const {
        mode = 'enroll',
        factorId = null,
        destinoSucesso = '#dashboard-candidato',
        aoConcluir = null,
        endpointResetMFA = ENDPOINT_RESET_MFA_PADRAO
    } = options;

>>>>>>> Stashed changes
    const container = document.createElement('div');
    container.className = 'auth-container';
    container.style.cssText = 'max-width: 450px; margin: 40px auto; padding: 30px; background: #fff; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.1);';

    container.innerHTML = `
        <h2 style="margin-bottom: 20px; text-align: center;">Segurança da Conta - 2FA</h2>
        <p style="margin-bottom: 20px; color: #666; text-align: center;">
            Proteja a sua conta utilizando um aplicativo autenticador (Google Authenticator, Microsoft Authenticator, etc.).
        </p>

        <!-- Bloco temporário de login para testes -->
        <div id="login-temp-section" style="margin-bottom: 20px; padding: 15px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px;">
            <p style="font-size: 13px; font-weight: 500; margin-bottom: 8px; color: #334155;">Identificação para Teste (Enquanto o login oficial não fica pronto):</p>
            <input type="password" id="senha-temp" placeholder="Insira a senha do e-mail thaeny10@hotmail.com" style="width: 100%; padding: 8px; font-size: 14px; border: 1px solid #cbd5e1; border-radius: 4px; margin-bottom: 10px;" />
        </div>

        <button id="btn-gerar-mfa" style="width: 100%; padding: 12px; background: #2563eb; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">
            Configurar Autenticador por App
        </button>
        
        <div id="qr-code-section" style="display: none; margin-top: 25px; text-align: center;">
            <p style="margin-bottom: 10px; font-weight: 500;">1. Escaneie o QR Code abaixo com o seu aplicativo:</p>
            <div id="qr-code-container" style="display: inline-flex; align-items: center; justify-content: center; min-width: 200px; min-height: 200px; padding: 10px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 6px;"></div>
            <p id="mfa-secret-texto" style="display: none; margin-top: 10px; font-size: 12px; color: #475569; word-break: break-all;"></p>
            <button id="btn-regenerar-mfa" type="button" style="margin-top: 10px; background: none; border: none; padding: 4px 0; color: #2563eb; font-size: 13px; font-weight: 600; text-decoration: underline; cursor: pointer;">
                Gerar novo QR Code
            </button>
        </div>
<<<<<<< Updated upstream
        
        <div id="verify-section" style="display: none; margin-top: 25px;">
            <p style="margin-bottom: 8px; font-weight: 500;">2. Insira o código de 6 dígitos gerado no app:</p>
            <input type="text" id="codigo-otp-mfa" maxlength="6" placeholder="000000" style="width: 100%; padding: 10px; font-size: 18px; text-align: center; letter-spacing: 4px; border: 1px solid #cbd5e1; border-radius: 4px; margin-bottom: 15px;" />
            <button id="btn-verificar-mfa" style="width: 100%; padding: 12px; background: #16a34a; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">
                Verificar e Ativar 2FA
=======

        <div id="verify-section" style="display: ${mode === 'verify' ? 'block' : 'none'}; margin-top: ${mode === 'verify' ? '0' : '22px'};">
            <p style="margin-bottom: 8px; font-weight: 500;">
                ${mode === 'verify' ? 'Código de 6 dígitos:' : '2. Insira o código de 6 dígitos gerado no app:'}
            </p>
            <input
                type="text"
                id="codigo-otp-mfa"
                maxlength="6"
                inputmode="numeric"
                autocomplete="one-time-code"
                placeholder="000000"
                style="width: 100%; padding: 10px; font-size: 18px; text-align: center; letter-spacing: 4px; border: 1px solid #cbd5e1; border-radius: 4px; margin-bottom: 15px; box-sizing: border-box;"
            />
            <button id="btn-verificar-mfa" style="width: 100%; padding: 12px; background: #1d4ed8; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">
                ${mode === 'verify' ? 'Confirmar Código' : 'Verificar e Ativar 2FA'}
>>>>>>> Stashed changes
            </button>
            ${mode === 'verify' ? `
                <button id="btn-resetar-mfa-login" type="button" style="display: block; margin: 12px auto 0; background: none; border: none; padding: 4px 0; color: #475569; font-size: 13px; font-weight: 500; text-decoration: underline; cursor: pointer;">
                    Gerar novo QR Code
                </button>
            ` : ''}
        </div>
    `;

<<<<<<< Updated upstream
    let factorIdTemporario = null;
=======
    let factorIdAtual = factorId;
    let candidatosFactorIds = factorId ? [factorId] : [];

    async function verificarCodigoEmFator(idFator, codigo) {
        const { data: challengeData, error: challengeError } = await supabase.auth.mfa.challenge({
            factorId: idFator
        });
        if (challengeError) throw challengeError;

        const { data: verifyData, error: verifyError } = await supabase.auth.mfa.verify({
            factorId: idFator,
            challengeId: challengeData.id,
            code: codigo
        });
        if (verifyError) throw verifyError;
        return verifyData;
    }

    async function inscreverNovoQRCode({
        removerVerificados = false,
        botaoOrigem = null,
        jaTentouReset = false,
        forcarResetBackend = false
    } = {}) {
        const textoOriginal = botaoOrigem?.textContent;
        let removeuAnterior = false;

        try {
            if (botaoOrigem) {
                botaoOrigem.disabled = true;
                botaoOrigem.textContent = 'A gerar QR Code...';
            }

            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                throw new Error('Sessão não encontrada. Faça login novamente.');
            }

            if (forcarResetBackend && !jaTentouReset && endpointResetMFA) {
                const reset = await solicitarResetBackendSeConfigurado(endpointResetMFA);
                if (!reset.ok) {
                    throw Object.assign(new Error(reset.erro), {
                        fromBackendReset: true,
                        status: reset.status
                    });
                }
                factorIdAtual = null;
                candidatosFactorIds = [];
                removeuAnterior = true;
                jaTentouReset = true;
            }

            const { data: fatoresExistentes, error: listError } = await supabase.auth.mfa.listFactors();
            if (listError) throw listError;

            const alvos = (fatoresExistentes?.totp || []).filter((f) =>
                removerVerificados && !jaTentouReset ? true : f.status === 'unverified'
            );

            if (alvos.length > 0) {
                removeuAnterior = true;
                for (const fator of alvos) {
                    const { error: unenrollError } = await supabase.auth.mfa.unenroll({ factorId: fator.id });
                    if (unenrollError) {
                        if (erroExigeAAL2(unenrollError) && !jaTentouReset && endpointResetMFA) {
                            const reset = await solicitarResetBackendSeConfigurado(endpointResetMFA);
                            if (!reset.ok) {
                                throw Object.assign(new Error(reset.erro), {
                                    fromBackendReset: true,
                                    status: reset.status
                                });
                            }
                            return inscreverNovoQRCode({
                                removerVerificados: false,
                                botaoOrigem,
                                jaTentouReset: true,
                                forcarResetBackend: false
                            });
                        }
                        removeuAnterior = false;
                    }
                }
            }

            const { data, error } = await supabase.auth.mfa.enroll({
                factorType: 'totp',
                issuer: 'ConectaTalent',
                friendlyName: `Autenticador ConectaTalent (${Date.now()})`
            });

            if (error) throw error;

            factorIdAtual = data.id;
            candidatosFactorIds = [data.id, ...candidatosFactorIds.filter((id) => id !== data.id)];

            const qrContainer = container.querySelector('#qr-code-container');
            await renderizarQRCodeMFA(qrContainer, {
                qrCode: data.totp?.qr_code || '',
                uri: data.totp?.uri || '',
                secret: data.totp?.secret || ''
            });

            const secretEl = container.querySelector('#mfa-secret-texto');
            if (secretEl && data.totp?.secret) {
                secretEl.textContent = `Código manual: ${data.totp.secret}`;
                secretEl.style.display = 'block';
            }

            const inputCodigo = container.querySelector('#codigo-otp-mfa');
            if (inputCodigo) inputCodigo.value = '';

            container.querySelector('#qr-code-section').style.display = 'block';
            container.querySelector('#verify-section').style.display = 'block';

            const btnGerar = container.querySelector('#btn-gerar-mfa');
            if (btnGerar) btnGerar.style.display = 'none';

            const btnVerificar = container.querySelector('#btn-verificar-mfa');
            if (btnVerificar) {
                btnVerificar.disabled = false;
                btnVerificar.textContent = mode === 'verify' ? 'Confirmar Código' : 'Verificar e Ativar 2FA';
            }

            if (removerVerificados || jaTentouReset) {
                mostrarMensagem(
                    removeuAnterior || jaTentouReset
                        ? 'Novo QR Code gerado. Escaneie no aplicativo e confirme o código.'
                        : 'Novo QR Code gerado. Escaneie este novo QR Code e confirme o código.'
                );
            }
        } catch (err) {
            console.error('Erro ao gerar/renovar MFA:', err);
            const msgErro = String(err?.message || '');

            if (err?.fromBackendReset) {
                mostrarMensagem(
                    `Não foi possível resetar o 2FA automaticamente (${msgErro}). ` +
                    'Verifique SUPABASE_SERVICE_ROLE_KEY no servidor e o token da sessão.'
                );
                return;
            }

            if (erroExigeAAL2(err)) {
                if (!jaTentouReset && endpointResetMFA) {
                    const reset = await solicitarResetBackendSeConfigurado(endpointResetMFA);
                    if (reset.ok) {
                        return inscreverNovoQRCode({
                            removerVerificados: false,
                            botaoOrigem,
                            jaTentouReset: true,
                            forcarResetBackend: false
                        });
                    }
                    mostrarMensagem(
                        `Não foi possível resetar o 2FA automaticamente (${reset.erro}). ` +
                        'Verifique SUPABASE_SERVICE_ROLE_KEY no servidor e o token da sessão.'
                    );
                    return;
                }

                mostrarMensagem(
                    'Por segurança, o Supabase exige verificação AAL2 para gerar um novo QR Code durante o login. ' +
                    'Configure o reset via e-mail/backend (service_role) ou redefina o 2FA pelo painel administrativo.'
                );
                return;
            }

            mostrarMensagem('Erro: ' + (msgErro || 'Tente novamente.'));
        } finally {
            if (botaoOrigem) {
                botaoOrigem.disabled = false;
                if (textoOriginal) botaoOrigem.textContent = textoOriginal;
            }
        }
    }
>>>>>>> Stashed changes

    setTimeout(() => {
        const btnGerar = container.querySelector('#btn-gerar-mfa');
        const btnRegenerar = container.querySelector('#btn-regenerar-mfa');
        const btnResetarLogin = container.querySelector('#btn-resetar-mfa-login');
        const btnVerificar = container.querySelector('#btn-verificar-mfa');

<<<<<<< Updated upstream
        if (btnGerar) {
            btnGerar.addEventListener('click', async () => {
                try {
                    btnGerar.disabled = true;
                    btnGerar.textContent = 'A autenticar e gerar QR Code...';

                    // 1. Verifica se já existe sessão ativa
                    let { data: { session } } = await supabase.auth.getSession();

                    // Se não estiver logado, faz o login automático com a conta de teste
                    if (!session) {
                        const senha = container.querySelector('#senha-temp').value.trim();
                        if (!senha) {
                            alert('Por favor, insira a senha para gerar a sessão de teste.');
                            btnGerar.disabled = false;
                            btnGerar.textContent = 'Configurar Autenticador por App';
                            return;
                        }

                        const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
                            email: 'thaeny10@hotmail.com',
                            password: senha
                        });

                        if (loginError) throw loginError;
                        session = loginData.session;
                    }

                    // 2. Com a sessão ativa, executa o registo do MFA
                    const { data, error } = await supabase.auth.mfa.enroll({
                        factorType: 'totp',
                        issuer: 'ConectaTalent',
                        friendlyName: 'Autenticador ConectaTalent'
                    });

                    if (error) throw error;

                    factorIdTemporario = data.id;

                    // Oculta o campo de senha temporário e mostra o QR Code
                    container.querySelector('#login-temp-section').style.display = 'none';
                    container.querySelector('#qr-code-container').innerHTML = data.totp.qr_code;
                    container.querySelector('#qr-code-section').style.display = 'block';
                    container.querySelector('#verify-section').style.display = 'block';
                    btnGerar.style.display = 'none';

                } catch (err) {
                    console.error('Erro detalhado ao iniciar MFA:', err);
                    alert('Erro: ' + (err.message || 'Tente novamente.'));
                    btnGerar.disabled = false;
                    btnGerar.textContent = 'Configurar Autenticador por App';
                }
=======
        if (mode === 'verify') {
            const { data: factorsData } = await supabase.auth.mfa.listFactors();
            const totpList = [...(factorsData?.totp || [])].reverse();
            const ids = totpList.map((f) => f.id).filter(Boolean);
            if (ids.length) {
                candidatosFactorIds = [...new Set([...candidatosFactorIds, ...ids])];
                if (!factorIdAtual) {
                    const fatorVerificado = totpList.find((f) => f.status === 'verified') || totpList[0];
                    factorIdAtual = fatorVerificado?.id || null;
                }
            }
        }

        if (btnGerar) {
            btnGerar.addEventListener('click', () => {
                inscreverNovoQRCode({ removerVerificados: false, botaoOrigem: btnGerar });
            });
        }

        if (btnRegenerar) {
            btnRegenerar.addEventListener('click', async () => {
                const confirmado = await confirmarAcao(
                    'Gerar um novo QR Code invalidará o código anterior no autenticador. Deseja continuar?'
                );
                if (!confirmado) return;
                await inscreverNovoQRCode({
                    removerVerificados: true,
                    botaoOrigem: btnRegenerar,
                    forcarResetBackend: mode === 'verify'
                });
            });
        }

        if (btnResetarLogin) {
            btnResetarLogin.addEventListener('click', async () => {
                const confirmado = await confirmarAcao(
                    'Isso tentará gerar um novo QR Code para cadastrar no autenticador e confirmar o código. Deseja continuar?'
                );
                if (!confirmado) return;
                await inscreverNovoQRCode({
                    removerVerificados: true,
                    botaoOrigem: btnResetarLogin,
                    forcarResetBackend: true
                });
>>>>>>> Stashed changes
            });
        }

        if (btnVerificar) {
            btnVerificar.addEventListener('click', async () => {
                const codigo = container.querySelector('#codigo-otp-mfa').value.trim();

<<<<<<< Updated upstream
                if (!codigo || codigo.length !== 6) {
                    alert('Por favor, insira um código válido de 6 dígitos.');
=======
                if (!/^\d{6}$/.test(codigo)) {
                    mostrarMensagem('Por favor, insira um código válido de 6 dígitos.');
                    return;
                }

                const ordemTentativa = [
                    ...(factorIdAtual ? [factorIdAtual] : []),
                    ...candidatosFactorIds.filter((id) => id !== factorIdAtual)
                ];

                if (!ordemTentativa.length) {
                    mostrarMensagem('Fator de autenticação não encontrado.');
>>>>>>> Stashed changes
                    return;
                }

                try {
                    btnVerificar.disabled = true;
                    btnVerificar.textContent = 'A validar...';

<<<<<<< Updated upstream
                    const { data: challengeData, error: challengeError } = await supabase.auth.mfa.challenge({
                        factorId: factorIdTemporario
                    });
=======
                    let verifyData = null;
                    let ultimoErro = null;
>>>>>>> Stashed changes

                    for (const idFator of ordemTentativa) {
                        try {
                            verifyData = await verificarCodigoEmFator(idFator, codigo);
                            factorIdAtual = idFator;
                            ultimoErro = null;
                            break;
                        } catch (err) {
                            ultimoErro = err;
                        }
                    }

<<<<<<< Updated upstream
                    const { error: verifyError } = await supabase.auth.mfa.verify({
                        factorId: factorIdTemporario,
                        challengeId: challengeData.id,
                        code: codigo
                    });

                    if (verifyError) throw verifyError;
=======
                    if (ultimoErro && !verifyData) {
                        throw ultimoErro;
                    }
>>>>>>> Stashed changes

                    alert('Autenticação de dois fatores (2FA) ativada com sucesso!');
                    window.location.hash = '#candidato-vagas';

                } catch (err) {
                    console.error('Erro na verificação do código:', err);
                    alert('Código incorreto ou expirado. Tente novamente.');
                    btnVerificar.disabled = false;
                    btnVerificar.textContent = 'Verificar e Ativar 2FA';
                }
            });
        }
    }, 0);

    return container;
}