const CSS_HREF = './css/adicionar-filial.css';
 
const VERMELHO = '#dc2626';
const BORDA = '#cbd5e1';
const API_URL = 'http://localhost:3000';
const ROTA_FILIAIS = `${API_URL}/adicionar/filial`;
 
const UFS = [
    'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
    'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
    'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
];
 
function garantirCss() {
    if (document.querySelector(`link[href="${CSS_HREF}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = CSS_HREF;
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
 
/**
* O login pode salvar a sessão de vários jeitos.
* Tenta chaves comuns e também o objeto de sessão em JSON.
*/
function obterToken() {
    const chaves = ['token', 'access_token', 'accessToken', 'authToken', 'jwt', 'supabase_token'];
 
    for (const chave of chaves) {
        const valor = localStorage.getItem(chave);
        if (valor && valor !== 'undefined' && valor !== 'null') return valor;
    }
 
    for (const chave of ['session', 'sessao', 'usuario', 'user']) {
        const bruto = localStorage.getItem(chave);
        if (!bruto) continue;
        try {
            const obj = JSON.parse(bruto);
            const token = obj?.access_token || obj?.token || obj?.session?.access_token;
            if (token) return token;
        } catch {
            // não é JSON, ignora
        }
    }
 
    return null;
}
 
function obterIdEmpresa() {
    const chaves = ['id_empresa', 'empresa_id', 'idEmpresa'];
 
    for (const chave of chaves) {
        const bruto = localStorage.getItem(chave);
        if (bruto && !Number.isNaN(Number(bruto))) return Number(bruto);
    }
 
    for (const chave of ['usuario', 'user', 'session', 'sessao']) {
        const bruto = localStorage.getItem(chave);
        if (!bruto) continue;
        try {
            const obj = JSON.parse(bruto);
            const id = obj?.id_empresa ?? obj?.empresa_id ?? obj?.user?.id_empresa;
            if (id && !Number.isNaN(Number(id))) return Number(id);
        } catch {
            // ignora
        }
    }
 
    return null;
}
 
const svg = (conteudo, tamanho = 16) =>
    `<svg width="${tamanho}" height="${tamanho}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${conteudo}</svg>`;
 
const ICONES = {
    predio: svg('<rect x="5" y="3" width="14" height="18" rx="2"></rect><path d="M9 8h.01M15 8h.01M9 12h.01M15 12h.01M10 21v-4h4v4"></path>', 16),
    local: svg('<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"></path><circle cx="12" cy="9" r="2.5"></circle>', 16)
};
 
async function salvarFilialNoBackend(dados) {
    const token = obterToken();
    const idEmpresa = obterIdEmpresa();
 
    if (!token) {
        throw new Error('Sessão expirada. Faça login novamente.');
    }
    if (!idEmpresa) {
        throw new Error('Não foi possível identificar a empresa. Faça login novamente.');
    }
 
    const resposta = await fetch(ROTA_FILIAIS, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
            nome_fantasia: dados.nomeFantasia,
            cnpj: dados.cnpj,
            tipo_estabelecimento: 'Filial',
            id_empresa: idEmpresa,
            endereco: {
                cep: dados.cep,
                logradouro: dados.logradouro,
                numero: dados.numero,
                complemento: dados.complemento || null,
                bairro: dados.bairro,
                cidade: dados.cidade,
                estado: dados.uf
            }
        })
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
* Página "Adicionar filial" (também suporta edição caso receba `filial`).
* Devolve um HTMLElement e nunca escreve diretamente no body.
*/
export function renderAdicionarFilial({
    filial = null,
    aoSalvar,
    aoCancelar,
    rotaVoltar = '#gerenciar-filial'
} = {}) {
    garantirCss();
 
    const editando = !!filial;
    const valor = (campo) => escapar(filial?.[campo] ?? '');
 
    const campoInput = (id, rotulo, { obrigatorio = true, largura = 1, placeholder = '', inputmode = '' } = {}) => `
<div class="af-campo" style="grid-column: span ${largura};">
<label for="af-${id}" class="af-rotulo">
                ${rotulo}
                ${obrigatorio
                    ? `<span class="af-obrigatorio">*</span>`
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
>
<span data-erro="${id}" class="af-erro-campo"></span>
</div>
    `;
 
    const opcoesUf = UFS
        .map((uf) => `<option value="${uf}" ${filial?.uf === uf ? 'selected' : ''}>${uf}</option>`)
        .join('');
 
    const raiz = document.createElement('section');
    raiz.className = 'af';
    raiz.innerHTML = `
<header class="af-topo">
<h1 class="af-titulo">${editando ? 'Editar filial' : 'Adicionar filial'}</h1>
<p class="af-subtitulo">${
                editando
                    ? 'Atualize os dados cadastrais e o endereço da filial selecionada.'
                    : 'Cadastre uma nova filial e informe os dados do endereço.'
            }</p>
</header>
 
        <section class="af-secao">
<div class="af-secao-cabecalho">
<span class="af-secao-icone">${ICONES.predio}</span>
<div>
<h2 class="af-secao-titulo">Dados da filial</h2>
<p class="af-secao-desc">Informe os dados de identificação da unidade.</p>
</div>
</div>
 
            <div class="af-grid">
                ${campoInput('nomeFantasia', 'Nome fantasia', { largura: 2, placeholder: 'Ex.: BlueCore Sorocaba' })}
                ${campoInput('cnpj', 'CNPJ', { largura: 2, placeholder: '00.000.000/0000-00', inputmode: 'numeric' })}
</div>
</section>
 
        <section class="af-secao">
<div class="af-secao-cabecalho">
<span class="af-secao-icone">${ICONES.local}</span>
<div>
<h2 class="af-secao-titulo">Endereço</h2>
<p class="af-secao-desc">Defina a localização completa da filial.</p>
</div>
</div>
 
            <div class="af-grid">
                ${campoInput('cep', 'CEP', { placeholder: '00000-000', inputmode: 'numeric' })}
                ${campoInput('logradouro', 'Logradouro', { placeholder: 'Rua, avenida, travessa...' })}
                ${campoInput('numero', 'Número', { placeholder: 'Ex.: 1200 ou S/N' })}
                ${campoInput('complemento', 'Complemento', { obrigatorio: false, placeholder: 'Sala, bloco, andar...' })}
                ${campoInput('bairro', 'Bairro', { placeholder: 'Digite o bairro' })}
                ${campoInput('cidade', 'Cidade', { placeholder: 'Digite a cidade' })}
<div class="af-campo">
<label for="af-uf" class="af-rotulo">Estado <span class="af-obrigatorio">*</span></label>
<select id="af-uf" name="uf" class="af-select">
<option value="">Selecione o estado</option>
                        ${opcoesUf}
</select>
<span data-erro="uf" class="af-erro-campo"></span>
</div>
</div>
</section>
 
        <div id="af-erro-geral" class="af-erro-geral" role="alert"></div>
 
        <div class="af-acoes">
<button type="button" id="af-cancelar" class="af-btn af-btn--cancelar">Cancelar</button>
<button type="button" id="af-salvar" class="af-btn af-btn--salvar">${editando ? 'Salvar alterações' : 'Cadastrar filial'}</button>
</div>
    `;
 
    const $ = (seletor) => raiz.querySelector(seletor);
    const entrada = (id) => $(`#af-${id}`);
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
        const aviso = raiz.querySelector(`[data-erro="${id}"]`);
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
 
    btnCancelar.addEventListener('click', voltar);
 
    btnSalvar.addEventListener('click', async () => {
        mostrarErroGeral('');
        const dados = lerDados();
        if (!validar(dados)) return;
 
        const textoOriginal = btnSalvar.textContent;
        btnSalvar.disabled = true;
        btnSalvar.textContent = 'Salvando...';
 
        try {
            if (aoSalvar) {
                await aoSalvar(dados, filial ?? null);
            } else {
                await salvarFilialNoBackend(dados);
            }
            window.location.hash = rotaVoltar;
        } catch (erro) {
            console.error('Erro ao salvar filial:', erro);
            mostrarErroGeral(erro?.message || 'Não foi possível salvar a filial. Tente novamente.');
            btnSalvar.disabled = false;
            btnSalvar.textContent = textoOriginal;
        }
    });
 
    return raiz;
}