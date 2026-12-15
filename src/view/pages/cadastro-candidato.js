import { criarStepper } from '../components/stepper.js';
import { supabase } from '../utils/supabaseClient.js';

const ETAPAS_CANDIDATO = [
    { id: 1, titulo: 'Dados pessoais' },
    { id: 2, titulo: 'Endereço' }
];

const STYLE_ID_CADASTRO_CANDIDATO = 'estilo-cadastro-candidato-dinamico';

const CSS_CADASTRO_CANDIDATO = `
.cadastro-container {
    width: 100%;
    min-height: 100vh;
    margin: 0;
    padding: 0;
    background-color: var(--bg-light, #f1f5f9);
}

.cadastro-container .cadastro-layout {
    display: grid;
    grid-template-columns: minmax(540px, 56vw) 1fr;
    width: 100%;
    min-height: 100vh;
}

.cadastro-container .painel-esquerdo {
    display: flex;
    justify-content: stretch;
    align-items: stretch;
    width: 100%;
    height: 110vh;
    min-height: 100vh;
    margin: 0;
    padding: 0;
    overflow: hidden;
    background-color: var(--primary-color, #0b57d0);
}

.cadastro-container .painel-esquerdo img {
    display: block;
    width: 100%;
    height: 100%;
    max-width: 100%;
    max-height: 100%;
    margin: 0;
    padding: 0;
    object-fit: fill;
    object-position: center;
}

.cadastro-container .painel-direito {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    align-items: stretch;
    min-width: 0;
    min-height: 100vh;
    padding: 14px 22px;
    background-color: var(--bg-light, #f1f5f9);
}

.cadastro-container .topo-cadastro {
    width: 100%;
}

.cadastro-container .cadastro-card {
    flex: 1 1 auto;
    width: 100%;
    max-width: none;
    margin: 0;
    background-color: var(--bg-white, #ffffff);
    border-radius: 18px;
    padding: 22px 26px 18px;
    box-shadow: 0 4px 20px rgba(15, 23, 42, 0.05);
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    align-items: stretch;
}

.cadastro-container .titulo-cadastro {
    width: 100%;
    font-size: 1.45rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--text-primary, #0f172a);
    line-height: 1.25;
    margin-bottom: 4px;
}

.cadastro-container .descricao-cadastro {
    width: 100%;
    font-size: 0.85rem;
    color: var(--text-secondary, #64748b);
    margin-bottom: 10px;
}

.cadastro-container .cadastro-card .stepper-container {
    width: 100%;
    max-width: 620px;
    margin: 2px auto 12px;
    padding: 0;
}

.cadastro-container .secao-subtitulo {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 10px;
}

.cadastro-container .secao-icone {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background-color: #eff6ff;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.cadastro-container .secao-subtitulo h3 {
    font-size: 0.95rem;
    font-weight: 700;
    color: var(--text-primary, #0f172a);
    line-height: 1.2;
}

.cadastro-container .secao-subtitulo p {
    font-size: 0.78rem;
    color: var(--text-secondary, #64748b);
}

.cadastro-container .cadastro-form,
.cadastro-container .cadastro-form.grade-dois-campos {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px 18px;
    width: 100%;
    max-width: none;
    margin: 0;
}

.cadastro-container .cadastro-form.etapa2-compacta {
    gap: 7px 18px;
}

.cadastro-container .grupo-campo {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    width: 100%;
}

.cadastro-container .grupo-campo.linha-inteira {
    grid-column: 1 / -1;
}

.cadastro-container .grupo-campo label {
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--text-primary, #1e293b);
}

.cadastro-container .asterisco {
    color: #dc2626;
}

.cadastro-container .campo-caixa {
    display: flex;
    align-items: center;
    height: 36px;
    width: 100%;
    min-width: 0;
    background-color: #ffffff;
    border: 1px solid #cbd5e1;
    border-radius: 10px;
    overflow: hidden;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.cadastro-container .etapa2-compacta .campo-caixa {
    height: 32px;
}

.cadastro-container .campo-caixa:focus-within {
    border-color: #1d4ed8;
    box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.12);
}

.cadastro-container .campo-icone {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding-left: 12px;
    padding-right: 4px;
    height: 100%;
    background-color: #ffffff;
    flex-shrink: 0;
    opacity: 0.72;
}

.cadastro-container .campo-caixa .campo-input,
.cadastro-container .campo-caixa input.campo-input,
.cadastro-container .campo-caixa select.campo-input {
    flex: 1 1 auto;
    min-width: 0;
    width: 100%;
    height: 100%;
    padding: 0 10px 0 8px;
    border: none !important;
    border-radius: 0 !important;
    outline: none !important;
    box-shadow: none !important;
    background: transparent !important;
    background-color: transparent !important;
    font-size: 0.85rem;
    color: var(--text-primary, #0f172a);
}

.cadastro-container .campo-caixa input.campo-input[readonly] {
    background-color: #f8fafc !important;
    color: #475569;
    cursor: not-allowed;
}

.cadastro-container .campo-caixa input[type="date"].campo-input {
    position: relative;
    padding-right: 34px !important;
}

.cadastro-container .campo-caixa input[type="date"].campo-input::-webkit-datetime-edit {
    flex: 1 1 auto;
    display: flex;
    align-items: center;
}

.cadastro-container .campo-caixa input[type="date"].campo-input::-webkit-calendar-picker-indicator {
    position: absolute;
    right: 12px;
    top: 50%;
    transform: translateY(-50%);
    margin: 0;
    padding: 0;
    cursor: pointer;
    opacity: 0.72;
    transition: opacity 0.15s ease;
}

.cadastro-container .campo-caixa input[type="date"].campo-input::-webkit-calendar-picker-indicator:hover {
    opacity: 1;
}

.cadastro-container .campo-caixa .campo-input:-webkit-autofill,
.cadastro-container .campo-caixa .campo-input:-webkit-autofill:hover,
.cadastro-container .campo-caixa .campo-input:-webkit-autofill:focus,
.cadastro-container .campo-caixa .campo-input:-webkit-autofill:active {
    -webkit-box-shadow: 0 0 0 1000px #ffffff inset !important;
    box-shadow: 0 0 0 1000px #ffffff inset !important;
    -webkit-text-fill-color: var(--text-primary, #0f172a) !important;
    border-radius: 0 !important;
    transition: background-color 5000s ease-in-out 0s;
}

.cadastro-container .btn-visibilidade {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0 12px;
    height: 100%;
    background-color: #ffffff;
    border: none;
    cursor: pointer;
    flex-shrink: 0;
    opacity: 0.68;
    transition: opacity 0.15s ease;
}

.cadastro-container .btn-visibilidade:hover {
    opacity: 1;
}

.cadastro-container .termos-cadastro {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 2px;
    font-size: 0.78rem;
    color: var(--text-secondary, #475569);
    cursor: pointer;
}

.cadastro-container .termos-cadastro input[type="checkbox"] {
    width: 14px;
    height: 14px;
    flex-shrink: 0;
    accent-color: #1d4ed8;
}

.cadastro-container .link-termo {
    color: #1d4ed8;
    font-weight: 600;
    text-decoration: none;
}

.cadastro-container .link-termo:hover {
    text-decoration: underline;
}

.cadastro-container .acoes-cadastro {
    grid-column: 1 / -1;
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 12px;
    margin-top: 4px;
    width: 100%;
    justify-self: end;
}

.cadastro-container .acoes-cadastro.entre-extremos {
    justify-content: space-between;
}

.cadastro-container .botao-enviar,
.cadastro-container .botao-secundario {
    width: auto;
    min-width: 136px;
    height: 36px;
    padding: 0 22px;
    border-radius: 10px;
    font-size: 0.85rem;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 0.15s ease, border-color 0.15s ease;
}

.cadastro-container .botao-enviar {
    background-color: #1d4ed8;
    color: #ffffff;
    border: none;
}

.cadastro-container .botao-enviar:hover {
    background-color: #1e40af;
}

.cadastro-container .botao-enviar:disabled {
    opacity: 0.65;
    cursor: not-allowed;
}

.cadastro-container .botao-secundario {
    background-color: #ffffff;
    color: var(--text-primary, #1e293b);
    border: 1px solid #cbd5e1;
}

.cadastro-container .botao-secundario:hover {
    background-color: #f8fafc;
    border-color: #94a3b8;
}

@media (max-width: 900px) {
    .cadastro-container {
        height: auto;
        min-height: 100vh;
    }

    .cadastro-container .cadastro-layout {
        grid-template-columns: 1fr;
    }

    .cadastro-container .painel-esquerdo {
        display: none;
    }

    .cadastro-container .painel-direito {
        width: 100%;
        height: auto;
        padding: 12px;
    }

    .cadastro-container .cadastro-card {
        padding: 20px;
    }

    .cadastro-container .cadastro-form,
    .cadastro-container .cadastro-form.grade-dois-campos,
    .cadastro-container .cadastro-form.etapa2-compacta {
        grid-template-columns: 1fr;
    }

    .cadastro-container .acoes-cadastro,
    .cadastro-container .acoes-cadastro.entre-extremos {
        flex-direction: column-reverse;
        align-items: stretch;
    }

    .cadastro-container .botao-enviar,
    .cadastro-container .botao-secundario {
        width: 100%;
    }
}
`;

