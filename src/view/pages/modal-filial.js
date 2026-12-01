import { criarModal } from '../components/modal.js';

const AZUL = '#1a3bc2';
const AZUL_HOVER = '#152f9c';
const VERMELHO = '#dc2626';
const BORDA = '#cbd5e1';

const ROTULO = 'font-size: 0.75rem; font-weight: 700; color: #0f172a;';
const CAMPO = `width: 100%; box-sizing: border-box; height: 40px; padding: 0 0.75rem; border: 1px solid ${BORDA}; border-radius: 8px; background-color: #ffffff; font-family: inherit; font-size: 0.8rem; color: #0f172a; outline: none;`;
const BASE_BTN = 'height: 40px; padding: 0 1.5rem; border-radius: 8px; font-family: inherit; font-size: 0.8rem; font-weight: 600; cursor: pointer; box-sizing: border-box; transition: background-color 0.2s;';

const UFS = [
    'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
    'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
    'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
];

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

/**
- Formulário de filial (cadastro e edição).
- @param {Object} opcoes
- @param {Object|null} [opcoes.filial] se informado, abre em modo edição
- @param {(dados: {nomeFantasia: string, cnpj: string, cep: string, logradouro: string, numero: string, complemento: string, bairro: string, cidade: string, uf: string}) => (void|Promise<void>)} [opcoes.aoSalvar]
- @param {() => void} [opcoes.aoCancelar] X, fundo e botão Cancelar
 */
