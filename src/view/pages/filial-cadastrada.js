const CSS_HREF = './css/filial-cadastrada.css';
const CHAVE_FILIAL_CADASTRADA = 'conecta_talent_filial_cadastrada';
const CHAVE_NOVA_FILIAL = 'conecta_talent_nova_filial';

const apenasDigitos = (v) => String(v ?? '').replace(/\D/g, '');

const escapar = (v) => String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const formatarCnpj = (v) => {
    const d = apenasDigitos(v);
    if (d.length !== 14) return String(v ?? '');
    return d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
};

const formatarCep = (v) => {
    const d = apenasDigitos(v);
    if (d.length !== 8) return String(v ?? '');
    return d.replace(/^(\d{5})(\d{3})$/, '$1-$2');
};

const iniciais = (nome) => String(nome ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'FL';

const svg = (conteudo, tamanho = 16) =>
    `<svg width="${tamanho}" height="${tamanho}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${conteudo}</svg>`;

const ICONES = {
    check: svg('<path d="M20 6L9 17l-5-5"></path>', 28),
    documento: svg('<rect x="3" y="5" width="18" height="14" rx="2"></rect><path d="M7 10h4M7 14h6M15 10h2"></path>', 14),
    local: svg('<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"></path><circle cx="12" cy="9" r="2.5"></circle>', 14),
    info: svg('<circle cx="12" cy="12" r="9"></circle><path d="M12 8h.01M12 12v4"></path>', 16),
    mais: svg('<path d="M12 5v14M5 12h14"></path>', 14),
    setaDireita: svg('<path d="M5 12h14M13 6l6 6-6 6"></path>', 14)
};

function garantirCss() {
    if (document.querySelector(`link[href="${CSS_HREF}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = CSS_HREF;
    document.head.appendChild(link);
}

function lerFilialCadastrada() {
    try {
        const bruto = sessionStorage.getItem(CHAVE_FILIAL_CADASTRADA);
        if (!bruto) return null;
        return JSON.parse(bruto);
    } catch {
        return null;
    }
}

/**
 * Página de conclusão após cadastrar uma filial.
 *
 * @param {Object} [opcoes]
 * @param {Object|null} [opcoes.filial]
 * @param {() => void} [opcoes.aoCadastrarOutra]
 * @param {() => void} [opcoes.aoIrParaLista]
 * @param {string} [opcoes.rotaLista='#gerenciar-filial']
 * @param {string} [opcoes.rotaAdicionar='#adicionar-filial']
 */
export function renderFilialCadastrada({
    filial = null,
    aoCadastrarOutra,
    aoIrParaLista,
    rotaLista = '#gerenciar-filial',
    rotaAdicionar = '#adicionar-filial'
} = {}) {
    garantirCss();

    const dados = filial || lerFilialCadastrada() || {
        nomeFantasia: 'Filial',
        cnpj: '',
        logradouro: '',
        numero: '',
        complemento: '',
        bairro: '',
        cidade: '',
        uf: '',
        cep: ''
    };

    const cidadeUf = [dados.cidade, dados.uf].filter(Boolean).join(' / ');
    const enderecoResumo = [
        [dados.logradouro, dados.numero].filter(Boolean).join(', '),
        dados.bairro,
        dados.cep ? `CEP ${formatarCep(dados.cep)}` : ''
    ].filter(Boolean).join(' · ');

    const raiz = document.createElement('section');
    raiz.className = 'fc';
    raiz.innerHTML = `
        <nav class="fc-breadcrumb" aria-label="Você está em">
            <a href="${escapar(rotaLista)}">Filiais</a>
            <span>›</span>
            <a href="${escapar(rotaLista)}">Gerenciar filial</a>
            <span>›</span>
            <a href="${escapar(rotaAdicionar)}">Adicionar filial</a>
            <span>›</span>
            <span class="fc-breadcrumb-atual">Concluído</span>
        </nav>

        <div class="fc-card">
            <div class="fc-icone-sucesso" aria-hidden="true">${ICONES.check}</div>

            <h1 class="fc-titulo">Filial cadastrada com sucesso!</h1>
            <p class="fc-subtitulo">
                A filial foi adicionada à empresa e já está disponível no gerenciamento de filiais.<br>
                Você pode continuar cadastrando novas unidades ou acessar a listagem completa.
            </p>

            <div class="fc-resumo">
                <span class="fc-avatar">${escapar(iniciais(dados.nomeFantasia))}</span>
                <div class="fc-resumo-info">
                    <strong class="fc-resumo-nome">${escapar(dados.nomeFantasia)}</strong>
                    <div class="fc-resumo-meta">
                        ${dados.cnpj ? `<span class="fc-meta-item">${ICONES.documento}${escapar(formatarCnpj(dados.cnpj))}</span>` : ''}
                        ${cidadeUf ? `<span class="fc-meta-item">${ICONES.local}${escapar(cidadeUf)}</span>` : ''}
                        ${enderecoResumo ? `<span class="fc-meta-item">${escapar(enderecoResumo)}</span>` : ''}
                    </div>
                </div>
                <span class="fc-badge">Ativa</span>
            </div>

            <div class="fc-aviso" role="note">
                <span class="fc-aviso-icone">${ICONES.info}</span>
                <div class="fc-aviso-texto">
                    <strong>Próximos passos</strong>
                    <p>A unidade já consta na base de filiais da empresa e pode ser consultada, filtrada ou editada a qualquer momento na tela de Gerenciar Filiais.</p>
                </div>
            </div>

            <div class="fc-acoes">
                <button type="button" id="fcCadastrarOutra" class="fc-btn fc-btn--contorno">
                    ${ICONES.mais} Cadastrar outra filial
                </button>
                <button type="button" id="fcIrLista" class="fc-btn fc-btn--primario">
                    Ir para a lista de filiais ${ICONES.setaDireita}
                </button>
            </div>
        </div>
    `;

    raiz.querySelector('#fcCadastrarOutra').addEventListener('click', () => {
        if (aoCadastrarOutra) {
            aoCadastrarOutra();
            return;
        }
        window.location.hash = rotaAdicionar;
    });

    raiz.querySelector('#fcIrLista').addEventListener('click', () => {
        if (aoIrParaLista) {
            aoIrParaLista();
            return;
        }
        window.location.hash = rotaLista;
    });

    return raiz;
}