import { validarCNPJ, normalizarCNPJ, mascararCNPJ } from "../utils/cnpj.js";
import { criarSidebar } from '../components/sidebar.js';

const STYLE_ID_MODAL_FILIAL = 'estilo-modal-adicionar-filial';
const VERMELHO = '#dc2626';
const BORDA = '#cbd5e1';
const API_URL = window.location.origin;
const ROTA_FILIAIS = `${API_URL}/api/filiais`;

const UFS = [
    'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
    'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
    'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
];

function garantirEstiloModal() {
    if (document.getElementById(STYLE_ID_MODAL_FILIAL)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID_MODAL_FILIAL;
    style.textContent = `
        .af-layout {
            display: flex;
            min-height: 100vh;
            width: 100%;
            background: #f1f5f9;
        }
        .af-main {
            flex: 1;
            min-width: 0;
            padding: 20px;
        }
        .af-modal-backdrop {
            position: fixed;
            inset: 0;
            z-index: 9999;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 16px 24px;
            background: rgba(15, 23, 42, 0.55);
            backdrop-filter: blur(2px);
            overflow: hidden;
        }
        .af-modal-dialog {
            width: 100%;
            max-width: 900px;
            background: #ffffff;
            border-radius: 18px;
            border: 1px solid #e2e8f0;
            box-shadow: 0 24px 60px rgba(15, 23, 42, 0.24);
            padding: 26px 32px 22px;
            box-sizing: border-box;
            font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
            color: #0f172a;
        }
        .af-modal-header {
            display: flex;
            flex-direction: column;
            align-items: flex-start;
            gap: 4px;
            margin-bottom: 16px;
        }
        .af-title {
            margin: 0;
            font-size: 1.55rem;
            font-weight: 700;
            letter-spacing: -0.02em;
            color: #0f172a;
            line-height: 1.2;
        }
        .af-subtitle {
            margin: 0;
            font-size: 0.9rem;
            color: #64748b;
            line-height: 1.35;
        }
        .af-erro-geral {
            padding: 8px 12px;
            border-radius: 10px;
            background: #fef2f2;
            border: 1px solid #fecaca;
            color: #b91c1c;
            font-size: 0.82rem;
            margin-bottom: 12px;
        }
        .af-form {
            display: flex;
            flex-direction: column;
            gap: 14px;
        }
        .af-card {
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 14px;
            padding: 18px 20px;
        }
        .af-card-header {
            display: flex;
            align-items: center;
            gap: 12px;
            padding-bottom: 12px;
            margin-bottom: 14px;
            border-bottom: 1px solid #eef2f6;
        }
        .af-card-icon {
            width: 36px;
            height: 36px;
            border-radius: 10px;
            background: #ede9fe;
            color: #4f46e5;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 17px;
            flex-shrink: 0;
        }
        .af-card-title {
            margin: 0;
            font-size: 0.98rem;
            font-weight: 700;
            color: #0f172a;
            line-height: 1.25;
        }
        .af-card-desc {
            margin: 2px 0 0;
            font-size: 0.82rem;
            color: #64748b;
            line-height: 1.3;
        }
        .af-grid-12 {
            display: grid;
            grid-template-columns: repeat(12, minmax(0, 1fr));
            gap: 12px 18px;
        }
        .af-col-2 { grid-column: span 2; }
        .af-col-3 { grid-column: span 3; }
        .af-col-4 { grid-column: span 4; }
        .af-col-5 { grid-column: span 5; }
        .af-col-6 { grid-column: span 6; }
        .af-col-7 { grid-column: span 7; }
        .af-field {
            display: flex;
            flex-direction: column;
            gap: 6px;
            min-width: 0;
        }
        .af-label {
            font-size: 0.88rem;
            font-weight: 600;
            color: #0f172a;
            line-height: 1.25;
        }
        .af-required {
            color: #ef4444;
            margin-left: 2px;
        }
        .af-opcional {
            color: #64748b;
            font-weight: 400;
            font-size: 0.78rem;
            margin-left: 2px;
        }
        .af-input,
        .af-select {
            width: 100%;
            height: 42px;
            padding: 0 14px;
            border: 1px solid #cbd5e1;
            border-radius: 10px;
            background: #ffffff;
            color: #0f172a;
            font-size: 0.92rem;
            box-sizing: border-box;
            font-family: inherit;
            transition: border-color 0.15s ease, box-shadow 0.15s ease;
        }
        .af-input::placeholder {
            color: #94a3b8;
        }
        .af-input:focus,
        .af-select:focus {
            outline: none;
            border-color: #1d4ed8;
            box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.22);
        }
        .af-erro-campo {
            display: none;
            font-size: 0.74rem;
            color: #dc2626;
            line-height: 1.15;
        }
        .af-aviso-info {
            margin-top: 14px;
            padding: 11px 14px;
            border-radius: 10px;
            background: #eff6ff;
            border: 1px solid #bfdbfe;
            color: #1e3a8a;
            font-size: 0.84rem;
            line-height: 1.4;
        }
        .af-footer-actions {
            display: flex;
            justify-content: flex-end;
            align-items: center;
            gap: 12px;
            padding-top: 16px;
            border-top: 1px solid #e2e8f0;
        }
        .af-btn-secondary,
        .af-btn-primary {
            height: 42px;
            padding: 0 20px;
            border-radius: 10px;
            font-size: 0.9rem;
            font-weight: 600;
            cursor: pointer;
            font-family: inherit;
            transition: background-color 0.15s ease, border-color 0.15s ease;
        }
        .af-btn-secondary {
            background: #ffffff;
            color: #0f172a;
            border: 1px solid #cbd5e1;
        }
        .af-btn-secondary:hover:not(:disabled) {
            background: #f8fafc;
        }
        .af-btn-primary {
            background: #1d4ed8;
            color: #ffffff;
            border: 1px solid #1d4ed8;
        }
        .af-btn-primary:hover:not(:disabled) {
            background: #1e40af;
        }
        .af-btn-secondary:disabled,
        .af-btn-primary:disabled {
            opacity: 0.6;
            cursor: not-allowed;
        }
        @media (max-height: 820px) {
            .af-modal-dialog {
                padding: 18px 24px 16px;
                border-radius: 16px;
            }
            .af-modal-header {
                margin-bottom: 10px;
            }
            .af-title {
                font-size: 1.35rem;
            }
            .af-form {
                gap: 10px;
            }
            .af-card {
                padding: 13px 16px;
            }
            .af-card-header {
                padding-bottom: 8px;
                margin-bottom: 10px;
            }
            .af-grid-12 {
                gap: 9px 14px;
            }
            .af-input,
            .af-select {
                height: 36px;
                font-size: 0.86rem;
            }
            .af-aviso-info {
                margin-top: 10px;
                padding: 9px 12px;
                font-size: 0.8rem;
            }
            .af-footer-actions {
                padding-top: 12px;
            }
            .af-btn-secondary,
            .af-btn-primary {
                height: 38px;
            }
        }
        @media (max-width: 760px) {
            .af-modal-backdrop {
                align-items: flex-start;
                overflow-y: auto;
            }
            .af-col-2, .af-col-3, .af-col-4, .af-col-5, .af-col-6, .af-col-7 {
                grid-column: span 12;
            }
        }
    `;
    document.head.appendChild(style);
}

const apenasDigitos = (v) => String(v ?? '').replace(/\D/g, '');

const escapar = (v) => String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const formatarCnpj = mascararCNPJ;

const formatarCep = (v) => {
    const d = apenasDigitos(v).slice(0, 8);
    if (d.length <= 5) return d;
    return d.replace(/^(\d{5})(\d{1,3}).*/, '$1-$2');
};

function obterToken() {
    const chaves = ['token', 'access_token', 'accessToken', 'authToken', 'jwt', 'supabase_token'];

    for (const chave of chaves) {
        const valor = localStorage.getItem(chave);
        if (valor && valor !== 'undefined' && valor !== 'null') return valor;
    }

    for (const chave of ['session', 'sessao', 'usuario', 'usuarioLogado', 'user']) {
        const bruto = localStorage.getItem(chave);
        if (!bruto) continue;
        try {
            const obj = JSON.parse(bruto);
            const token = obj?.access_token || obj?.token || obj?.session?.access_token;
            if (token) return token;
        } catch {
            // ignora valores que não são JSON
        }
    }

    return null;
}

function normalizarFilialInicial(filial) {
    if (!filial) return null;
    const end = filial.endereco || {};
    return {
        id_unidade: filial.id_unidade ?? filial.id ?? null,
        nomeFantasia: filial.nomeFantasia ?? filial.nome_fantasia ?? '',
        cnpj: filial.cnpj ?? '',
        cep: filial.cep ?? end.cep ?? '',
        logradouro: filial.logradouro ?? end.logradouro ?? '',
        numero: filial.numero ?? end.numero ?? '',
        complemento: filial.complemento ?? end.complemento ?? '',
        bairro: filial.bairro ?? end.bairro ?? '',
        cidade: filial.cidade ?? end.cidade ?? '',
        uf: (filial.uf ?? end.estado ?? '').toUpperCase()
    };
}

export async function salvarFilialNoBackend(dados, filialAtual = null) {
    const token = obterToken();

    if (!token) {
        throw new Error('Sessão expirada. Faça login novamente.');
    }

    const idUnidade = filialAtual?.id_unidade ?? filialAtual?.id ?? null;
    const url = idUnidade ? `${ROTA_FILIAIS}/${idUnidade}` : ROTA_FILIAIS;
    const metodo = idUnidade ? 'PUT' : 'POST';

    const payload = {
        nome_fantasia: dados.nomeFantasia,
        cnpj: dados.cnpj,
        endereco: {
            cep: dados.cep,
            logradouro: dados.logradouro,
            numero: dados.numero,
            complemento: dados.complemento || null,
            bairro: dados.bairro,
            cidade: dados.cidade,
            estado: dados.uf
        }
    };

    if (!idUnidade) {
        payload.tipo_estabelecimento = 'Filial';
    }

    const resposta = await fetch(url, {
        method: metodo,
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
    });

    const texto = await resposta.text();
    let json = {};
    try {
        json = texto ? JSON.parse(texto) : {};
    } catch {
        json = {};
    }

    if (!resposta.ok) {
        throw new Error(
            json.erro || json.error || json.message || json.mensagem ||
            `Erro ${resposta.status} ao salvar filial`
        );
    }

    return json;
}

export function abrirModalAdicionarFilial({
    filial = null,
    aoSalvar,
    aoCancelar
} = {}) {
    garantirEstiloModal();

    const dadosIniciais = normalizarFilialInicial(filial);
    const editando = !!dadosIniciais;
    const valor = (campo) => escapar(dadosIniciais?.[campo] ?? '');

    const renderCampo = (id, rotulo, { obrigatorio = true, col = 'af-col-6', placeholder = '', inputmode = '' } = {}) => `
        <div class="af-field ${col}">
            <label for="af-${id}" class="af-label">
                ${rotulo}
                ${obrigatorio
                    ? `<span class="af-required">*</span>`
                    : `<span class="af-opcional">(opcional)</span>`}
            </label>
            <input
                type="text"
                id="af-${id}"
                name="${id}"
                class="af-input"
                value="${valor(id)}"
                placeholder="${escapar(placeholder)}"
                ${inputmode ? `inputmode="${inputmode}"` : ''}
                autocomplete="off"
            />
            <span data-erro="${id}" class="af-erro-campo"></span>
        </div>
    `;

    const opcoesUf = UFS
        .map((uf) => `<option value="${uf}" ${dadosIniciais?.uf === uf ? 'selected' : ''}>${uf}</option>`)
        .join('');

    return new Promise((resolve) => {
        const backdrop = document.createElement('div');
        backdrop.className = 'af-modal-backdrop';
        backdrop.setAttribute('role', 'dialog');
        backdrop.setAttribute('aria-modal', 'true');

        backdrop.innerHTML = `
            <div class="af-modal-dialog">
                <header class="af-modal-header">
                    <h2 class="af-title">${editando ? 'Editar filial' : 'Adicionar filial'}</h2>
                    <p class="af-subtitle">${
                        editando
                            ? 'Atualize os dados da filial e seu endereço para acesso na plataforma.'
                            : 'Cadastre uma nova filial para expandir a operação da empresa na plataforma.'
                    }</p>
                </header>

                <div id="af-erro-geral" class="af-erro-geral" role="alert" style="display:none;"></div>

                <form id="form-adicionar-filial" class="af-form" novalidate>
                    <section class="af-card" aria-labelledby="sec-dados-filial">
                        <div class="af-card-header">
                            <span class="af-card-icon" aria-hidden="true">🏢</span>
                            <div>
                                <h3 id="sec-dados-filial" class="af-card-title">Dados da filial</h3>
                                <p class="af-card-desc">Informe a identificação e o endereço da unidade que será vinculada à empresa.</p>
                            </div>
                        </div>

                        <div class="af-grid-12">
                            ${renderCampo('nomeFantasia', 'Nome fantasia', { col: 'af-col-6', placeholder: 'Ex.: BlueCore Sorocaba' })}
                            ${renderCampo('cnpj', 'CNPJ', { col: 'af-col-6', placeholder: '00.000.000/0000-00', inputmode: 'text' })}

                            ${renderCampo('cep', 'CEP', { col: 'af-col-3', placeholder: '00000-000', inputmode: 'numeric' })}
                            ${renderCampo('logradouro', 'Logradouro', { col: 'af-col-6', placeholder: 'Rua, avenida, travessa...' })}
                            ${renderCampo('numero', 'Número', { col: 'af-col-3', placeholder: '1200 ou S/N' })}

                            ${renderCampo('complemento', 'Complemento', { col: 'af-col-3', obrigatorio: false, placeholder: 'Sala, bloco...' })}
                            ${renderCampo('bairro', 'Bairro', { col: 'af-col-4', placeholder: 'Digite o bairro' })}
                            ${renderCampo('cidade', 'Cidade', { col: 'af-col-3', placeholder: 'Digite a cidade' })}
                            <div class="af-field af-col-2">
                                <label for="af-uf" class="af-label">UF <span class="af-required">*</span></label>
                                <select id="af-uf" name="uf" class="af-select">
                                    <option value="">UF</option>
                                    ${opcoesUf}
                                </select>
                                <span data-erro="uf" class="af-erro-campo"></span>
                            </div>
                        </div>

                        <div class="af-aviso-info">
                            <strong>Importante:</strong> a unidade será vinculada automaticamente à empresa autenticada e o endereço é preenchido ao informar um CEP válido.
                        </div>
                    </section>

                    <div class="af-footer-actions">
                        <button type="button" id="af-cancelar" class="af-btn-secondary">Cancelar</button>
                        <button type="submit" id="af-salvar" class="af-btn-primary">${editando ? 'Salvar alterações' : 'Adicionar filial'}</button>
                    </div>
                </form>
            </div>
        `;

        const $ = (seletor) => backdrop.querySelector(seletor);
        const entrada = (id) => $(`#af-${id}`);
        const form = $('#form-adicionar-filial');
        const btnSalvar = $('#af-salvar');
        const btnCancelar = $('#af-cancelar');
        const erroGeral = $('#af-erro-geral');

        let fechado = false;

        const fechar = (resultado = null) => {
            if (fechado) return;
            fechado = true;
            document.removeEventListener('keydown', onKeyDown);
            backdrop.remove();
            if (!resultado && aoCancelar) aoCancelar();
            resolve(resultado);
        };

        const onKeyDown = (e) => {
            if (e.key === 'Escape' && !btnSalvar.disabled) {
                fechar(null);
            }
        };

        const mostrarErro = (id, mensagem) => {
            const aviso = backdrop.querySelector(`[data-erro="${id}"]`);
            const campoEl = entrada(id);
            if (!aviso || !campoEl) return;
            aviso.textContent = mensagem || '';
            aviso.style.display = mensagem ? 'block' : 'none';
            campoEl.style.borderColor = mensagem ? VERMELHO : BORDA;
        };

        const mostrarErroGeral = (mensagem) => {
            erroGeral.textContent = mensagem || '';
            erroGeral.style.display = mensagem ? 'block' : 'none';
        };

        async function preencherEnderecoPorCep(cepDigitos) {
            if (cepDigitos.length !== 8) return;
            try {
                const resp = await fetch(`https://viacep.com.br/ws/${cepDigitos}/json/`);
                if (!resp.ok) return;
                const end = await resp.json();
                if (end.erro) return;

                if (end.logradouro && !entrada('logradouro').value.trim()) {
                    entrada('logradouro').value = end.logradouro;
                    mostrarErro('logradouro', '');
                }
                if (end.bairro && !entrada('bairro').value.trim()) {
                    entrada('bairro').value = end.bairro;
                    mostrarErro('bairro', '');
                }
                if (end.localidade && !entrada('cidade').value.trim()) {
                    entrada('cidade').value = end.localidade;
                    mostrarErro('cidade', '');
                }
                if (end.uf && !entrada('uf').value) {
                    entrada('uf').value = end.uf.toUpperCase();
                    mostrarErro('uf', '');
                }
            } catch {
                // falha silenciosa no autocomplete de CEP
            }
        }

        entrada('cnpj').value = formatarCnpj(entrada('cnpj').value);
        entrada('cep').value = formatarCep(entrada('cep').value);

        entrada('cnpj').addEventListener('input', (e) => {
            e.target.value = formatarCnpj(e.target.value);
        });

        entrada('cep').addEventListener('input', (e) => {
            e.target.value = formatarCep(e.target.value);
            const digitos = apenasDigitos(e.target.value);
            if (digitos.length === 8) {
                preencherEnderecoPorCep(digitos);
            }
        });

        ['nomeFantasia', 'cnpj', 'cep', 'logradouro', 'numero', 'bairro', 'cidade', 'uf'].forEach((id) => {
            const evento = id === 'uf' ? 'change' : 'input';
            entrada(id).addEventListener(evento, () => mostrarErro(id, ''));
        });

        function lerDados() {
            return {
                nomeFantasia: entrada('nomeFantasia').value.trim(),
                cnpj: normalizarCNPJ(entrada('cnpj').value),
                cep: apenasDigitos(entrada('cep').value),
                logradouro: entrada('logradouro').value.trim(),
                numero: entrada('numero').value.trim(),
                complemento: entrada('complemento').value.trim(),
                bairro: entrada('bairro').value.trim(),
                cidade: entrada('cidade').value.trim(),
                uf: entrada('uf').value
            };
        }

        function validar(dados) {
            let primeiroErro = null;
            const falha = (id, mensagem) => {
                mostrarErro(id, mensagem);
                if (!primeiroErro) primeiroErro = id;
            };

            if (dados.nomeFantasia.length < 2) falha('nomeFantasia', 'Informe o nome fantasia.');
            if (!validarCNPJ(dados.cnpj)) falha('cnpj', 'Informe um CNPJ válido.');
            if (dados.cep.length !== 8) falha('cep', 'Informe um CEP com 8 dígitos.');
            if (!dados.logradouro) falha('logradouro', 'Informe o logradouro.');
            if (!dados.numero) falha('numero', 'Informe o número (ou S/N).');
            if (!dados.bairro) falha('bairro', 'Informe o bairro.');
            if (!dados.cidade) falha('cidade', 'Informe a cidade.');
            if (!dados.uf) falha('uf', 'Selecione o estado.');

            if (primeiroErro) entrada(primeiroErro).focus();
            return !primeiroErro;
        }

        btnCancelar.addEventListener('click', () => fechar(null));
        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop && !btnSalvar.disabled) fechar(null);
        });
        document.addEventListener('keydown', onKeyDown);

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            mostrarErroGeral('');
            const dados = lerDados();
            if (!validar(dados)) return;

            const textoOriginal = btnSalvar.textContent;
            btnSalvar.disabled = true;
            btnCancelar.disabled = true;
            btnSalvar.textContent = 'Salvando...';

            try {
                const resposta = aoSalvar
                    ? await aoSalvar(dados, dadosIniciais)
                    : await salvarFilialNoBackend(dados, dadosIniciais);
                fechar(resposta ?? dados);
            } catch (erro) {
                console.error('Erro ao salvar filial:', erro);
                mostrarErroGeral(erro?.message || 'Não foi possível salvar a filial. Tente novamente.');
                btnSalvar.disabled = false;
                btnCancelar.disabled = false;
                btnSalvar.textContent = textoOriginal;
            }
        });

        document.body.appendChild(backdrop);
        entrada('nomeFantasia').focus();
    });
}

export function renderAdicionarFilial({
    filial = null,
    nomeUsuario = null,
    aoSalvar,
    aoCancelar,
    rotaVoltar = '#gerenciar-filiais'
} = {}) {
    garantirEstiloModal();

    const container = document.createElement('div');
    container.className = 'af-layout';
    container.appendChild(criarSidebar('empresa', nomeUsuario));

    const main = document.createElement('main');
    main.className = 'af-main';
    container.appendChild(main);

    queueMicrotask(async () => {
        const res = await abrirModalAdicionarFilial({ filial, aoSalvar, aoCancelar });
        if (res) {
            window.location.hash = rotaVoltar;
        } else if (!aoCancelar) {
            window.location.hash = rotaVoltar;
        }
    });

    return container;
}