function ativarEstiloCadastroCandidato() {
    if (document.getElementById(STYLE_ID_CADASTRO_CANDIDATO)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID_CADASTRO_CANDIDATO;
    style.textContent = CSS_CADASTRO_CANDIDATO;
    document.head.appendChild(style);
}

function removerEstiloCadastroCandidato() {
    const style = document.getElementById(STYLE_ID_CADASTRO_CANDIDATO);
    if (style) {
        style.remove();
    }
}

function formatarCPF(valor) {
    const digitos = valor.replace(/\D/g, '').slice(0, 11);
    return digitos
        .replace(/^(\d{3})(\d)/, '$1.$2')
        .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
        .replace(/\.(\d{3})(\d)/, '.$1-$2');
}

function formatarTelefone(valor, tipo = 'Celular') {
    const limite = tipo === 'Celular' ? 11 : 10;
    const digitos = valor.replace(/\D/g, '').slice(0, limite);
    if (digitos.length <= 2) {
        return digitos.length ? `(${digitos}` : '';
    }
    if (digitos.length <= 6) {
        return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
    }
    if (digitos.length <= 10) {
        return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
    }
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
}

function formatarCEP(valor) {
    const digitos = valor.replace(/\D/g, '').slice(0, 8);
    return digitos.replace(/^(\d{5})(\d)/, '$1-$2');
}

function normalizarEmail(valor) {
    return valor.replace(/\s+/g, '').toLowerCase();
}

function validarSenhaForte(senha) {
    if (senha.length < 8) {
        return 'A senha deve ter no mínimo 8 caracteres.';
    }
    if (!/[a-z]/.test(senha)) {
        return 'A senha deve conter pelo menos uma letra minúscula.';
    }
    if (!/[A-Z]/.test(senha)) {
        return 'A senha deve conter pelo menos uma letra maiúscula.';
    }
    if (!/[0-9]/.test(senha)) {
        return 'A senha deve conter pelo menos um número.';
    }
    if (!/[^A-Za-z0-9]/.test(senha)) {
        return 'A senha deve conter pelo menos um símbolo (ex.: @, #, !, $).';
    }
    return '';
}

async function buscarEnderecoPorCEP(cepFormatado) {
    const cepLimpo = cepFormatado.replace(/\D/g, '');
    if (cepLimpo.length !== 8) return null;

    try {
        const resposta = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
        if (!resposta.ok) return null;
        const dados = await resposta.json();
        if (dados.erro) return null;
        return {
            logradouro: dados.logradouro || '',
            bairro: dados.bairro || '',
            cidade: dados.localidade || '',
            estado: (dados.uf || dados.estado || '').toUpperCase()
        };
    } catch {
        return null;
    }
}

async function obterTokenAtual() {
    try {
        if (supabase?.auth?.getSession) {
            const { data } = await supabase.auth.getSession();
            if (data?.session?.access_token) {
                localStorage.setItem('token', data.session.access_token);
                return data.session.access_token;
            }
        }
    } catch {
        // Ignora erro ao consultar sessão
    }

    return localStorage.getItem('token') || '';
}

async function obterDadosSessaoLogada() {
    let email = '';
    let nome = '';

    try {
        localStorage.removeItem('usuario');
        const raw = localStorage.getItem('usuarioLogado');
        if (raw) {
            const parsed = JSON.parse(raw);
            email =
                parsed?.email ||
                parsed?.user?.email ||
                parsed?.user_metadata?.email ||
                '';
            nome =
                parsed?.user_metadata?.full_name ||
                parsed?.user_metadata?.name ||
                parsed?.nome ||
                '';
        }
    } catch {
        // Ignora erro de parse
    }

    try {
        if ((!email || !nome) && supabase?.auth?.getUser) {
            const { data } = await supabase.auth.getUser();
            if (!email && data?.user?.email) {
                email = data.user.email;
            }
            if (!nome && data?.user?.user_metadata) {
                nome =
                    data.user.user_metadata.full_name ||
                    data.user.user_metadata.name ||
                    '';
            }
        }
        if ((!email || !nome) && supabase?.auth?.getSession) {
            const { data } = await supabase.auth.getSession();
            if (!email && data?.session?.user?.email) {
                email = data.session.user.email;
            }
            if (!nome && data?.session?.user?.user_metadata) {
                nome =
                    data.session.user.user_metadata.full_name ||
                    data.session.user.user_metadata.name ||
                    '';
            }
        }
    } catch {
        // Ignora erro de sessão
    }

    return {
        email: normalizarEmail(String(email || '')).trim(),
        nome: String(nome || '').trim()
    };
}

export function renderCadastroCandidato() {
    ativarEstiloCadastroCandidato();

    const fluxoOAuth = sessionStorage.getItem('cadastroOAuthPendente') === 'candidato';

    let etapaAtual = 1;

    const estadoCandidato = {
        dadosPessoais: {
            nome: '',
            email: '',
            cpf: '',
            tipo_telefone: 'Celular',
            telefone: '',
            data_nascimento: '',
            senha: '',
            confirmarSenha: ''
        },
        endereco: {
            cep: '',
            logradouro: '',
            numero: '',
            complemento: '',
            bairro: '',
            cidade: '',
            estado: ''
        }
    };

    const container = document.createElement('div');
    container.className = 'cadastro-container';

    const observer = new MutationObserver(() => {
        if (!document.body.contains(container)) {
            removerEstiloCadastroCandidato();
            observer.disconnect();
        }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    const layout = document.createElement('div');
    layout.className = 'cadastro-layout';

    const painelEsquerdo = document.createElement('div');
    painelEsquerdo.className = 'painel-esquerdo';

    const imagem = document.createElement('img');
    imagem.src = '/assets/images/banner-cadastro-candidato.png';
    imagem.alt = 'ConectaTalent - Sua carreira começa aqui';
    imagem.onerror = () => {
        if (!imagem.dataset.fallbackApplied) {
            imagem.dataset.fallbackApplied = 'true';
            imagem.src = '/assets/images/banner-cadastro.png';
        }
    };
    painelEsquerdo.appendChild(imagem);

    const painelDireito = document.createElement('div');
    painelDireito.className = 'painel-direito';

    const topo = document.createElement('div');
    topo.className = 'topo-cadastro';

    const card = document.createElement('div');
    card.className = 'cadastro-card';

    function aplicarMascarasEtapa1(form) {
        const inputEmail = form.querySelector('input[name="email"]');
        const inputCpf = form.querySelector('input[name="cpf"]');
        const selectTipoTelefone = form.querySelector('select[name="tipo_telefone"]');
        const inputTelefone = form.querySelector('input[name="telefone"]');

        if (inputEmail && !inputEmail.readOnly) {
            inputEmail.addEventListener('input', () => {
                inputEmail.value = normalizarEmail(inputEmail.value);
            });
            inputEmail.addEventListener('blur', () => {
                inputEmail.value = normalizarEmail(inputEmail.value).trim();
            });
        }

        if (inputCpf) {
            inputCpf.setAttribute('inputmode', 'numeric');
            inputCpf.setAttribute('maxlength', '14');
            inputCpf.addEventListener('input', () => {
                inputCpf.value = formatarCPF(inputCpf.value);
            });
        }

        if (inputTelefone) {
            const atualizarFormatoTelefone = () => {
                const tipoAtual = selectTipoTelefone ? selectTipoTelefone.value : 'Celular';
                const isCelular = tipoAtual === 'Celular';
                inputTelefone.placeholder = isCelular ? '(00) 00000-0000' : '(00) 0000-0000';
                inputTelefone.setAttribute('maxlength', isCelular ? '15' : '14');
                inputTelefone.value = formatarTelefone(inputTelefone.value, tipoAtual);
            };

            inputTelefone.setAttribute('inputmode', 'tel');
            atualizarFormatoTelefone();

            inputTelefone.addEventListener('input', atualizarFormatoTelefone);
            if (selectTipoTelefone) {
                selectTipoTelefone.addEventListener('change', atualizarFormatoTelefone);
            }
        }
    }

    function aplicarMascarasEtapa2(form) {
        const inputCep = form.querySelector('input[name="cep"]');
        const inputLogradouro = form.querySelector('input[name="logradouro"]');
        const inputBairro = form.querySelector('input[name="bairro"]');
        const inputCidade = form.querySelector('input[name="cidade"]');
        const inputEstado = form.querySelector('input[name="estado"]');
        const inputNumero = form.querySelector('input[name="numero"]');

        if (!inputCep) return;

        inputCep.setAttribute('inputmode', 'numeric');
        inputCep.setAttribute('maxlength', '9');

        if (inputEstado) {
            inputEstado.setAttribute('maxlength', '2');
            inputEstado.addEventListener('input', () => {
                inputEstado.value = inputEstado.value.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 2);
            });
        }

        let ultimoCepConsultado = '';

        const consultarEPreencher = async () => {
            const cepFormatado = formatarCEP(inputCep.value);
            inputCep.value = cepFormatado;
            const cepLimpo = cepFormatado.replace(/\D/g, '');

            if (cepLimpo.length !== 8 || cepLimpo === ultimoCepConsultado) return;
            ultimoCepConsultado = cepLimpo;

            const enderecoEncontrado = await buscarEnderecoPorCEP(cepFormatado);
            if (!enderecoEncontrado) return;

            if (inputLogradouro && enderecoEncontrado.logradouro) {
                inputLogradouro.value = enderecoEncontrado.logradouro;
            }
            if (inputBairro && enderecoEncontrado.bairro) {
                inputBairro.value = enderecoEncontrado.bairro;
            }
            if (inputCidade && enderecoEncontrado.cidade) {
                inputCidade.value = enderecoEncontrado.cidade;
            }
            if (inputEstado && enderecoEncontrado.estado) {
                inputEstado.value = enderecoEncontrado.estado.slice(0, 2).toUpperCase();
            }

            estadoCandidato.endereco = {
                ...estadoCandidato.endereco,
                cep: cepFormatado,
                logradouro: inputLogradouro ? inputLogradouro.value : estadoCandidato.endereco.logradouro,
                bairro: inputBairro ? inputBairro.value : estadoCandidato.endereco.bairro,
                cidade: inputCidade ? inputCidade.value : estadoCandidato.endereco.cidade,
                estado: inputEstado ? inputEstado.value : estadoCandidato.endereco.estado
            };

            if (inputNumero && !inputNumero.value) {
                inputNumero.focus();
            }
        };

        inputCep.addEventListener('input', () => {
            inputCep.value = formatarCEP(inputCep.value);
            if (inputCep.value.replace(/\D/g, '').length === 8) {
                consultarEPreencher();
            }
        });

        inputCep.addEventListener('blur', consultarEPreencher);
    }

    function sincronizarFormularioAtivo() {
        const formAtivo = card.querySelector('form');
        if (!formAtivo) return;

        const dados = Object.fromEntries(new FormData(formAtivo).entries());
        if (etapaAtual === 1) {
            estadoCandidato.dadosPessoais = {
                ...estadoCandidato.dadosPessoais,
                ...dados,
                email: estadoCandidato.dadosPessoais.email || dados.email || ''
            };
        } else {
            estadoCandidato.endereco = { ...estadoCandidato.endereco, ...dados };
        }
    }

    function montarCabecalhoCard() {
        const titulo = document.createElement('h1');
        titulo.className = 'titulo-cadastro';
        titulo.textContent = 'Cadastro de candidato';

        const descricao = document.createElement('p');
        descricao.className = 'descricao-cadastro';
        descricao.textContent = 'É rápido e fácil. Em poucos passos você já estará pronto para encontrar grandes oportunidades.';

        const stepperWrapper = document.createElement('div');
        stepperWrapper.className = 'stepper-container';
        const stepper = criarStepper({
            etapas: ETAPAS_CANDIDATO,
            etapaAtual,
            onChange: (novaEtapa) => {
                sincronizarFormularioAtivo();
                etapaAtual = novaEtapa;
                renderizarEtapa();
            }
        });
        stepperWrapper.appendChild(stepper);

        const secaoSubtitulo = document.createElement('div');
        secaoSubtitulo.className = 'secao-subtitulo';
        secaoSubtitulo.innerHTML = `
            <div class="secao-icone">
                <img src="/assets/icons/people.svg" alt="" width="16" height="16">
            </div>
            <div>
                <h3>${etapaAtual === 1 ? 'Dados pessoais' : 'Endereço'}</h3>
                <p>${etapaAtual === 1 ? 'Informe seus dados básicos para criar sua conta.' : 'Informe seu endereço para continuarmos com seu cadastro.'}</p>
            </div>
        `;

        card.append(titulo, descricao, stepperWrapper, secaoSubtitulo);
    }

    function renderizarEtapa1() {
        const tipoAtual = estadoCandidato.dadosPessoais.tipo_telefone || 'Celular';
        const form1 = document.createElement('form');
        form1.className = 'cadastro-form grade-dois-campos';
        form1.innerHTML = `
            <div class="grupo-campo">
                <label>Nome completo <span class="asterisco">*</span></label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/person-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="text" name="nome" class="campo-input" value="${estadoCandidato.dadosPessoais.nome}" required>
                </div>
            </div>

            <div class="grupo-campo">
                <label>E-mail <span class="asterisco">*</span></label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/envelope-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="email" name="email" class="campo-input" placeholder="candidato@dominio.com.br" value="${estadoCandidato.dadosPessoais.email}" ${fluxoOAuth ? 'readonly' : ''} required>
                </div>
            </div>

            <div class="grupo-campo">
                <label>CPF <span class="asterisco">*</span></label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/file-earmark-text-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="text" name="cpf" class="campo-input" placeholder="000.000.000-00" value="${formatarCPF(estadoCandidato.dadosPessoais.cpf)}" required>
                </div>
            </div>

            <div class="grupo-campo">
                <label>Tipo de telefone <span class="asterisco">*</span></label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/telephone-cinza.svg" alt="" width="15" height="15"></span>
                    <select name="tipo_telefone" class="campo-input" required>
                        <option value="Celular" ${tipoAtual === 'Celular' ? 'selected' : ''}>Celular</option>
                        <option value="Residencial" ${tipoAtual === 'Residencial' ? 'selected' : ''}>Residencial</option>
                        <option value="Comercial" ${tipoAtual === 'Comercial' ? 'selected' : ''}>Comercial</option>
                    </select>
                </div>
            </div>

            <div class="grupo-campo">
                <label>Telefone <span class="asterisco">*</span></label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/telephone-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="tel" name="telefone" class="campo-input" placeholder="${tipoAtual === 'Celular' ? '(00) 00000-0000' : '(00) 0000-0000'}" value="${formatarTelefone(estadoCandidato.dadosPessoais.telefone, tipoAtual)}" required>
                </div>
            </div>

            <div class="grupo-campo">
                <label>Data de nascimento <span class="asterisco">*</span></label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/calendar-cinza.svg" alt="" width="15" height="15" onerror="this.style.display='none'"></span>
                    <input type="date" name="data_nascimento" class="campo-input" value="${estadoCandidato.dadosPessoais.data_nascimento}" required>
                </div>
            </div>

            <div class="grupo-campo">
                <label>Senha <span class="asterisco">*</span></label>
                <div class="campo-caixa campo-senha">
                    <span class="campo-icone"><img src="/assets/icons/lock-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="password" name="senha" class="campo-input" minlength="8" value="${estadoCandidato.dadosPessoais.senha}" ${fluxoOAuth ? '' : 'required'}>
                    <button type="button" class="btn-visibilidade" data-alvo="senha" aria-label="Mostrar senha">
                        <img src="/assets/icons/eye-slash.svg" alt="" width="15" height="15">
                    </button>
                </div>
            </div>

            <div class="grupo-campo">
                <label>Confirmar senha <span class="asterisco">*</span></label>
                <div class="campo-caixa campo-senha">
                    <span class="campo-icone"><img src="/assets/icons/lock-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="password" name="confirmarSenha" class="campo-input" minlength="8" placeholder="Repita a senha" value="${estadoCandidato.dadosPessoais.confirmarSenha}" ${fluxoOAuth ? '' : 'required'}>
                    <button type="button" class="btn-visibilidade" data-alvo="confirmarSenha" aria-label="Mostrar senha">
                        <img src="/assets/icons/eye-slash.svg" alt="" width="15" height="15">
                    </button>
                </div>
            </div>

            <div class="acoes-cadastro linha-inteira">
                <button type="submit" class="botao-enviar">Continuar</button>
            </div>
        `;

        aplicarMascarasEtapa1(form1);

        const inputEmail = form1.querySelector('input[name="email"]');
        const inputNome = form1.querySelector('input[name="nome"]');
        if (fluxoOAuth && ((inputEmail && !inputEmail.value) || (inputNome && !inputNome.value))) {
            obterDadosSessaoLogada().then(({ email, nome }) => {
                if (inputEmail && email && !inputEmail.value) {
                    inputEmail.value = email;
                    estadoCandidato.dadosPessoais.email = email;
                    inputEmail.dispatchEvent(new Event('input', { bubbles: true }));
                    inputEmail.dispatchEvent(new Event('change', { bubbles: true }));
                }
                if (inputNome && nome && !inputNome.value) {
                    inputNome.value = nome;
                    estadoCandidato.dadosPessoais.nome = nome;
                    inputNome.dispatchEvent(new Event('input', { bubbles: true }));
                    inputNome.dispatchEvent(new Event('change', { bubbles: true }));
                }
            });
        }

        form1.querySelectorAll('.btn-visibilidade').forEach((btn) => {
            btn.addEventListener('click', () => {
                const input = form1.querySelector(`input[name="${btn.dataset.alvo}"]`);
                const icone = btn.querySelector('img');
                if (!input || !icone) return;

                const mostrar = input.type === 'password';
                input.type = mostrar ? 'text' : 'password';
                icone.src = mostrar ? '/assets/icons/eye.svg' : '/assets/icons/eye-slash.svg';
                btn.setAttribute('aria-label', mostrar ? 'Ocultar senha' : 'Mostrar senha');
            });
        });

        form1.addEventListener('submit', (event) => {
            event.preventDefault();
            const dados = Object.fromEntries(new FormData(form1).entries());
            dados.nome = String(dados.nome || '').trim();
            dados.email = normalizarEmail(dados.email || estadoCandidato.dadosPessoais.email || '').trim();
            dados.cpf = formatarCPF(dados.cpf);
            dados.tipo_telefone = String(dados.tipo_telefone || 'Celular').trim();
            dados.telefone = formatarTelefone(dados.telefone, dados.tipo_telefone);

            const senhaInformada = String(dados.senha || '');
            const confirmacaoInformada = String(dados.confirmarSenha || '');

            if (!fluxoOAuth || senhaInformada || confirmacaoInformada) {
                const erroSenha = validarSenhaForte(senhaInformada);
                if (erroSenha) {
                    alert(erroSenha);
                    form1.querySelector('input[name="senha"]')?.focus();
                    return;
                }

                if (senhaInformada !== confirmacaoInformada) {
                    alert('As senhas não coincidem!');
                    form1.querySelector('input[name="confirmarSenha"]')?.focus();
                    return;
                }
            }

            estadoCandidato.dadosPessoais = { ...estadoCandidato.dadosPessoais, ...dados };
            etapaAtual = 2;
            renderizarEtapa();
        });

        card.appendChild(form1);
    }

    function renderizarEtapa2() {
        const form2 = document.createElement('form');
        form2.className = 'cadastro-form grade-dois-campos etapa2-compacta';
        form2.innerHTML = `
            <div class="grupo-campo">
                <label>CEP <span class="asterisco">*</span></label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/mailbox-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="text" name="cep" class="campo-input" placeholder="00000-000" value="${formatarCEP(estadoCandidato.endereco.cep)}" required>
                </div>
            </div>

            <div class="grupo-campo">
                <label>Logradouro <span class="asterisco">*</span></label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/geo-alt-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="text" name="logradouro" class="campo-input" value="${estadoCandidato.endereco.logradouro}" required>
                </div>
            </div>

            <div class="grupo-campo">
                <label>Número <span class="asterisco">*</span></label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/geo-alt-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="text" name="numero" class="campo-input" value="${estadoCandidato.endereco.numero}" required>
                </div>
            </div>

            <div class="grupo-campo">
                <label>Complemento (opcional)</label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/geo-alt-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="text" name="complemento" class="campo-input" value="${estadoCandidato.endereco.complemento}">
                </div>
            </div>

            <div class="grupo-campo">
                <label>Bairro <span class="asterisco">*</span></label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/geo-alt-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="text" name="bairro" class="campo-input" value="${estadoCandidato.endereco.bairro}" required>
                </div>
            </div>

            <div class="grupo-campo">
                <label>Cidade <span class="asterisco">*</span></label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/geo-alt-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="text" name="cidade" class="campo-input" value="${estadoCandidato.endereco.cidade}" required>
                </div>
            </div>

            <div class="grupo-campo linha-inteira">
                <label>Estado (UF) <span class="asterisco">*</span></label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/geo-alt-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="text" name="estado" class="campo-input" placeholder="SP" maxlength="2" value="${estadoCandidato.endereco.estado}" required>
                </div>
            </div>

            <label class="termos-cadastro">
                <input type="checkbox" name="termos" required>
                <span>Li e concordo com os <a href="#termos" class="link-termo">Termos de uso</a> e a <a href="#privacidade" class="link-termo">Política de privacidade</a> do Conecta Talent</span>
            </label>

            <div class="acoes-cadastro entre-extremos linha-inteira">
                <button type="button" id="btn-voltar-etapa1" class="botao-secundario">Voltar</button>
                <button type="submit" id="btn-finalizar-cadastro" class="botao-enviar">Finalizar cadastro</button>
            </div>
        `;

        aplicarMascarasEtapa2(form2);

        form2.querySelectorAll('.link-termo').forEach((link) => {
            link.addEventListener('click', (event) => event.preventDefault());
        });

        form2.querySelector('#btn-voltar-etapa1').addEventListener('click', () => {
            estadoCandidato.endereco = {
                ...estadoCandidato.endereco,
                ...Object.fromEntries(new FormData(form2).entries())
            };
            etapaAtual = 1;
            renderizarEtapa();
        });

        form2.addEventListener('submit', async (event) => {
            event.preventDefault();
            estadoCandidato.endereco = {
                ...estadoCandidato.endereco,
                ...Object.fromEntries(new FormData(form2).entries())
            };

            const btnSubmit = form2.querySelector('#btn-finalizar-cadastro');
            if (btnSubmit) btnSubmit.disabled = true;

            const tipoTelefoneFinal = String(estadoCandidato.dadosPessoais.tipo_telefone || 'Celular').trim();

            const payload = {
                nome: String(estadoCandidato.dadosPessoais.nome || '').trim(),
                email: normalizarEmail(estadoCandidato.dadosPessoais.email).trim(),
                senha: estadoCandidato.dadosPessoais.senha,
                cpf: formatarCPF(estadoCandidato.dadosPessoais.cpf),
                tipo_telefone: tipoTelefoneFinal,
                telefone: formatarTelefone(estadoCandidato.dadosPessoais.telefone, tipoTelefoneFinal),
                data_nascimento: estadoCandidato.dadosPessoais.data_nascimento,
                endereco: {
                    cep: formatarCEP(estadoCandidato.endereco.cep),
                    logradouro: String(estadoCandidato.endereco.logradouro || '').trim(),
                    numero: String(estadoCandidato.endereco.numero || '').trim(),
                    complemento: String(estadoCandidato.endereco.complemento || '').trim() || null,
                    bairro: String(estadoCandidato.endereco.bairro || '').trim(),
                    cidade: String(estadoCandidato.endereco.cidade || '').trim(),
                    estado: String(estadoCandidato.endereco.estado || '').trim().toUpperCase().slice(0, 2)
                }
            };

            try {
                const tokenAtual = await obterTokenAtual();
                const usarCompletarPerfil = fluxoOAuth && Boolean(tokenAtual);
                const endpoint = usarCompletarPerfil
                    ? '/autenticacao/candidato/completar-perfil'
                    : '/autenticacao/cadastro/candidato';

                const headers = {
                    'Content-Type': 'application/json',
                    ...(usarCompletarPerfil ? { Authorization: `Bearer ${tokenAtual}` } : {})
                };

                const resposta = await fetch(endpoint, {
                    method: 'POST',
                    headers,
                    body: JSON.stringify(payload)
                });

                const dados = await resposta.json().catch(() => ({}));

                if (!resposta.ok) {
                    alert(dados.erro || dados.mensagem || 'Erro ao realizar cadastro do candidato.');
                    return;
                }

                if (usarCompletarPerfil) {
                    sessionStorage.removeItem('cadastroOAuthPendente');
                }

                alert(dados.mensagem || 'Cadastro de candidato realizado com sucesso!');
                window.location.hash = usarCompletarPerfil ? '#dashboard-candidato' : '#login';
            } catch {
                alert('Erro ao conectar com o servidor!');
            } finally {
                if (btnSubmit) btnSubmit.disabled = false;
            }
        });

        card.appendChild(form2);
    }

    function renderizarEtapa() {
        card.innerHTML = '';
        montarCabecalhoCard();
        if (etapaAtual === 1) {
            renderizarEtapa1();
        } else {
            renderizarEtapa2();
        }
    }

    renderizarEtapa();

    painelDireito.append(topo, card);
    layout.append(painelEsquerdo, painelDireito);
    container.appendChild(layout);

    return container;
}

export default renderCadastroCandidato;