import { criarFormularioDinamico } from '../components/form.js';
import { supabase } from '../utils/supabaseClient.js';
import { renderMFAConfig } from './mfaConfig.js';

function extrairTokensDoHash() {
    const raw = window.location.hash || '';
    const idx = raw.indexOf('access_token=');
    if (idx === -1) return null;

    const params = new URLSearchParams(raw.slice(idx));
    const accessToken = params.get('access_token') || '';
    const refreshToken = params.get('refresh_token') || '';

    return accessToken ? { accessToken, refreshToken } : null;
}

async function obterFator2FAPorToken(accessToken) {
    if (!accessToken) return null;

    const supabaseUrl =
        supabase?.supabaseUrl ||
        supabase?.auth?.url?.replace(/\/auth\/v1$/, '') ||
        '';
    const supabaseKey =
        supabase?.supabaseKey ||
        supabase?.headers?.apikey ||
        '';

    if (!supabaseUrl || !supabaseKey) {
        return null;
    }

    try {
        const res = await fetch(`${supabaseUrl.replace(/\/$/, '')}/auth/v1/user`, {
            headers: {
                Authorization: `Bearer ${accessToken}`,
                apikey: supabaseKey
            }
        });

        if (!res.ok) return null;
        const userData = await res.json();
        const fatores = Array.isArray(userData?.factors) ? userData.factors : [];
        const fatorTotpVerificado = fatores.find(
            (f) => f.factor_type === 'totp' && f.status === 'verified'
        );

        return fatorTotpVerificado?.id || null;
    } catch (erro) {
        console.warn('Não foi possível consultar fatores MFA via REST:', erro);
        return null;
    }
}