export function renderModalFilial({ filial = null, aoSalvar, aoCancelar } = {}) {
    const editando = !!filial;
    const valor = (campo) => escapar(filial?.[campo] ?? '');

    const campo = (id, rotulo, { obrigatorio = true, largura = 1, placeholder = '', inputmode = '' } = {}) => `
        <div style="grid-column: span ${largura}; display: flex; flex-direction: column; gap: 0.35rem;">
            <label for="mf-${id}" style="${ROTULO}">${rotulo}${obrigatorio ? ` <span style="color: ${VERMELHO};">*</span>` : ' <span style="font-weight: 400; color: #94a3b8;">(opcional)</span>'}</label>
            <input type="text" id="mf-${id}" name="${id}" value="${valor(id)}" placeholder="${placeholder}" ${inputmode ? `inputmode="${inputmode}"` : ''} autocomplete="off" style="${CAMPO}">
            <span data-erro="${id}" style="display: none; font-size: 0.68rem; color: ${VERMELHO};"></span>
        </div>
    `;

    const opcoesUf = UFS
        .map((uf) => `<option value="${uf}" ${filial?.uf === uf ? 'selected' : ''}>${uf}</option>`)
        .join('');

    const conteudoHTML = `
        <style>
            .mf-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
            @media (max-width: 560px) { .mf-grid > div { grid-column: span 2 !important; } }
        </style>
        <div style="display: flex; flex-direction: column; gap: 1.1rem; font-family: 'Inter', sans-serif;">
            <div style="display: flex; flex-direction: column; gap: 0.4rem; padding-right: 2rem;">
                <h2 style="margin: 0; font-size: 1.4rem; font-weight: 700; color: #0f172a;">${editando ? 'Editar filial' : 'Nova filial'}</h2>
                <p style="margin: 0; font-size: 0.78rem; color: #64748b;">Informe os dados da filial e o endereço.</p>
            </div>

            <div class="mf-grid">
                ${campo('nomeFantasia', 'Nome fantasia', { largura: 2, placeholder: 'Ex.: BlueCore Sorocaba' })}
                ${campo('cnpj', 'CNPJ', { placeholder: '00.000.000/0000-00', inputmode: 'numeric' })}
                ${campo('cep', 'CEP', { placeholder: '00000-000', inputmode: 'numeric' })}
                ${campo('logradouro', 'Logradouro', { largura: 2, placeholder: 'Rua, avenida, travessa...' })}
                ${campo('numero', 'Número', { placeholder: 'Ex.: 1200 ou S/N' })}
                ${campo('complemento', 'Complemento', { obrigatorio: false, placeholder: 'Sala, bloco, andar...' })}
                ${campo('bairro', 'Bairro')}
                ${campo('cidade', 'Cidade')}
                <div style="display: flex; flex-direction: column; gap: 0.35rem;">
                    <label for="mf-uf" style="${ROTULO}">Estado <span style="color: ${VERMELHO};">*</span></label>
                    <select id="mf-uf" name="uf" style="${CAMPO} cursor: pointer;">
                        <option value="">Selecione</option>
                        ${opcoesUf}
                    </select>
                    <span data-erro="uf" style="display: none; font-size: 0.68rem; color: ${VERMELHO};"></span>
                </div>
            </div>

            <span id="mf-erro-geral" style="display: none; font-size: 0.75rem; color: ${VERMELHO};"></span>

            <div style="display: flex; justify-content: flex-end; gap: 0.75rem; padding-top: 1rem; border-top: 1px solid #e2e8f0;">
                <button type="button" id="mf-cancelar" style="${BASE_BTN} background-color: #ffffff; border: 1.5px solid ${AZUL}; color: ${AZUL};">
                    Cancelar
                </button>
                <button type="button" id="mf-salvar" style="${BASE_BTN} background-color: ${AZUL}; border: 1.5px solid ${AZUL}; color: #ffffff;">
                    ${editando ? 'Salvar alterações' : 'Cadastrar filial'}
                </button>
            </div>
        </div>
    `;

    const fecharPadrao = () => { if (aoCancelar) aoCancelar(); };

    const modal = criarModal({
        conteudoHTML,
        aoFechar: fecharPadrao
    });

    const caixa = modal.querySelector('.modal-conteudo');
    caixa.classList.add('modal-compacto');
    caixa.style.maxWidth = '640px';
    caixa.style.maxHeight = '92vh';
    caixa.style.overflowY = 'auto';

    const $ = (seletor) => modal.querySelector(seletor);
    const entrada = (id) => $(`#mf-${id}`);
    const btnSalvar = $('#mf-salvar');
    const btnCancelar = $('#mf-cancelar');
    const erroGeral = $('#mf-erro-geral');

    const mostrarErro = (id, mensagem) => {
        const aviso = modal.querySelector(`[data-erro="${id}"]`);
        const campoEl = entrada(id);
        aviso.textContent = mensagem || '';
        aviso.style.display = mensagem ? 'block' : 'none';
        campoEl.style.borderColor = mensagem ? VERMELHO : BORDA;
    };

    entrada('cnpj').value = formatarCnpj(entrada('cnpj').value);
    entrada('cep').value = formatarCep(entrada('cep').value);
    entrada('cnpj').addEventListener('input', (e) => { e.target.value = formatarCnpj(e.target.value); });
    entrada('cep').addEventListener('input', (e) => { e.target.value = formatarCep(e.target.value); });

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

    btnSalvar.addEventListener('mouseenter', () => { if (!btnSalvar.disabled) btnSalvar.style.backgroundColor = AZUL_HOVER; });
    btnSalvar.addEventListener('mouseleave', () => { if (!btnSalvar.disabled) btnSalvar.style.backgroundColor = AZUL; });
    btnCancelar.addEventListener('mouseenter', () => btnCancelar.style.backgroundColor = '#eff3ff');
    btnCancelar.addEventListener('mouseleave', () => btnCancelar.style.backgroundColor = '#ffffff');

    btnCancelar.addEventListener('click', () => {
        modal.remove();
        fecharPadrao();
    });

    btnSalvar.addEventListener('click', async () => {
        erroGeral.style.display = 'none';
        const dados = lerDados();
        if (!validar(dados)) return;

        const textoOriginal = btnSalvar.textContent;
        btnSalvar.disabled = true;
        btnSalvar.textContent = 'Salvando...';

        try {
            if (aoSalvar) await aoSalvar(dados);
            modal.remove();
        } catch (erro) {
            console.error('Erro ao salvar filial:', erro);
            erroGeral.textContent = 'Não foi possível salvar a filial. Tente novamente.';
            erroGeral.style.display = 'block';
            btnSalvar.disabled = false;
            btnSalvar.textContent = textoOriginal;
        }
    });

    return modal;
}

export function abrirModalFilial(opcoes = {}) {
    const modal = renderModalFilial(opcoes);
    document.body.appendChild(modal);
    return modal;
}