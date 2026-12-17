import { mostrarMensagem } from '../utils/modais.js';
import { supabase } from '../utils/supabaseClient.js';

/**
 * @param {Object} options
 * @param {'enroll' | 'verify'} options.mode - 'enroll' para cadastrar QR Code, 'verify' para validar código no login
 * @param {string} [options.factorId] - ID do fator TOTP verificado (usado no mode 'verify')
 * @param {string} [options.destinoSucesso] - Hash de destino após concluir (ex: '#dashboard-candidato')
 */
export function renderMFAConfig(options = {}) {
    const {
        mode = 'enroll',
        factorId = null,
        destinoSucesso = '#dashboard-candidato',
        aoConcluir = null
    } = options;

    const container = document.createElement('div');
    container.className = 'auth-container';
    container.style.cssText = 'max-width: 450px; margin: 40px auto; padding: 30px; background: #fff; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.1);';

    container.innerHTML = `
        <h2 style="margin-bottom: 16px; text-align: center;">
            ${mode === 'verify' ? 'Verificação em Duas Etapas (2FA)' : 'Segurança da Conta - 2FA'}
        </h2>
        <p style="margin-bottom: 20px; color: #666; text-align: center;">
            ${mode === 'verify'
                ? 'Digite o código de 6 dígitos do seu aplicativo autenticador para concluir o login.'
                : 'Proteja a sua conta utilizando um aplicativo autenticador (Google Authenticator, Microsoft Authenticator, etc.).'}
        </p>

        <button id="btn-gerar-mfa" style="display: ${mode === 'enroll' ? 'block' : 'none'}; width: 100%; padding: 12px; background: #2563eb; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">
            Gerar QR Code do Autenticador
        </button>

        <div id="qr-code-section" style="display: none; margin-top: 22px; text-align: center;">
            <p style="margin-bottom: 10px; font-weight: 500;">1. Escaneie o QR Code abaixo com o seu aplicativo:</p>
            <div id="qr-code-container" style="display: inline-block; padding: 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px;"></div>
        </div>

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
                style="width: 100%; padding: 10px; font-size: 18px; text-align: center; letter-spacing: 4px; border: 1px solid #cbd5e1; border-radius: 4px; margin-bottom: 15px;"
            />
            <button id="btn-verificar-mfa" style="width: 100%; padding: 12px; background: #1d4ed8; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">
                ${mode === 'verify' ? 'Confirmar Código' : 'Verificar e Ativar 2FA'}
            </button>
        </div>
    `;

    let factorIdAtual = factorId;

    setTimeout(async () => {
        const btnGerar = container.querySelector('#btn-gerar-mfa');
        const btnVerificar = container.querySelector('#btn-verificar-mfa');

        // Se entrou direto no modo 'verify' e não recebeu factorId, busca o fator TOTP ativo
        if (mode === 'verify' && !factorIdAtual) {
            const { data: factorsData } = await supabase.auth.mfa.listFactors();
            const fatorVerificado = factorsData?.totp?.find((f) => f.status === 'verified');
            factorIdAtual = fatorVerificado?.id || null;
        }

        if (btnGerar) {
            btnGerar.addEventListener('click', async () => {
                try {
                    btnGerar.disabled = true;
                    btnGerar.textContent = 'Gerando QR Code...';

                    const { data: { session } } = await supabase.auth.getSession();
                    if (!session) {
                        throw new Error('Sessão não encontrada. Faça login novamente.');
                    }

                    const { data, error } = await supabase.auth.mfa.enroll({
                        factorType: 'totp',
                        issuer: 'ConectaTalent',
                        friendlyName: 'Autenticador ConectaTalent'
                    });

                    if (error) throw error;

                    factorIdAtual = data.id;

                    container.querySelector('#qr-code-container').innerHTML = data.totp.qr_code;
                    container.querySelector('#qr-code-section').style.display = 'block';
                    container.querySelector('#verify-section').style.display = 'block';
                    btnGerar.style.display = 'none';
                } catch (err) {
                    console.error('Erro ao iniciar MFA:', err);
                    mostrarMensagem('Erro: ' + (err.message || 'Tente novamente.'));
                    btnGerar.disabled = false;
                    btnGerar.textContent = 'Gerar QR Code do Autenticador';
                }
            });
        }

        if (btnVerificar) {
            btnVerificar.addEventListener('click', async () => {
                const codigo = container.querySelector('#codigo-otp-mfa').value.trim();

                if (!codigo || codigo.length !== 6) {
                    mostrarMensagem('Por favor, insira um código válido de 6 dígitos.');
                    return;
                }

                if (!factorIdAtual) {
                    mostrarMensagem('Fator de autenticação não encontrado.');
                    return;
                }

                try {
                    btnVerificar.disabled = true;
                    btnVerificar.textContent = 'Validando...';

                    const { data: challengeData, error: challengeError } = await supabase.auth.mfa.challenge({
                        factorId: factorIdAtual
                    });

                    if (challengeError) throw challengeError;

                    const { data: verifyData, error: verifyError } = await supabase.auth.mfa.verify({
                        factorId: factorIdAtual,
                        challengeId: challengeData.id,
                        code: codigo
                    });

                    if (verifyError) throw verifyError;

                    if (verifyData?.access_token) {
                        localStorage.setItem('token', verifyData.access_token);
                    }

                    mostrarMensagem(
                        mode === 'verify'
                            ? 'Autenticação concluída com sucesso!'
                            : 'Autenticação de dois fatores (2FA) ativada com sucesso!'
                    );
                    if (aoConcluir) await aoConcluir();
                    else window.location.hash = destinoSucesso;
                } catch (err) {
                    console.error('Erro na verificação do código:', err);
                    mostrarMensagem('Código incorreto ou expirado. Tente novamente.');
                    btnVerificar.disabled = false;
                    btnVerificar.textContent = mode === 'verify' ? 'Confirmar Código' : 'Verificar e Ativar 2FA';
                }
            });
        }
    }, 0);

    return container;
}