async function sincronizarSessaoOAuthSeExistir() {
    const oauthPendente = sessionStorage.getItem('oauthAguardandoRetorno') === '1';
    const tokensHash = extrairTokensDoHash();
    const temHashAuth =
        Boolean(tokensHash?.accessToken) ||
        window.location.hash.includes('refresh_token=') ||
        window.location.search.includes('code=');

    if (!oauthPendente && !temHashAuth) {
        return false;
    }

    let session = null;

    if (supabase?.auth?.getSession) {
        const { data } = await supabase.auth.getSession();
        session = data?.session || null;
    }

    if (!session?.access_token && tokensHash?.accessToken && typeof supabase?.auth?.setSession === 'function') {
        const { data: setData } = await supabase.auth.setSession({
            access_token: tokensHash.accessToken,
            refresh_token: tokensHash.refreshToken || ''
        });
        session = setData?.session || {
            access_token: tokensHash.accessToken,
            refresh_token: tokensHash.refreshToken || '',
            user: setData?.user || null
        };
    }

    if (!session?.access_token) {
        return false;
    }

    const perfilSelecionado = (
        localStorage.getItem('perfilSelecionado') || 'candidato'
    ).toLowerCase();

    localStorage.setItem('token', session.access_token);
    localStorage.removeItem('usuario');
    if (session.user) {
        localStorage.setItem('usuarioLogado', JSON.stringify(session.user));
    }
    localStorage.setItem('perfilSelecionado', perfilSelecionado);

    try {
        const resp = await fetch('/autenticacao/oauth-perfil', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${session.access_token}`
            },
            body: JSON.stringify({
                perfil_usuario: perfilSelecionado
            })
        });

        const dados = await resp.json().catch(() => ({}));
        const perfilFinal = (
            dados?.perfil_usuario ||
            perfilSelecionado ||
            'candidato'
        ).toLowerCase();

        sessionStorage.removeItem('oauthAguardandoRetorno');
        sessionStorage.setItem('cadastroOAuthPendente', perfilFinal);

        if (!resp.ok || dados?.cadastro_completo === false) {
            window.location.hash =
                perfilFinal === 'empresa' ? '#cadastro-empresa' : '#cadastro-candidato';
            return true;
        }

        if (dados?.rota_destino) {
            window.location.hash = dados.rota_destino;
        } else if (perfilFinal === 'empresa') {
            window.location.hash = '#cadastro-empresa';
        } else {
            window.location.hash = '#cadastro-candidato';
        }

        return true;
    } catch (erro) {
        console.error('Erro ao sincronizar perfil OAuth no backend:', erro);
        sessionStorage.removeItem('oauthAguardandoRetorno');
        sessionStorage.setItem('cadastroOAuthPendente', perfilSelecionado);
        window.location.hash =
            perfilSelecionado === 'empresa' ? '#cadastro-empresa' : '#cadastro-candidato';
        return true;
    }
}

export function renderLogin() {
    sincronizarSessaoOAuthSeExistir().catch((erro) => {
        console.error('Erro na sincronização OAuth:', erro);
    });

    const container = document.createElement('div');
    container.id = 'login-container';

    const layout = document.createElement('div');
    layout.className = 'login-layout';

    const painelEsquerdo = document.createElement('div');
    painelEsquerdo.className = 'painel-esquerdo';

    const imagemPainel = document.createElement('img');
    imagemPainel.src = '/assets/images/banner-login.png';
    imagemPainel.alt = 'ConectaTalent - Talentos e oportunidades';

    painelEsquerdo.appendChild(imagemPainel);

    const painelDireito = document.createElement('div');
    painelDireito.className = 'painel-direito';

    const btnVoltar = document.createElement('a');
    btnVoltar.href = '#home';
    btnVoltar.className = 'btn-voltar';
    btnVoltar.innerHTML = '← Voltar';
    btnVoltar.addEventListener('click', (event) => {
        event.preventDefault();
        window.location.hash = '#home';
    });

    const titulo = document.createElement('h2');
    titulo.className = 'titulo-login';
    titulo.textContent = 'Acesse sua conta';

    const form = document.createElement('form');
    form.className = 'login-form';

    const formDinamico = criarFormularioDinamico({
        secoes: [
            {
                campos: [
                    {
                        id: 'email',
                        label: 'E-mail',
                        tipo: 'email',
                        placeholder: '',
                        obrigatorio: true
                    },
                    {
                        id: 'senha',
                        label: 'Senha',
                        tipo: 'password',
                        placeholder: '',
                        obrigatorio: true
                    }
                ]
            }
        ],
        textoContinuar: 'Entrar'
    });

    const acoesRodape = formDinamico.querySelector('.acoes-formulario');
    if (acoesRodape) {
        const btnCancelar = acoesRodape.querySelector('#btn-cancelar');
        if (btnCancelar) btnCancelar.remove();

        const btnContinuar = acoesRodape.querySelector('#btn-continuar');
        if (btnContinuar) {
            btnContinuar.type = 'submit';
            btnContinuar.className = 'botao-enviar';
            btnContinuar.textContent = 'Entrar';
        }
    }

    form.appendChild(formDinamico);

    const selecaoPerfil = document.createElement('div');
    selecaoPerfil.className = 'selecao-perfil';

    const btnCandidato = document.createElement('button');
    btnCandidato.type = 'button';
    btnCandidato.className = 'perfil ativo';
    btnCandidato.textContent = 'Candidato';

    const btnEmpresa = document.createElement('button');
    btnEmpresa.type = 'button';
    btnEmpresa.className = 'perfil';
    btnEmpresa.textContent = 'Empresa';

    const temRetornoOAuth =
        sessionStorage.getItem('oauthAguardandoRetorno') === '1' ||
        Boolean(extrairTokensDoHash()?.accessToken);

    let perfilSelecionado = temRetornoOAuth
        ? (localStorage.getItem('perfilSelecionado') || 'candidato').toLowerCase()
        : 'candidato';

    localStorage.setItem('perfilSelecionado', perfilSelecionado);

    const aplicarPerfilVisual = () => {
        if (perfilSelecionado === 'empresa') {
            btnEmpresa.classList.add('ativo');
            btnCandidato.classList.remove('ativo');
        } else {
            perfilSelecionado = 'candidato';
            btnCandidato.classList.add('ativo');
            btnEmpresa.classList.remove('ativo');
        }
    };

    aplicarPerfilVisual();

    btnCandidato.addEventListener('click', () => {
        perfilSelecionado = 'candidato';
        localStorage.setItem('perfilSelecionado', perfilSelecionado);
        aplicarPerfilVisual();
    });

    btnEmpresa.addEventListener('click', () => {
        perfilSelecionado = 'empresa';
        localStorage.setItem('perfilSelecionado', perfilSelecionado);
        aplicarPerfilVisual();
    });

    selecaoPerfil.append(btnCandidato, btnEmpresa);
    form.prepend(selecaoPerfil);

    const inputEmail = form.querySelector('#email, input[type="email"]');
    const inputSenha = form.querySelector('#senha, input[type="password"]');

    if (inputSenha) {
        let divSenha = inputSenha.closest('.divSenha');
        if (!divSenha) {
            divSenha = document.createElement('div');
            divSenha.className = 'divSenha';
            inputSenha.parentNode.insertBefore(divSenha, inputSenha);
            divSenha.appendChild(inputSenha);
        }

        let btnVisibilidade = divSenha.querySelector('.btnVisibilidade');
        if (!btnVisibilidade) {
            btnVisibilidade = document.createElement('button');
            btnVisibilidade.type = 'button';
            btnVisibilidade.className = 'btnVisibilidade';
            divSenha.appendChild(btnVisibilidade);
        }

        const iconeOlho = document.createElement('img');
        iconeOlho.alt = 'Alternar visibilidade da senha';

        const atualizarIconeSenha = () => {
            const visivel = inputSenha.type === 'text';
            iconeOlho.src = visivel ? './assets/icons/eye.svg' : './assets/icons/eye-slash.svg';
            btnVisibilidade.setAttribute('aria-label', visivel ? 'Ocultar senha' : 'Mostrar senha');
        };

        btnVisibilidade.innerHTML = '';
        btnVisibilidade.appendChild(iconeOlho);
        atualizarIconeSenha();

        btnVisibilidade.addEventListener('click', () => {
            inputSenha.type = inputSenha.type === 'password' ? 'text' : 'password';
            atualizarIconeSenha();
        });
    }

    const linkSenha = document.createElement('a');
    linkSenha.href = '#redefinir-senha';
    linkSenha.className = 'esqueceu-senha';
    linkSenha.textContent = 'Esqueci minha senha';
    linkSenha.addEventListener('click', async (event) => {
        event.preventDefault();

        const email = inputEmail ? inputEmail.value.trim() : '';

        if (!email) {
            window.location.hash = '#redefinir-senha';
            return;
        }

        try {
            const response = await fetch('/autenticacao/esqueci-senha', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });

            const dados = await response.json().catch(() => ({}));

            if (response.ok) {
                alert(dados.mensagem || 'Link de redefinição enviado! Verifique seu e-mail.');
            } else {
                alert(dados.erro || 'Não foi possível enviar o link de redefinição.');
            }
        } catch (erro) {
            console.error('Erro ao solicitar recuperação de senha:', erro);
            alert('Erro ao conectar com o servidor!');
        }
    });

    if (acoesRodape && acoesRodape.parentNode) {
        acoesRodape.parentNode.insertBefore(linkSenha, acoesRodape);
    } else {
        form.appendChild(linkSenha);
    }

    const divisor = document.createElement('div');
    divisor.className = 'divisor-login';
    divisor.innerHTML = '<span></span><p>Ou continue com</p><span></span>';

    const botoesSociais = document.createElement('div');
    botoesSociais.className = 'botoes-sociais';

    const btnGoogle = document.createElement('button');
    btnGoogle.type = 'button';
    btnGoogle.className = 'botao-social';
    btnGoogle.innerHTML = `
        <svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
        </svg>
        Entrar com Google
    `;

    const btnMicrosoft = document.createElement('button');
    btnMicrosoft.type = 'button';
    btnMicrosoft.className = 'botao-social';
    btnMicrosoft.innerHTML = `
        <svg viewBox="0 0 21 21" width="18" height="18" xmlns="http://www.w3.org/2000/svg">
            <rect x="1" y="1" width="9" height="9" fill="#f25022"/>
            <rect x="1" y="11" width="9" height="9" fill="#00a4ef"/>
            <rect x="11" y="1" width="9" height="9" fill="#7fba00"/>
            <rect x="11" y="11" width="9" height="9" fill="#ffb900"/>
        </svg>
        Entrar com Microsoft
    `;

    async function iniciarLoginSocial(provider) {
        const providerSupabase = provider === 'microsoft' ? 'azure' : provider;

        localStorage.setItem('perfilSelecionado', perfilSelecionado);
        sessionStorage.setItem('oauthAguardandoRetorno', '1');

        const destinoRetorno = `${window.location.origin}/#login`;

        try {
            const response = await fetch('/autenticacao/oauth', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    provider: providerSupabase,
                    redirectTo: destinoRetorno
                })
            });

            const dados = await response.json().catch(() => ({}));

            if (response.ok && dados.url) {
                window.location.href = dados.url;
            } else {
                sessionStorage.removeItem('oauthAguardandoRetorno');
                alert(dados.erro || dados.error || 'Não foi possível iniciar o login social.');
            }
        } catch (erro) {
            sessionStorage.removeItem('oauthAguardandoRetorno');
            console.error('Erro no login social:', erro);
            alert('Erro ao conectar com o servidor!');
        }
    }

    btnGoogle.addEventListener('click', () => iniciarLoginSocial('google'));
    btnMicrosoft.addEventListener('click', () => iniciarLoginSocial('azure'));

    botoesSociais.append(btnGoogle, btnMicrosoft);

    const linkCadastro = document.createElement('p');
    linkCadastro.className = 'link-cadastro-texto';
    linkCadastro.innerHTML = 'Não possui uma conta? <a href="#tipo-cadastro" class="linkNav">Cadastrar-se</a>';

    linkCadastro.querySelector('a').addEventListener('click', (event) => {
        event.preventDefault();
        localStorage.setItem('perfilSelecionado', perfilSelecionado);
        window.location.hash = '#tipo-cadastro';
    });

    const btnSubmit = form.querySelector('button[type="submit"]');

    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        const email = inputEmail ? inputEmail.value.trim() : '';
        const senha = inputSenha ? inputSenha.value.trim() : '';

        if (!email || !senha) {
            alert('Preencha o e-mail e a senha.');
            return;
        }

        if (btnSubmit) {
            btnSubmit.disabled = true;
            btnSubmit.textContent = 'A entrar...';
        }

        try {
            const response = await fetch('/autenticacao/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    email,
                    senha,
                    perfil: perfilSelecionado
                })
            });

            const dados = await response.json().catch(() => ({}));

            if (response.ok) {
                const session = dados.session || dados.data?.session;
                const token =
                    session?.access_token ||
                    dados.token ||
                    dados.access_token ||
                    dados.data?.session?.access_token;

                if (token) {
                    localStorage.setItem('token', token);
                }

                const temSetSession = typeof supabase?.auth?.setSession === 'function';
                const temMfaSdk =
                    typeof supabase?.auth?.mfa?.getAuthenticatorAssuranceLevel === 'function' &&
                    typeof supabase?.auth?.mfa?.listFactors === 'function';

                if (session?.access_token && session?.refresh_token && temSetSession) {
                    await supabase.auth.setSession({
                        access_token: session.access_token,
                        refresh_token: session.refresh_token
                    });
                }

                localStorage.removeItem('usuario');
                localStorage.setItem(
                    'usuarioLogado',
                    JSON.stringify(
                        dados.user ||
                        dados.usuario ||
                        dados.data?.user ||
                        { email, perfil: perfilSelecionado }
                    )
                );

                localStorage.setItem('perfilSelecionado', perfilSelecionado);

                const destinoDashboard = perfilSelecionado === 'empresa'
                    ? '#dashboard-empresa'
                    : '#dashboard-candidato';

                let factorId2FA = null;

                if (temSetSession && temMfaSdk) {
                    const { data: factorsData } = await supabase.auth.mfa.listFactors();
                    const fatoresVerificados = factorsData?.totp?.filter((f) => f.status === 'verified') || [];
                    factorId2FA = fatoresVerificados[0]?.id || null;
                } else {
                    factorId2FA = await obterFator2FAPorToken(token);
                }

                if (typeof renderMFAConfig === 'function') {
                    container.replaceChildren(
                        renderMFAConfig({
                            mode: factorId2FA ? 'verify' : 'enroll',
                            factorId: factorId2FA,
                            destinoSucesso: destinoDashboard
                        })
                    );
                    return;
                }

                window.location.hash = destinoDashboard;
            } else {
                alert(dados.erro || dados.error || 'Não foi possível realizar o login.');
            }
        } catch (erro) {
            console.error('Erro inesperado ao autenticar:', erro);
            alert('Erro ao conectar com o servidor!');
        } finally {
            if (btnSubmit) {
                btnSubmit.disabled = false;
                btnSubmit.textContent = 'Entrar';
            }
        }
    });

    painelDireito.append(
        btnVoltar,
        titulo,
        form,
        divisor,
        botoesSociais,
        linkCadastro
    );

    layout.append(painelEsquerdo, painelDireito);
    container.appendChild(layout);

    return container;
}