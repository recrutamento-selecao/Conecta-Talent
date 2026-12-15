import { criarSidebar } from '../components/sidebar.js';

const CSS_MEUS_DADOS_HREF = './css/meus-dados-empresa.css';
const VERMELHO = '#dc2626';
const BORDA = '#cbd5e1';
const API_URL = window.location.origin;
const ROTA_FILIAIS = `${API_URL}/adicionar/filial`;

const UFS = [
    'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
    'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
    'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
];

function garantirEstiloBase() {
    if (document.querySelector(`link[href="${CSS_MEUS_DADOS_HREF}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = CSS_MEUS_DADOS_HREF;
    document.head.appendChild(link);
}

const apenasDigitos = (v) => String(v ?? '').replace(/\D/g, '');

const escapar = (v) => String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const formatarCnpj = (v) => {
    const d = apenasDigitos(v).slice(0, 14);
    if (d.length <= 2) return d;
    if (d.length <= 5) return d.replace(/^(\d{2})(\d+)/, '$1.$2');
    if (d.length <= 8) return d.replace(/^(\d{2})(\d{3})(\d+)/, '$1.$2.$3');
    if (d.length <= 12) return d.replace(/^(\d{2})(\d{3})(\d{3})(\d+)/, '$1.$2.$3/$4');
    return d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{1,2}).*/, '$1.$2.$3/$4-$5');
};

const formatarCep = (v) => {
    const d = apenasDigitos(v).slice(0, 8);
    if (d.length <= 5) return d;
    return d.replace(/^(\d{5})(\d{1,3}).*/, '$1-$2');
};

const validarCnpj = (cnpj) => {
    const d = apenasDigitos(cnpj);
    if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;

    const calcDigito = (base, pesos) => {
        const soma = base.split('').reduce((acc, num, idx) => acc + Number(num) * pesos[idx], 0);
        const resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    };

    const pesos1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const pesos2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

    const dig1 = calcDigito(d.slice(0, 12), pesos1);
    const dig2 = calcDigito(d.slice(0, 12) + dig1, pesos2);

    return d.endsWith(`${dig1}${dig2}`);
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

/**
 * Envia o cadastro (POST) ou atualização (PUT) da filial para o back-end.
 * O id_empresa é resolvido no back-end pelo token autenticado.
 */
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

/**
 * Página "Adicionar filial" no mesmo padrão da tela "Dados da empresa".
 */
export function renderAdicionarFilial({
    filial = null,
    nomeUsuario = null,
    aoSalvar,
    aoCancelar,
    rotaVoltar = '#dados-empresa'
} = {}) {
    garantirEstiloBase();

    const dadosIniciais = normalizarFilialInicial(filial);
    const editando = !!dadosIniciais;
    const valor = (campo) => escapar(dadosIniciais?.[campo] ?? '');

    const renderCampo = (id, rotulo, { obrigatorio = true, classeExtra = '', placeholder = '', inputmode = '' } = {}) => `
        <div class="de-field ${classeExtra}">
            <label for="af-${id}" class="de-label">
                ${rotulo}
                ${obrigatorio
                    ? `<span class="de-required">*</span>`
                    : `<span style="color:#64748b;font-weight:400;font-size:12px;">(opcional)</span>`}
            </label>
            <input
                type="text"
                id="af-${id}"
                name="${id}"
                class="de-input"
                value="${valor(id)}"
                placeholder="${escapar(placeholder)}"
                ${inputmode ? `inputmode="${inputmode}"` : ''}
                autocomplete="off"
            />
            <span data-erro="${id}" style="display:none;font-size:12px;color:${VERMELHO};"></span>
        </div>
    `;

    const opcoesUf = UFS
        .map((uf) => `<option value="${uf}" ${dadosIniciais?.uf === uf ? 'selected' : ''}>${uf}</option>`)
        .join('');

    const container = document.createElement('div');
    container.className = 'pagina-layout-dashboard de-layout';

    const sidebar = criarSidebar('empresa', nomeUsuario);
    container.appendChild(sidebar);

    const main = document.createElement('main');
    main.className = 'conteudo-principal de-main';
    container.appendChild(main);

    main.innerHTML = `
        <header class="de-header">
            <div>
                <h1 class="de-title">${editando ? 'Editar filial' : 'Adicionar filial'}</h1>
                <p class="de-subtitle">${
                    editando
                        ? 'Atualize as informações cadastrais e o endereço da filial selecionada.'
                        : 'Gerencie as informações cadastrais, identificação e endereço da nova filial.'
                }</p>
            </div>
        </header>

        <div id="af-erro-geral" class="de-feedback de-feedback--erro" role="alert" style="display:none;"></div>

        <form id="form-adicionar-filial" class="de-form" novalidate>
            <section class="de-card" aria-labelledby="sec-identificacao-filial">
                <div class="de-card-header">
                    <h2 id="sec-identificacao-filial" class="de-card-title">
                        <span class="de-card-icon" aria-hidden="true">🏢</span>
                        Identificação da filial
                    </h2>
                    <p class="de-card-desc">Dados principais de identificação da unidade.</p>
                </div>

                <div class="de-grid-2">
                    ${renderCampo('nomeFantasia', 'Nome fantasia', { placeholder: 'Ex.: BlueCore Sorocaba' })}
                    ${renderCampo('cnpj', 'CNPJ', { placeholder: '00.000.000/0000-00', inputmode: 'numeric' })}
                </div>
            </section>

            <section class="de-card" aria-labelledby="sec-endereco-filial">
                <div class="de-card-header">
                    <h2 id="sec-endereco-filial" class="de-card-title">
                        <span class="de-card-icon" aria-hidden="true">📍</span>
                        Endereço da filial
                    </h2>
                    <p class="de-card-desc">Localização física vinculada à unidade da empresa.</p>
                </div>

                <div class="de-grid-endereco">
                    ${renderCampo('cep', 'CEP', { classeExtra: 'de-span-2', placeholder: '00000-000', inputmode: 'numeric' })}
                    ${renderCampo('logradouro', 'Logradouro', { classeExtra: 'de-span-6', placeholder: 'Rua, avenida, travessa...' })}
                    ${renderCampo('numero', 'Número', { classeExtra: 'de-span-2', placeholder: 'Ex.: 1200 ou S/N' })}
                    ${renderCampo('complemento', 'Complemento', { classeExtra: 'de-span-2', obrigatorio: false, placeholder: 'Sala, bloco, andar...' })}
                    ${renderCampo('bairro', 'Bairro', { classeExtra: 'de-span-5', placeholder: 'Digite o bairro' })}
                    ${renderCampo('cidade', 'Cidade', { classeExtra: 'de-span-5', placeholder: 'Digite a cidade' })}
                    <div class="de-field de-span-2">
                        <label for="af-uf" class="de-label">Estado (UF) <span class="de-required">*</span></label>
                        <select id="af-uf" name="uf" class="de-select">
                            <option value="">Selecione</option>
                            ${opcoesUf}
                        </select>
                        <span data-erro="uf" style="display:none;font-size:12px;color:${VERMELHO};"></span>
                    </div>
                </div>
            </section>

            <div class="de-footer-actions">
                <button type="button" id="af-cancelar" class="de-btn-secondary">Cancelar</button>
                <button type="submit" id="af-salvar" class="de-btn-primary">${editando ? 'Salvar alterações' : 'Adicionar filial'}</button>
            </div>
        </form>
    `;

    const $ = (seletor) => main.querySelector(seletor);
    const entrada = (id) => $(`#af-${id}`);
    const form = $('#form-adicionar-filial');
    const btnSalvar = $('#af-salvar');
    const btnCancelar = $('#af-cancelar');
    const erroGeral = $('#af-erro-geral');

    const voltar = () => {
        if (aoCancelar) {
            aoCancelar();
            return;
        }
        window.location.hash = rotaVoltar;
    };

    const mostrarErro = (id, mensagem) => {
        const aviso = main.querySelector(`[data-erro="${id}"]`);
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
            cnpj: apenasDigitos(entrada('cnpj').value),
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
        if (!validarCnpj(dados.cnpj)) falha('cnpj', 'Informe um CNPJ válido.');
        if (dados.cep.length !== 8) falha('cep', 'Informe um CEP com 8 dígitos.');
        if (!dados.logradouro) falha('logradouro', 'Informe o logradouro.');
        if (!dados.numero) falha('numero', 'Informe o número (ou S/N).');
        if (!dados.bairro) falha('bairro', 'Informe o bairro.');
        if (!dados.cidade) falha('cidade', 'Informe a cidade.');
        if (!dados.uf) falha('uf', 'Selecione o estado.');

        if (primeiroErro) entrada(primeiroErro).focus();
        return !primeiroErro;
    }

    btnCancelar.addEventListener('click', voltar);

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
            if (aoSalvar) {
                await aoSalvar(dados, dadosIniciais);
            } else {
                await salvarFilialNoBackend(dados, dadosIniciais);
            }
            window.location.hash = rotaVoltar;
        } catch (erro) {
            console.error('Erro ao salvar filial:', erro);
            mostrarErroGeral(erro?.message || 'Não foi possível salvar a filial. Tente novamente.');
            btnSalvar.disabled = false;
            btnCancelar.disabled = false;
            btnSalvar.textContent = textoOriginal;
        }
    });

    return container;
}