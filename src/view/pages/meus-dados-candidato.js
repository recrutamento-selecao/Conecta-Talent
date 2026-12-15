import { criarSidebar } from '../components/sidebar.js';
import { criarFormularioDinamico } from '../components/form.js';
import { criarStepper } from '../components/stepper.js';

const STORAGE_KEY_PERFIL_BASE = 'conecta_talent_perfil_candidato_v1';

const LISTA_IDIOMAS = [
    'Português',
    'Inglês',
    'Espanhol',
    'Francês',
    'Alemão',
    'Italiano',
    'Japonês',
    'Mandarim',
    'Coreano',
    'Russo',
    'Árabe',
    'Holandês',
    'Sueco',
    'Norueguês',
    'Dinamarquês',
    'Polonês',
    'Turco',
    'Grego',
    'Hebraico',
    'Hindi',
    'Bengali',
    'Tailandês',
    'Vietnamita',
    'Indonésio',
    'Malaio',
    'Húngaro',
    'Tcheco',
    'Romeno',
    'Finlandês',
    'Ucraniano',
    'Libras'
];

let timerAutosave = null;
let chaveStorageAtiva = null;

function obterTokenAutenticacao() {
    return (
        localStorage.getItem('token') ||
        localStorage.getItem('access_token') ||
        sessionStorage.getItem('token') ||
        sessionStorage.getItem('access_token') ||
        ''
    );
}

function obterHeadersAuth() {
    const token = obterTokenAutenticacao();
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
}

function decodificarJwtPayload(token = '') {
    try {
        const partes = String(token || '').split('.');
        if (partes.length < 2) return null;
        const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');
        const json = decodeURIComponent(
            atob(base64)
                .split('')
                .map((c) => `%${(`00${c.charCodeAt(0).toString(16)}`).slice(-2)}`)
                .join('')
        );
        return JSON.parse(json);
    } catch (_) {
        return null;
    }
}

function lerUsuarioSalvoNoStorage() {
    const chaves = ['usuario', 'user', 'dadosUsuario', 'usuarioLogado'];
    for (const chave of chaves) {
        for (const store of [localStorage, sessionStorage]) {
            try {
                const bruto = store.getItem(chave);
                if (!bruto) continue;
                const parsed = JSON.parse(bruto);
                const obj = parsed?.usuario || parsed?.user || parsed;
                if (obj && typeof obj === 'object') {
                    return obj;
                }
            } catch (_) {
                // Ignora JSON inválido ou storage bloqueado
            }
        }
    }
    return null;
}

function normalizarIdentificadorUsuario(identificador) {
    const limpo = String(identificador || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9@._-]/g, '_');
    return limpo || 'anonimo';
}

function resolverIdentificadorUsuarioLocal() {
    const userStorage = lerUsuarioSalvoNoStorage();
    const idStorage =
        userStorage?.id_usuario ||
        userStorage?.id ||
        userStorage?.sub ||
        userStorage?.id_candidato ||
        userStorage?.email;

    if (idStorage) {
        return normalizarIdentificadorUsuario(idStorage);
    }

    const token = obterTokenAutenticacao();
    const jwt = decodificarJwtPayload(token);
    const idJwt = jwt?.sub || jwt?.id_usuario || jwt?.user_id || jwt?.email;

    return normalizarIdentificadorUsuario(idJwt || 'anonimo');
}

function obterStorageKeyPerfil(identificadorCustom = null) {
    const id = identificadorCustom
        ? normalizarIdentificadorUsuario(identificadorCustom)
        : resolverIdentificadorUsuarioLocal();

    chaveStorageAtiva = id;
    return `${STORAGE_KEY_PERFIL_BASE}_${id}`;
}

function migrarStorageSeNecessario(novaChaveCompleta, stateAtual) {
    try {
        const chaveAnterior = `${STORAGE_KEY_PERFIL_BASE}_${chaveStorageAtiva || resolverIdentificadorUsuarioLocal()}`;
        if (chaveAnterior !== novaChaveCompleta) {
            const brutoAnterior = localStorage.getItem(chaveAnterior);
            const brutoNovo = localStorage.getItem(novaChaveCompleta);
            if (!brutoNovo && brutoAnterior) {
                localStorage.setItem(novaChaveCompleta, brutoAnterior);
            }
            if (chaveAnterior.endsWith('_anonimo')) {
                localStorage.removeItem(chaveAnterior);
            }
        }
        chaveStorageAtiva = novaChaveCompleta.replace(`${STORAGE_KEY_PERFIL_BASE}_`, '');
        window.perfilCandidatoStateOwner = chaveStorageAtiva;
        localStorage.setItem(novaChaveCompleta, JSON.stringify(stateAtual));
    } catch (_) {
        // Ignora falhas de storage
    }
}

function formatarDataParaBr(dataIso = '') {
    const texto = String(dataIso || '').trim();
    const matchIso = /^(\d{4})-(\d{2})-(\d{2})/.exec(texto);
    if (matchIso) {
        return `${matchIso[3]}/${matchIso[2]}/${matchIso[1]}`;
    }
    return texto;
}

function formatarDataParaIso(dataBr = '') {
    const texto = String(dataBr || '').trim();
    const matchBr = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto);
    if (matchBr) {
        return `${matchBr[3]}-${matchBr[2]}-${matchBr[1]}`;
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
        return texto;
    }
    return null;
}

function formatarTelefoneBr(telObj) {
    if (!telObj) return '';
    const tel = telObj.telefone || telObj;
    const ddd = String(tel.ddd || '').replace(/\D/g, '');
    const num = String(tel.numero || '').replace(/\D/g, '');
    if (!ddd || !num) return '';
    if (num.length === 9) {
        return `(${ddd}) ${num.slice(0, 5)}-${num.slice(5)}`;
    }
    if (num.length === 8) {
        return `(${ddd}) ${num.slice(0, 4)}-${num.slice(4)}`;
    }
    return `(${ddd}) ${num}`;
}

function extrairEmailUsuarioLogado(payload = {}) {
    const userStorage = lerUsuarioSalvoNoStorage();
    const token = obterTokenAutenticacao();
    const jwt = decodificarJwtPayload(token);

    return (
        payload.email ||
        payload.candidato?.email ||
        payload.metadata?.email ||
        userStorage?.email ||
        jwt?.email ||
        ''
    );
}

function resolverTelefonesApi(telefones = []) {
    const lista = Array.isArray(telefones) ? telefones.filter(Boolean) : [];
    if (!lista.length) {
        return { celularFormatado: '', fixoFormatado: '' };
    }

    const normalizarTipo = (t) => String(t?.tipo_telefone || '').trim().toLowerCase();

    const itemCelular = lista.find(t =>
        ['celular', 'movel', 'móvel', 'whatsapp', 'pessoal'].includes(normalizarTipo(t))
    );
    const itemFixo = lista.find(t =>
        ['fixo', 'residencial', 'comercial', 'telefone'].includes(normalizarTipo(t)) && t !== itemCelular
    );

    let celularEscolhido = itemCelular;
    let fixoEscolhido = itemFixo;

    if (!celularEscolhido && !fixoEscolhido && lista.length === 1) {
        celularEscolhido = lista[0];
    } else if (!celularEscolhido && lista.length > 1 && !fixoEscolhido) {
        celularEscolhido = lista[0];
        fixoEscolhido = lista[1];
    }

    return {
        celularFormatado: celularEscolhido ? formatarTelefoneBr(celularEscolhido) : '',
        fixoFormatado: fixoEscolhido ? formatarTelefoneBr(fixoEscolhido) : ''
    };
}

function mapearFormacaoBancoParaItem(formacao = {}) {
    const curso = String(formacao.curso || '').trim();
    const nivel = String(formacao.nivel || '').trim();
    const instituicao = String(formacao.instituicao || '').trim();
    const status = String(formacao.status_formacao || '').trim();
    const obs = String(formacao.descricao_formacao || '').trim();
    const iniBr = formatarDataParaBr(formacao.data_inicio);
    const fimBr = formatarDataParaBr(formacao.data_fim);

    const emAndamento = status.toLowerCase() === 'em andamento';
    const descricaoPadrao = `${curso} — ${instituicao}`;
    const obsExibir = obs && obs !== descricaoPadrao ? obs : '';

    return {
        id_formacao: formacao.id_formacao,
        raw: formacao,
        titulo: `${curso}${nivel ? ` (${nivel})` : ''}`,
        subtitulo: `${instituicao}${status ? ` • ${status}` : ''}${obsExibir ? ` — ${obsExibir}` : ''}`,
        periodo: `${iniBr} - ${emAndamento ? 'Cursando atualmente' : (fimBr || 'Não informada')}`
    };
}

function mapearExperienciaBancoParaItem(experiencia = {}) {
    const cargo = String(experiencia.cargo || '').trim();
    const empresa = String(experiencia.empresa || '').trim();
    const contrato = String(experiencia.tipo_contrato || '').trim();
    const atual = Boolean(experiencia.emprego_atual);
    const obs = String(experiencia.descricao_experiencia || '').trim();
    const iniBr = formatarDataParaBr(experiencia.data_inicio);
    const fimBr = formatarDataParaBr(experiencia.data_fim);

    return {
        id_experiencia: experiencia.id_experiencia,
        raw: experiencia,
        titulo: `${cargo}${contrato ? ` (${contrato})` : ''}`,
        subtitulo: `${empresa}${obs ? ` — ${obs}` : ''}`,
        periodo: `${iniBr} - ${atual ? 'Trabalho atual' : (fimBr || 'Não informada')}`
    };
}

function mapearCertificadoBancoParaItem(certificado = {}) {
    const nome = String(certificado.nome_certificado || certificado.nome || '').trim();
    const instituicao = String(certificado.instituicao || '').trim();
    const emissaoBr = formatarDataParaBr(certificado.data_emissao);
    const carga = Number(certificado.carga_horaria || 0);
    const extraCarga = carga > 0 ? ` • ${carga}h` : '';
    const codigo = String(certificado.codigo_validacao || '').trim();
    const extraCodigo = codigo ? ` • Cód.: ${codigo}` : '';

    return {
        id_certificado: certificado.id_certificado,
        raw: certificado,
        titulo: nome,
        subtitulo: `${instituicao}${extraCarga}${extraCodigo}`,
        periodo: emissaoBr ? `Emissão: ${emissaoBr}` : ''
    };
}

const obterBandeiraIdioma = (nomeIdioma) => {
    const norm = String(nomeIdioma || '').toLowerCase().trim();
    let codigoPais = '';

    if (norm.includes('português') || norm.includes('portugues')) codigoPais = 'br';
    else if (norm.includes('inglês') || norm.includes('ingles') || norm.includes('english')) codigoPais = 'us';
    else if (norm.includes('espanhol') || norm.includes('spanish')) codigoPais = 'es';
    else if (norm.includes('francês') || norm.includes('frances') || norm.includes('french')) codigoPais = 'fr';
    else if (norm.includes('alemão') || norm.includes('alemao') || norm.includes('german')) codigoPais = 'de';
    else if (norm.includes('italiano') || norm.includes('italian')) codigoPais = 'it';
    else if (norm.includes('japonês') || norm.includes('japones') || norm.includes('japanese')) codigoPais = 'jp';
    else if (norm.includes('mandarim') || norm.includes('chinês') || norm.includes('chines')) codigoPais = 'cn';
    else if (norm.includes('coreano') || norm.includes('korean')) codigoPais = 'kr';
    else if (norm.includes('russo') || norm.includes('russian')) codigoPais = 'ru';
    else if (norm.includes('árabe') || norm.includes('arabe') || norm.includes('arabic')) codigoPais = 'sa';
    else if (norm.includes('holandês') || norm.includes('holandes') || norm.includes('dutch')) codigoPais = 'nl';
    else if (norm.includes('sueco') || norm.includes('swedish')) codigoPais = 'se';
    else if (norm.includes('norueguês') || norm.includes('noruegues')) codigoPais = 'no';
    else if (norm.includes('dinamarquês') || norm.includes('dinamarques')) codigoPais = 'dk';
    else if (norm.includes('polonês') || norm.includes('polones')) codigoPais = 'pl';
    else if (norm.includes('turco') || norm.includes('turkish')) codigoPais = 'tr';
    else if (norm.includes('grego') || norm.includes('greek')) codigoPais = 'gr';
    else if (norm.includes('hebraico') || norm.includes('hebrew')) codigoPais = 'il';
    else if (norm.includes('hindi')) codigoPais = 'in';
    else if (norm.includes('bengali')) codigoPais = 'bd';
    else if (norm.includes('tailandês') || norm.includes('tailandes')) codigoPais = 'th';
    else if (norm.includes('vietnamita')) codigoPais = 'vn';
    else if (norm.includes('indonésio') || norm.includes('indonesio')) codigoPais = 'id';
    else if (norm.includes('malaio')) codigoPais = 'my';
    else if (norm.includes('húngaro') || norm.includes('hungaro')) codigoPais = 'hu';
    else if (norm.includes('tcheco')) codigoPais = 'cz';
    else if (norm.includes('romeno')) codigoPais = 'ro';
    else if (norm.includes('finlandês') || norm.includes('finlandes')) codigoPais = 'fi';
    else if (norm.includes('ucraniano')) codigoPais = 'ua';

    if (codigoPais) {
        return `<img src="https://flagcdn.com/w80/${codigoPais}.png" alt="${nomeIdioma}" class="bandeira-idioma-img">`;
    }

    return `<span class="bandeira-idioma-fallback">🌐</span>`;
};

function mapearIdiomaBancoParaItem(idiomaObj = {}) {
    const nome = String(idiomaObj.nome || idiomaObj.idioma || '').trim();
    const proficiencia = String(idiomaObj.proficiencia || idiomaObj.nivel || '').trim();
    const bandeiraImg = obterBandeiraIdioma(nome);

    return {
        id_idioma: idiomaObj.id_idioma,
        nome,
        proficiencia,
        raw: idiomaObj,
        titulo: `<div class="item-idioma-conteudo">${bandeiraImg}<span>${nome}</span></div>`,
        subtitulo: `Nível: ${proficiencia}`
    };
}

function mapearHabilidadeBancoParaItem(habilidadeObj = {}) {
    const nomeHabilidade = String(
        habilidadeObj.nome_habilidade || habilidadeObj.nome || habilidadeObj.titulo || ''
    ).trim();

    return {
        id_habilidade: habilidadeObj.id_habilidade,
        nome_habilidade: nomeHabilidade,
        raw: habilidadeObj,
        titulo: nomeHabilidade
    };
}

function mapearDiversidadeBancoParaEstado(divObj = {}, atual = {}) {
    return {
        id_diversidade: divObj.id_diversidade ?? atual.id_diversidade ?? null,
        raca: divObj.raca_cor ?? divObj.raca ?? atual.raca ?? '',
        genero: divObj.identidade_genero ?? divObj.genero ?? atual.genero ?? '',
        pcd: divObj.pcd ?? atual.pcd ?? '',
        faixaEtaria: divObj.faixa_etaria ?? divObj.faixaEtaria ?? atual.faixaEtaria ?? '',
        orientacao: divObj.orientacao_sexual ?? divObj.orientacao ?? atual.orientacao ?? '',
        pronomes: divObj.pronomes ?? atual.pronomes ?? '',
        acessibilidade: divObj.acessibilidade ?? atual.acessibilidade ?? ''
    };
}

function criarEstadoInicial() {
    return {
        etapaAtual: 1,
        cadastroConcluido: false,
        dadosPessoais: {
            nome: '', nascimento: '', genero: '', estadoCivil: '',
            cpf: '', rg: '', email: '', celular: '', telefone: '',
            linkedin: '', portfolio: '', fotoUrl: '',
            cep: '', logradouro: '', numero: '', complemento: '',
            bairro: '', cidade: '', estado: ''
        },
        formacoes: [],
        experiencias: [],
        cursos: [],
        idiomas: [],
        habilidades: [],
        diversidade: {
            id_diversidade: null,
            raca: '',
            genero: '',
            pcd: '',
            faixaEtaria: '',
            orientacao: '',
            pronomes: '',
            acessibilidade: ''
        }
    };
}

function carregarEstadoSalvo() {
    const base = criarEstadoInicial();
    const storageKey = obterStorageKeyPerfil();
    const mesmoUsuarioMemoria = window.perfilCandidatoStateOwner === chaveStorageAtiva;
    const atualMemoria = mesmoUsuarioMemoria ? (window.perfilCandidatoState || {}) : {};
    let parsedStorage = {};

    try {
        const bruto = localStorage.getItem(storageKey);
        if (bruto) {
            parsedStorage = JSON.parse(bruto) || {};
        }
    } catch (_) {
        // Ignora falhas de storage em ambientes restritos
    }

    const mesclado = {
        ...base,
        ...parsedStorage,
        ...atualMemoria,
        dadosPessoais: {
            ...base.dadosPessoais,
            ...(parsedStorage.dadosPessoais || {}),
            ...(atualMemoria.dadosPessoais || {})
        },
        diversidade: {
            ...base.diversidade,
            ...(parsedStorage.diversidade || {}),
            ...(atualMemoria.diversidade || {})
        },
        formacoes: Array.isArray(atualMemoria.formacoes) && atualMemoria.formacoes.length
            ? atualMemoria.formacoes
            : (Array.isArray(parsedStorage.formacoes) ? parsedStorage.formacoes : []),
        experiencias: Array.isArray(atualMemoria.experiencias) && atualMemoria.experiencias.length
            ? atualMemoria.experiencias
            : (Array.isArray(parsedStorage.experiencias) ? parsedStorage.experiencias : []),
        cursos: Array.isArray(atualMemoria.cursos) && atualMemoria.cursos.length
            ? atualMemoria.cursos
            : (Array.isArray(parsedStorage.cursos) ? parsedStorage.cursos : []),
        idiomas: Array.isArray(atualMemoria.idiomas) && atualMemoria.idiomas.length
            ? atualMemoria.idiomas
            : (Array.isArray(parsedStorage.idiomas) ? parsedStorage.idiomas : []),
        habilidades: Array.isArray(atualMemoria.habilidades) && atualMemoria.habilidades.length
            ? atualMemoria.habilidades
            : (Array.isArray(parsedStorage.habilidades) ? parsedStorage.habilidades : [])
    };

    window.perfilCandidatoStateOwner = chaveStorageAtiva;
    window.perfilCandidatoState = mesclado;
    return window.perfilCandidatoState;
}

function persistirEstadoPerfil(state) {
    const storageKey = chaveStorageAtiva
        ? `${STORAGE_KEY_PERFIL_BASE}_${chaveStorageAtiva}`
        : obterStorageKeyPerfil();

    window.perfilCandidatoStateOwner = chaveStorageAtiva;
    window.perfilCandidatoState = state;
    try {
        localStorage.setItem(storageKey, JSON.stringify(state));
    } catch (_) {
        // Ignora falhas de storage
    }
}

export function renderMeusDados() {
    try {
        chaveStorageAtiva = null;
        const state = carregarEstadoSalvo();

        if (!state.diversidade) {
            state.diversidade = criarEstadoInicial().diversidade;
        }

        const containerPagina = document.createElement('div');
        containerPagina.className = 'pagina-layout-dashboard';

        let nomeSidebarAtual = state.dadosPessoais.nome || 'Candidato';
        let sidebar = criarSidebar('candidato', nomeSidebarAtual);
        containerPagina.appendChild(sidebar);

        function atualizarNomeSidebar(novoNome) {
            const nomeLimpo = String(novoNome || '').trim();
            if (!nomeLimpo || nomeLimpo === nomeSidebarAtual) return;
            nomeSidebarAtual = nomeLimpo;
            const novaSidebar = criarSidebar('candidato', nomeSidebarAtual);
            sidebar.replaceWith(novaSidebar);
            sidebar = novaSidebar;
        }

        const conteudoPrincipal = document.createElement('main');
        conteudoPrincipal.className = 'conteudo-principal';

        const mascaras = {
            cpf: (v) => v.replace(/\D/g, '').slice(0, 11)
                .replace(/(\d{3})(\d)/, '$1.$2')
                .replace(/(\d{3})(\d)/, '$1.$2')
                .replace(/(\d{3})(\d{1,2})$/, '$1-$2'),
            rg: (v) => v.replace(/\D/g, '').slice(0, 9)
                .replace(/(\d{2})(\d)/, '$1.$2')
                .replace(/(\d{3})(\d)/, '$1.$2')
                .replace(/(\d{3})(\d{1})$/, '$1-$2'),
            cep: (v) => v.replace(/\D/g, '').slice(0, 8)
                .replace(/(\d{5})(\d)/, '$1-$2'),
            celular: (v) => v.replace(/\D/g, '').slice(0, 11)
                .replace(/^(\d{2})(\d)/, '($1) $2')
                .replace(/(\d{5})(\d{4})$/, '$1-$2'),
            telefone: (v) => v.replace(/\D/g, '').slice(0, 10)
                .replace(/^(\d{2})(\d)/, '($1) $2')
                .replace(/(\d{4})(\d{4})$/, '$1-$2'),
            data: (v) => v.replace(/\D/g, '').slice(0, 8)
                .replace(/(\d{2})(\d)/, '$1/$2')
                .replace(/(\d{2})(\d)/, '$1/$2')
        };

        function aplicarValorCampo(formEl, id, valor) {
            if (!formEl || valor === undefined || valor === null) return;
            const el = formEl.querySelector(`#${id}`);
            if (!el) return;

            const texto = String(valor);
            if (el.tagName === 'SELECT') {
                if (texto) {
                    const existeOpcao = Array.from(el.options).some(
                        opt => opt.value === texto || opt.textContent.trim() === texto
                    );
                    if (!existeOpcao) {
                        const novaOp = document.createElement('option');
                        novaOp.value = texto;
                        novaOp.textContent = texto;
                        el.appendChild(novaOp);
                    }
                    el.value = texto;
                }
            } else {
                el.value = texto;
            }
        }

        function hidratarCamposEtapa1(formEl) {
            if (!formEl || state.etapaAtual !== 1) return;
            const dp = state.dadosPessoais || {};

            aplicarValorCampo(formEl, 'input-nome', dp.nome);
            aplicarValorCampo(formEl, 'input-nascimento', dp.nascimento);
            aplicarValorCampo(formEl, 'select-genero', dp.genero);
            aplicarValorCampo(formEl, 'select-estado-civil', dp.estadoCivil);
            aplicarValorCampo(formEl, 'input-cpf', dp.cpf);
            aplicarValorCampo(formEl, 'input-rg', dp.rg);
            aplicarValorCampo(formEl, 'input-email', dp.email);
            aplicarValorCampo(formEl, 'input-celular', dp.celular);
            aplicarValorCampo(formEl, 'input-telefone', dp.telefone);
            aplicarValorCampo(formEl, 'input-linkedin', dp.linkedin);
            aplicarValorCampo(formEl, 'input-portfolio', dp.portfolio);
            aplicarValorCampo(formEl, 'input-cep', dp.cep);
            aplicarValorCampo(formEl, 'input-logradouro', dp.logradouro);
            aplicarValorCampo(formEl, 'input-numero', dp.numero);
            aplicarValorCampo(formEl, 'input-complemento', dp.complemento);
            aplicarValorCampo(formEl, 'select-bairro', dp.bairro);
            aplicarValorCampo(formEl, 'select-cidade', dp.cidade);
            aplicarValorCampo(formEl, 'select-estado', dp.estado);
        }

        function sincronizarDomDiversidade(formEl) {
            if (!formEl || state.etapaAtual !== 7) return;
            const containerDiv = formEl.querySelector('#container-diversidade-campos');
            if (!containerDiv) return;

            const div = state.diversidade || {};
            const mapaRadios = {
                'div-raca': div.raca || '',
                'div-genero': div.genero || '',
                'div-pcd': div.pcd || '',
                'div-idade': div.faixaEtaria || '',
                'div-orientacao': div.orientacao || '',
                'div-pronomes': div.pronomes || ''
            };

            Object.entries(mapaRadios).forEach(([nomeRadio, valorSelecionado]) => {
                containerDiv.querySelectorAll(`input[name="${nomeRadio}"]`).forEach((radio) => {
                    const marcado = Boolean(valorSelecionado) && radio.value === valorSelecionado;
                    radio.checked = marcado;
                    const pill = radio.closest('.div-pill-opcao');
                    if (pill) {
                        pill.classList.toggle('selecionada', marcado);
                    }
                });
            });

            const inputAcess = containerDiv.querySelector('#div-acessibilidade');
            if (inputAcess) {
                inputAcess.value = div.acessibilidade || '';
            }
        }

        function preencherEstadoComDadosApi(payload) {
            if (!payload) return;
            const cand = payload.candidato || {};
            const meta = payload.metadata || {};
            const end = Array.isArray(cand.endereco) ? (cand.endereco[0] || {}) : (cand.endereco || {});
            const { celularFormatado, fixoFormatado } = resolverTelefonesApi(cand.telefones);
            const emailResolvido = extrairEmailUsuarioLogado(payload);

            const idUsuarioApi =
                cand.id_usuario ||
                payload.id_usuario ||
                cand.id_candidato ||
                emailResolvido;

            if (idUsuarioApi) {
                const novaChave = obterStorageKeyPerfil(idUsuarioApi);
                migrarStorageSeNecessario(novaChave, state);

                try {
                    const brutoApi = localStorage.getItem(novaChave);
                    if (brutoApi) {
                        const salvoUsuario = JSON.parse(brutoApi) || {};
                        if (salvoUsuario.dadosPessoais) {
                            state.dadosPessoais = { ...state.dadosPessoais, ...salvoUsuario.dadosPessoais };
                        }
                        const temDiversidadeAtual = Object.values(state.diversidade || {}).some(Boolean);
                        if (!temDiversidadeAtual && salvoUsuario.diversidade) {
                            state.diversidade = { ...state.diversidade, ...salvoUsuario.diversidade };
                        }
                    }
                } catch (_) {
                    // Ignora falhas de leitura do storage
                }
            }

            state.dadosPessoais = {
                ...state.dadosPessoais,
                nome: cand.nome || meta.nome || meta.nome_completo || state.dadosPessoais.nome,
                nascimento: formatarDataParaBr(cand.data_nascimento || meta.data_nascimento) || state.dadosPessoais.nascimento,
                genero: meta.genero || state.dadosPessoais.genero,
                estadoCivil: meta.estadoCivil || meta.estado_civil || state.dadosPessoais.estadoCivil,
                cpf: (cand.cpf || meta.cpf) ? mascaras.cpf(cand.cpf || meta.cpf) : state.dadosPessoais.cpf,
                rg: meta.rg ? mascaras.rg(meta.rg) : state.dadosPessoais.rg,
                email: emailResolvido || state.dadosPessoais.email,
                celular: celularFormatado || state.dadosPessoais.celular,
                telefone: fixoFormatado || state.dadosPessoais.telefone,
                linkedin: cand.linkedin ?? state.dadosPessoais.linkedin,
                portfolio: cand.url_portfolio ?? state.dadosPessoais.portfolio,
                cep: end.cep ? mascaras.cep(end.cep) : state.dadosPessoais.cep,
                logradouro: end.logradouro ?? state.dadosPessoais.logradouro,
                numero: end.numero ?? state.dadosPessoais.numero,
                complemento: end.complemento ?? state.dadosPessoais.complemento,
                bairro: end.bairro ?? state.dadosPessoais.bairro,
                cidade: end.cidade ?? state.dadosPessoais.cidade,
                estado: end.estado ?? state.dadosPessoais.estado
            };

            if (meta.diversidade && typeof meta.diversidade === 'object') {
                state.diversidade = {
                    ...state.diversidade,
                    ...meta.diversidade
                };
            }

            persistirEstadoPerfil(state);
            atualizarNomeSidebar(state.dadosPessoais.nome);
        }

        async function carregarDadosPessoaisDaApi() {
            const token = obterTokenAutenticacao();
            if (!token) return;

            try {
                const resp = await fetch('/candidato/perfil', {
                    method: 'GET',
                    headers: obterHeadersAuth()
                });

                if (!resp.ok) return;
                const payload = await resp.json().catch(() => null);
                if (!payload) return;

                preencherEstadoComDadosApi(payload);
                if (formularioAtualEl && state.etapaAtual === 1) {
                    hidratarCamposEtapa1(formularioAtualEl);
                }
            } catch (err) {
                console.warn('Não foi possível carregar dados pessoais da API:', err);
            }
        }

        async function salvarDadosPessoaisNaApi() {
            const token = obterTokenAutenticacao();
            if (!token) {
                throw new Error('Sessão expirada. Faça login novamente.');
            }

            const dp = state.dadosPessoais;
            const body = {
                dadosPessoais: {
                    nome: dp.nome,
                    data_nascimento: formatarDataParaIso(dp.nascimento),
                    genero: dp.genero,
                    estadoCivil: dp.estadoCivil,
                    cpf: dp.cpf,
                    rg: dp.rg,
                    email: dp.email,
                    celular: dp.celular,
                    telefone: dp.telefone,
                    linkedin: dp.linkedin,
                    url_portfolio: dp.portfolio
                },
                endereco: {
                    cep: dp.cep,
                    logradouro: dp.logradouro,
                    numero: dp.numero,
                    complemento: dp.complemento,
                    bairro: dp.bairro,
                    cidade: dp.cidade,
                    estado: dp.estado
                }
            };

            const resp = await fetch('/candidato/perfil/dados-pessoais', {
                method: 'PUT',
                headers: obterHeadersAuth(),
                body: JSON.stringify(body)
            });

            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(data.erro || 'Erro ao guardar dados pessoais no servidor.');
            }

            if (data.candidato) {
                preencherEstadoComDadosApi({
                    email: dp.email,
                    metadata: {
                        genero: dp.genero,
                        estadoCivil: dp.estadoCivil,
                        rg: dp.rg
                    },
                    candidato: data.candidato
                });
            }

            return data;
        }

        async function carregarFormacoesDaApi() {
            const token = obterTokenAutenticacao();
            if (!token) return;

            try {
                const resp = await fetch('/candidato/formacoes', {
                    method: 'GET',
                    headers: obterHeadersAuth()
                });

                if (resp.status === 404) {
                    return;
                }

                const data = await resp.json().catch(() => ({}));
                if (!resp.ok || !Array.isArray(data.formacoes)) return;

                state.formacoes = data.formacoes.map(mapearFormacaoBancoParaItem);
                persistirEstadoPerfil(state);

                if (state.etapaAtual === 2) {
                    renderizarTelaAtual();
                }
            } catch (err) {
                console.warn('Não foi possível carregar formações da API:', err);
            }
        }

        async function criarFormacaoNaApi(payload) {
            const token = obterTokenAutenticacao();
            if (!token) {
                throw new Error('Sessão expirada. Faça login novamente.');
            }

            const resp = await fetch('/candidato/formacoes', {
                method: 'POST',
                headers: obterHeadersAuth(),
                body: JSON.stringify(payload)
            });

            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(data.erro || 'Erro ao guardar formação académica no servidor.');
            }

            return data.formacao;
        }

        async function removerFormacaoNaApi(idFormacao) {
            const token = obterTokenAutenticacao();
            if (!token) {
                throw new Error('Sessão expirada. Faça login novamente.');
            }

            const resp = await fetch(`/candidato/formacoes/${idFormacao}`, {
                method: 'DELETE',
                headers: obterHeadersAuth()
            });

            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(data.erro || 'Erro ao remover formação académica no servidor.');
            }

            return data;
        }

        async function carregarExperienciasDaApi() {
            const token = obterTokenAutenticacao();
            if (!token) return;

            try {
                const resp = await fetch('/candidato/experiencias', {
                    method: 'GET',
                    headers: obterHeadersAuth()
                });

                if (resp.status === 404) {
                    return;
                }

                const data = await resp.json().catch(() => ({}));
                if (!resp.ok || !Array.isArray(data.experiencias)) return;

                state.experiencias = data.experiencias.map(mapearExperienciaBancoParaItem);
                persistirEstadoPerfil(state);

                if (state.etapaAtual === 3) {
                    renderizarTelaAtual();
                }
            } catch (err) {
                console.warn('Não foi possível carregar experiências da API:', err);
            }
        }

        async function criarExperienciaNaApi(payload) {
            const token = obterTokenAutenticacao();
            if (!token) {
                throw new Error('Sessão expirada. Faça login novamente.');
            }

            const resp = await fetch('/candidato/experiencias', {
                method: 'POST',
                headers: obterHeadersAuth(),
                body: JSON.stringify(payload)
            });

            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(data.erro || 'Erro ao guardar experiência profissional no servidor.');
            }

            return data.experiencia;
        }

        async function removerExperienciaNaApi(idExperiencia) {
            const token = obterTokenAutenticacao();
            if (!token) {
                throw new Error('Sessão expirada. Faça login novamente.');
            }

            const resp = await fetch(`/candidato/experiencias/${idExperiencia}`, {
                method: 'DELETE',
                headers: obterHeadersAuth()
            });

            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(data.erro || 'Erro ao remover experiência profissional no servidor.');
            }

            return data;
        }

        async function carregarCertificadosDaApi() {
            const token = obterTokenAutenticacao();
            if (!token) return;

            try {
                const resp = await fetch('/candidato/certificados', {
                    method: 'GET',
                    headers: obterHeadersAuth()
                });

                if (resp.status === 404) {
                    return;
                }

                const data = await resp.json().catch(() => ({}));
                if (!resp.ok || !Array.isArray(data.certificados)) return;

                state.cursos = data.certificados.map(mapearCertificadoBancoParaItem);
                persistirEstadoPerfil(state);

                if (state.etapaAtual === 4) {
                    renderizarTelaAtual();
                }
            } catch (err) {
                console.warn('Não foi possível carregar certificados da API:', err);
            }
        }

        async function criarCertificadoNaApi(payload) {
            const token = obterTokenAutenticacao();
            if (!token) {
                throw new Error('Sessão expirada. Faça login novamente.');
            }

            const resp = await fetch('/candidato/certificados', {
                method: 'POST',
                headers: obterHeadersAuth(),
                body: JSON.stringify(payload)
            });

            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(data.erro || 'Erro ao guardar curso/certificado no servidor.');
            }

            return data.certificado;
        }

        async function removerCertificadoNaApi(idCertificado) {
            const token = obterTokenAutenticacao();
            if (!token) {
                throw new Error('Sessão expirada. Faça login novamente.');
            }

            const resp = await fetch(`/candidato/certificados/${idCertificado}`, {
                method: 'DELETE',
                headers: obterHeadersAuth()
            });

            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(data.erro || 'Erro ao remover curso/certificado no servidor.');
            }

            return data;
        }

        async function carregarIdiomasDaApi() {
            const token = obterTokenAutenticacao();
            if (!token) return;

            try {
                const resp = await fetch('/candidato/idiomas', {
                    method: 'GET',
                    headers: obterHeadersAuth()
                });

                if (resp.status === 404) {
                    return;
                }

                const data = await resp.json().catch(() => ({}));
                if (!resp.ok || !Array.isArray(data.idiomas)) return;

                state.idiomas = data.idiomas.map(mapearIdiomaBancoParaItem);
                persistirEstadoPerfil(state);

                if (state.etapaAtual === 5) {
                    renderizarTelaAtual();
                }
            } catch (err) {
                console.warn('Não foi possível carregar idiomas da API:', err);
            }
        }

        async function criarIdiomaNaApi(payload) {
            const token = obterTokenAutenticacao();
            if (!token) {
                throw new Error('Sessão expirada. Faça login novamente.');
            }

            const resp = await fetch('/candidato/idiomas', {
                method: 'POST',
                headers: obterHeadersAuth(),
                body: JSON.stringify(payload)
            });

            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(data.erro || 'Erro ao guardar idioma no servidor.');
            }

            return data.idioma;
        }

        async function removerIdiomaNaApi(idIdioma) {
            const token = obterTokenAutenticacao();
            if (!token) {
                throw new Error('Sessão expirada. Faça login novamente.');
            }

            const resp = await fetch(`/candidato/idiomas/${idIdioma}`, {
                method: 'DELETE',
                headers: obterHeadersAuth()
            });

            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(data.erro || 'Erro ao remover idioma no servidor.');
            }

            return data;
        }

        async function carregarHabilidadesDaApi() {
            const token = obterTokenAutenticacao();
            if (!token) return;

            try {
                const resp = await fetch('/candidato/habilidades', {
                    method: 'GET',
                    headers: obterHeadersAuth()
                });

                if (resp.status === 404) {
                    return;
                }

                const data = await resp.json().catch(() => ({}));
                if (!resp.ok || !Array.isArray(data.habilidades)) return;

                state.habilidades = data.habilidades.map(mapearHabilidadeBancoParaItem);
                persistirEstadoPerfil(state);

                if (state.etapaAtual === 6) {
                    renderizarTelaAtual();
                }
            } catch (err) {
                console.warn('Não foi possível carregar habilidades da API:', err);
            }
        }

        async function criarHabilidadeNaApi(payload) {
            const token = obterTokenAutenticacao();
            if (!token) {
                throw new Error('Sessão expirada. Faça login novamente.');
            }

            const resp = await fetch('/candidato/habilidades', {
                method: 'POST',
                headers: obterHeadersAuth(),
                body: JSON.stringify(payload)
            });

            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(data.erro || 'Erro ao guardar habilidade no servidor.');
            }

            return data.habilidade;
        }

        async function removerHabilidadeNaApi(idHabilidade) {
            const token = obterTokenAutenticacao();
            if (!token) {
                throw new Error('Sessão expirada. Faça login novamente.');
            }

            const resp = await fetch(`/candidato/habilidades/${idHabilidade}`, {
                method: 'DELETE',
                headers: obterHeadersAuth()
            });

            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(data.erro || 'Erro ao remover habilidade no servidor.');
            }

            return data;
        }

        async function carregarDiversidadeDaApi() {
            const token = obterTokenAutenticacao();
            if (!token) return;

            try {
                const resp = await fetch('/candidato/diversidade', {
                    method: 'GET',
                    headers: obterHeadersAuth()
                });

                if (resp.status === 404) {
                    return;
                }

                const data = await resp.json().catch(() => ({}));
                if (!resp.ok || !data.diversidade) return;

                state.diversidade = mapearDiversidadeBancoParaEstado(data.diversidade, state.diversidade);
                persistirEstadoPerfil(state);

                if (state.etapaAtual === 7) {
                    if (formularioAtualEl && formularioAtualEl.querySelector('#container-diversidade-campos')) {
                        sincronizarDomDiversidade(formularioAtualEl);
                    } else {
                        renderizarTelaAtual();
                    }
                }
            } catch (err) {
                console.warn('Não foi possível carregar diversidade da API:', err);
            }
        }

        async function salvarDiversidadeNaApi() {
            const token = obterTokenAutenticacao();
            if (!token) {
                throw new Error('Sessão expirada. Faça login novamente.');
            }

            const div = state.diversidade || {};
            const body = {
                raca_cor: div.raca || null,
                identidade_genero: div.genero || null,
                pcd: div.pcd || null,
                faixa_etaria: div.faixaEtaria || null,
                orientacao_sexual: div.orientacao || null,
                pronomes: div.pronomes || null,
                acessibilidade: div.acessibilidade || null
            };

            const resp = await fetch('/candidato/diversidade', {
                method: 'PUT',
                headers: obterHeadersAuth(),
                body: JSON.stringify(body)
            });

            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(data.erro || 'Erro ao guardar diversidade no servidor.');
            }

            if (data.diversidade) {
                state.diversidade = mapearDiversidadeBancoParaEstado(data.diversidade, state.diversidade);
                persistirEstadoPerfil(state);
            }

            return data.diversidade;
        }

        function abrirSeletorCalendario(inputData) {
            if (!inputData || inputData.disabled) return;

            document.querySelectorAll('.picker-ancorado-campo').forEach(el => el.remove());

            const grupo = inputData.closest('.grupo-campo') || inputData.parentElement;
            const rect = (inputData.closest('.input-wrapper') || inputData).getBoundingClientRect();

            const picker = document.createElement('input');
            picker.type = 'date';
            picker.className = 'input-data-oculto picker-ancorado-campo';
            picker.style.position = 'fixed';
            picker.style.top = `${Math.round(rect.bottom + 4)}px`;
            picker.style.left = `${Math.round(rect.left)}px`;
            picker.style.width = `${Math.max(Math.round(rect.width), 170)}px`;
            picker.style.height = '32px';
            picker.style.opacity = '0';
            picker.style.pointerEvents = 'none';
            picker.style.zIndex = '9999';

            const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(inputData.value.trim());
            if (match) {
                const [, dia, mes, ano] = match;
                picker.value = `${ano}-${mes}-${dia}`;
            }

            if (grupo) {
                grupo.style.position = 'relative';
            }
            document.body.appendChild(picker);

            const limparPicker = () => {
                if (picker.parentNode) picker.remove();
            };

            picker.addEventListener('change', (ev) => {
                if (ev.target.value) {
                    const [ano, mes, dia] = ev.target.value.split('-');
                    inputData.value = `${dia}/${mes}/${ano}`;
                    inputData.dispatchEvent(new Event('input', { bubbles: true }));
                    inputData.dispatchEvent(new Event('change', { bubbles: true }));
                }
                limparPicker();
            });

            picker.addEventListener('blur', limparPicker);

            try {
                if (typeof picker.showPicker === 'function') {
                    picker.showPicker();
                } else {
                    picker.style.opacity = '1';
                    picker.style.pointerEvents = 'auto';
                    picker.focus();
                    picker.click();
                }
            } catch (_) {
                limparPicker();
            }
        }

        function configurarCamposData(formEl) {
            const idsDatas = [
                'input-nascimento', 'f-inicio', 'f-fim',
                'exp-inicio', 'exp-fim', 'c-inicio', 'c-fim'
            ];

            idsDatas.forEach(id => {
                const grupo = formEl.querySelector(`#${id}`)?.closest('.grupo-campo');
                if (!grupo) return;

                const todosInputs = grupo.querySelectorAll('input');
                todosInputs.forEach((inp, idx) => {
                    if (idx > 0) inp.remove();
                });

                const inputData = grupo.querySelector('input');
                if (!inputData) return;

                inputData.type = 'text';
                inputData.placeholder = 'dd/mm/aaaa';
                inputData.maxLength = 10;
                inputData.inputMode = 'numeric';
                if (id === 'input-nascimento') {
                    inputData.autocomplete = 'bday';
                }

                if (/^\d{4}-\d{2}-\d{2}$/.test(inputData.value)) {
                    const [a, m, d] = inputData.value.split('-');
                    inputData.value = `${d}/${m}/${a}`;
                }

                inputData.addEventListener('input', (e) => {
                    e.target.value = mascaras.data(e.target.value);
                });

                inputData.addEventListener('keydown', (e) => {
                    if ((e.altKey && e.key === 'ArrowDown') || e.key === 'F4') {
                        e.preventDefault();
                        abrirSeletorCalendario(inputData);
                    }
                });

                const wrapper = inputData.closest('.input-wrapper');
                if (wrapper) {
                    const iconesDir = wrapper.querySelectorAll('.icone-dir');
                    iconesDir.forEach((ic, idx) => {
                        if (idx > 0) ic.remove();
                    });

                    const iconeDir = wrapper.querySelector('.icone-dir');
                    if (iconeDir) {
                        iconeDir.classList.add('icone-calendario-clicavel');
                        iconeDir.setAttribute('role', 'button');
                        iconeDir.setAttribute('tabindex', '-1');
                        iconeDir.title = 'Selecionar no calendário';
                        iconeDir.addEventListener('click', (e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            abrirSeletorCalendario(inputData);
                        });
                    }
                }
            });
        }

        function montarSecaoDiversidade(formEl) {
            if (!formEl || formEl.querySelector('#container-diversidade-campos')) return;

            const div = state.diversidade;
            const check = (campo, valor) => div[campo] === valor ? 'checked' : '';

            const renderOpcoes = (nomeRadio, campoEstado, opcoes, colunaExtra = '') => opcoes.map(op => {
                const marcado = div[campoEstado] === op;
                return `
                    <label class="div-pill-opcao ${marcado ? 'selecionada' : ''} ${colunaExtra}">
                        <input type="radio" name="${nomeRadio}" value="${op}" ${check(campoEstado, op)}>
                        <span>${op}</span>
                    </label>
                `;
            }).join('');

            const containerDiv = document.createElement('div');
            containerDiv.id = 'container-diversidade-campos';
            containerDiv.className = 'div-secao-container';
            containerDiv.innerHTML = `
                <style>
                    .div-secao-container {
                        display: flex;
                        flex-direction: column;
                        gap: 18px;
                        margin-top: 8px;
                        margin-bottom: 24px;
                    }
                    .div-aviso-sigilo {
                        background: #f8fafc;
                        border: 1px solid #e2e8f0;
                        border-left: 4px solid #1d4ed8;
                        border-radius: 10px;
                        padding: 12px 16px;
                        font-size: 13.5px;
                        color: #475569;
                        line-height: 1.45;
                    }
                    .div-grid-3 {
                        display: grid;
                        grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
                        gap: 16px;
                    }
                    .div-grid-2 {
                        display: grid;
                        grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
                        gap: 16px;
                    }
                    .div-card {
                        background: #ffffff;
                        border: 1px solid #e2e8f0;
                        border-radius: 14px;
                        padding: 18px;
                        box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
                        display: flex;
                        flex-direction: column;
                        gap: 14px;
                    }
                    .div-card-titulo {
                        font-size: 14px;
                        font-weight: 600;
                        color: #0f172a;
                        line-height: 1.4;
                    }
                    .div-opcoes-grid {
                        display: grid;
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                        gap: 10px;
                    }
                    .div-opcoes-wrap {
                        display: flex;
                        flex-wrap: wrap;
                        gap: 10px;
                    }
                    .div-pill-opcao {
                        position: relative;
                        display: inline-flex;
                        align-items: center;
                        gap: 9px;
                        padding: 10px 13px;
                        border: 1px solid #cbd5e1;
                        border-radius: 10px;
                        background: #ffffff;
                        color: #334155;
                        font-size: 13px;
                        font-weight: 500;
                        cursor: pointer;
                        transition: all 0.16s ease;
                        user-select: none;
                        min-height: 42px;
                    }
                    .div-pill-opcao.full-span {
                        grid-column: 1 / -1;
                    }
                    .div-pill-opcao:hover {
                        border-color: #93c5fd;
                        background: #f8fafc;
                    }
                    .div-pill-opcao.selecionada {
                        border-color: #1d4ed8;
                        background: #eff6ff;
                        color: #1e3a8a;
                        font-weight: 600;
                        box-shadow: 0 0 0 1px rgba(29, 78, 216, 0.15);
                    }
                    .div-pill-opcao input[type="radio"] {
                        accent-color: #1d4ed8;
                        width: 15px;
                        height: 15px;
                        margin: 0;
                        flex-shrink: 0;
                        cursor: pointer;
                    }
                    .div-pill-opcao span {
                        line-height: 1.25;
                    }
                    .div-input-acessibilidade {
                        width: 100%;
                        padding: 11px 14px;
                        border: 1px solid #cbd5e1;
                        border-radius: 10px;
                        font-size: 13.5px;
                        color: #0f172a;
                        background: #ffffff;
                        outline: none;
                        transition: border-color 0.16s ease, box-shadow 0.16s ease;
                        box-sizing: border-box;
                    }
                    .div-input-acessibilidade:focus {
                        border-color: #1d4ed8;
                        box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.12);
                    }
                </style>

                <div class="div-aviso-sigilo">
                    <strong>Inclusão e confidencialidade:</strong> estas informações ajudam a promover processos seletivos mais justos e acessíveis. Você pode escolher <em>“Prefiro não informar”</em> em qualquer pergunta.
                </div>

                <div class="div-grid-3">
                    <div class="div-card">
                        <div class="div-card-titulo">1. Como você se declara? (Raça / Cor)</div>
                        <div class="div-opcoes-grid">
                            ${renderOpcoes('div-raca', 'raca', ['Branca', 'Preta', 'Parda', 'Amarela', 'Indígena', 'Prefiro não informar'])}
                        </div>
                    </div>

                    <div class="div-card">
                        <div class="div-card-titulo">2. Qual é a sua identidade de gênero?</div>
                        <div class="div-opcoes-grid">
                            ${renderOpcoes('div-genero', 'genero', ['Mulher cis', 'Homem cis', 'Mulher trans', 'Homem trans', 'Não binário', 'Prefiro não informar'])}
                        </div>
                    </div>

                    <div class="div-card">
                        <div class="div-card-titulo">3. Você é uma pessoa com deficiência (PCD)?</div>
                        <div class="div-opcoes-wrap">
                            ${renderOpcoes('div-pcd', 'pcd', ['Sim', 'Não', 'Prefiro não informar'])}
                        </div>
                    </div>
                </div>

                <div class="div-grid-2">
                    <div class="div-card">
                        <div class="div-card-titulo">4. Qual é a sua faixa etária?</div>
                        <div class="div-opcoes-wrap">
                            ${renderOpcoes('div-idade', 'faixaEtaria', ['Menos de 18 anos', '18 a 24 anos', '25 a 34 anos', '35 a 44 anos', '45 a 54 anos', '55 anos ou mais'])}
                        </div>
                    </div>

                    <div class="div-card">
                        <div class="div-card-titulo">5. Qual é a sua orientação sexual?</div>
                        <div class="div-opcoes-wrap">
                            ${renderOpcoes('div-orientacao', 'orientacao', ['Heterossexual', 'Homossexual', 'Bissexual', 'Assexual', 'Outro', 'Prefiro não informar'])}
                        </div>
                    </div>
                </div>

                <div class="div-grid-2">
                    <div class="div-card">
                        <div class="div-card-titulo">6. Quais pronomes você prefere?</div>
                        <div class="div-opcoes-wrap">
                            ${renderOpcoes('div-pronomes', 'pronomes', ['Ela / Dela', 'Ele / Dele', 'Elu / Delu', 'Qualquer pronome', 'Prefiro não informar'])}
                        </div>
                    </div>

                    <div class="div-card">
                        <div class="div-card-titulo">7. Precisa de alguma adaptação ou recurso de acessibilidade? (Opcional)</div>
                        <input
                            type="text"
                            id="div-acessibilidade"
                            class="div-input-acessibilidade"
                            placeholder="Ex: intérprete de Libras, leitor de tela, ergonomia específica..."
                            value="${div.acessibilidade || ''}"
                        >
                    </div>
                </div>
            `;

            const rodapePrincipal = formEl.querySelector('.acoes-formulario');
            const secaoBloco = formEl.querySelector('.secao-form-bloco');

            if (secaoBloco) {
                secaoBloco.appendChild(containerDiv);
            } else if (rodapePrincipal) {
                formEl.insertBefore(containerDiv, rodapePrincipal);
            } else {
                formEl.appendChild(containerDiv);
            }

            containerDiv.querySelectorAll('input[type="radio"]').forEach(radio => {
                radio.addEventListener('change', () => {
                    const mesmoGrupo = containerDiv.querySelectorAll(`input[name="${radio.name}"]`);
                    mesmoGrupo.forEach(item => {
                        const pill = item.closest('.div-pill-opcao');
                        if (pill) {
                            pill.classList.toggle('selecionada', item.checked);
                        }
                    });
                    salvarDadosDaEtapaAtual(formEl);
                });
            });

            const inputAcess = containerDiv.querySelector('#div-acessibilidade');
            if (inputAcess) {
                inputAcess.addEventListener('input', () => salvarDadosDaEtapaAtual(formEl));
            }
        }

        function validarCamposObrigatorios(formEl, idsObrigatorios, mensagemErro) {
            let valido = true;

            idsObrigatorios.forEach(id => {
                const el = formEl.querySelector(`#${id}`);
                const grupo = el ? el.closest('.grupo-campo') : null;
                if (grupo) grupo.classList.remove('erro-campo');

                if (el && !el.value.trim()) {
                    valido = false;
                    if (grupo) grupo.classList.add('erro-campo');
                }
            });

            if (!valido) {
                exibirErro(mensagemErro);
            } else if (alertaErroEl) {
                alertaErroEl.style.display = 'none';
            }

            return valido;
        }

        function configurarLimpezaErroAoDigitar(formEl, idsCampos) {
            idsCampos.forEach(id => {
                const el = formEl.querySelector(`#${id}`);
                if (!el) return;

                const limpar = () => {
                    const grupo = el.closest('.grupo-campo');
                    if (grupo && el.value.trim()) {
                        grupo.classList.remove('erro-campo');
                    }
                };

                el.addEventListener('input', limpar);
                el.addEventListener('change', limpar);
            });
        }

        function configurarEstadoAtualOuCursando(formEl, { checkboxId, inputFimId, placeholderAtivo, textoAtual, selectSituacaoId, valorSituacaoAtual }) {
            const checkbox = formEl.querySelector(`#${checkboxId}`);
            const inputFim = formEl.querySelector(`#${inputFimId}`);
            const selectSituacao = selectSituacaoId ? formEl.querySelector(`#${selectSituacaoId}`) : null;

            if (!checkbox || !inputFim) return;

            const atualizar = () => {
                const ativo = checkbox.checked;
                const grupoFim = inputFim.closest('.grupo-campo');
                const wrapperFim = inputFim.closest('.input-wrapper');
                const iconeFim = wrapperFim ? wrapperFim.querySelector('.icone-dir') : null;

                inputFim.disabled = ativo;

                if (ativo) {
                    inputFim.value = '';
                    inputFim.placeholder = textoAtual;
                    if (grupoFim) grupoFim.classList.remove('erro-campo');
                    if (iconeFim) iconeFim.classList.add('icone-desabilitado');
                    if (selectSituacao && valorSituacaoAtual && (!selectSituacao.value || selectSituacao.value === 'Concluído')) {
                        selectSituacao.value = valorSituacaoAtual;
                        const grupoSit = selectSituacao.closest('.grupo-campo');
                        if (grupoSit) grupoSit.classList.remove('erro-campo');
                    }
                } else {
                    inputFim.placeholder = placeholderAtivo;
                    if (iconeFim) iconeFim.classList.remove('icone-desabilitado');
                }
            };

            checkbox.addEventListener('change', atualizar);
            atualizar();
        }

        async function adicionarFormacaoDoFormulario(formEl) {
            const obrigatoriosFormacao = [
                'f-instituicao',
                'f-curso',
                'f-grau',
                'f-situacao',
                'f-inicio'
            ];

            if (!validarCamposObrigatorios(
                formEl,
                obrigatoriosFormacao,
                'Existem campos obrigatórios não preenchidos. Verifique os itens destacados em vermelho.'
            )) {
                return;
            }

            const instEl = formEl.querySelector('#f-instituicao');
            const cursoEl = formEl.querySelector('#f-curso');
            const grauEl = formEl.querySelector('#f-grau');
            const sitEl = formEl.querySelector('#f-situacao');
            const iniEl = formEl.querySelector('#f-inicio');
            const fimEl = formEl.querySelector('#f-fim');
            const cursandoEl = formEl.querySelector('#f-cursando');
            const obsEl = formEl.querySelector('#f-obs');

            const inst = instEl ? instEl.value.trim() : '';
            const curso = cursoEl ? cursoEl.value.trim() : '';
            const grau = grauEl ? grauEl.value.trim() : '';
            const sit = sitEl ? sitEl.value : '';
            const ini = iniEl ? iniEl.value.trim() : '';
            const fim = fimEl ? fimEl.value.trim() : '';
            const cursando = cursandoEl ? cursandoEl.checked : false;
            const obs = obsEl ? obsEl.value.trim() : '';

            const dataInicioIso = formatarDataParaIso(ini);
            if (!dataInicioIso) {
                exibirErro('Data de início inválida. Use o formato dd/mm/aaaa.');
                return;
            }

            const dataFimIso = (!cursando && fim) ? formatarDataParaIso(fim) : null;
            if (!cursando && fim && !dataFimIso) {
                exibirErro('Data de conclusão inválida. Use o formato dd/mm/aaaa.');
                return;
            }

            const btnAdd = formEl.querySelector('#btn-adicionar-formacao');
            if (btnAdd) {
                btnAdd.disabled = true;
                btnAdd.textContent = 'A guardar...';
            }

            try {
                const payload = {
                    instituicao: inst,
                    curso,
                    nivel: grau,
                    status_formacao: cursando ? 'Em andamento' : sit,
                    data_inicio: dataInicioIso,
                    data_fim: dataFimIso,
                    cursando,
                    descricao_formacao: obs || `${curso} — ${inst}`
                };

                const criada = await criarFormacaoNaApi(payload);
                state.formacoes.push(mapearFormacaoBancoParaItem(criada));
                persistirEstadoPerfil(state);

                if (instEl) instEl.value = '';
                if (cursoEl) cursoEl.value = '';
                if (grauEl) grauEl.value = '';
                if (sitEl) sitEl.value = '';
                if (iniEl) iniEl.value = '';
                if (fimEl) fimEl.value = '';
                if (cursandoEl) cursandoEl.checked = false;
                if (obsEl) obsEl.value = '';

                renderizarTelaAtual();
            } catch (err) {
                exibirErro(err.message);
                if (btnAdd) {
                    btnAdd.disabled = false;
                    btnAdd.textContent = '+ Adicionar formação';
                }
            }
        }

        async function removerFormacaoItem(idx) {
            const item = state.formacoes[idx];
            if (!item) return;

            try {
                if (item.id_formacao) {
                    await removerFormacaoNaApi(item.id_formacao);
                }
                state.formacoes.splice(idx, 1);
                persistirEstadoPerfil(state);
                renderizarTelaAtual();
            } catch (err) {
                exibirErro(err.message);
            }
        }

        async function adicionarExperienciaDoFormulario(formEl) {
            const obrigatoriosExp = [
                'exp-cargo',
                'exp-empresa',
                'exp-contrato',
                'exp-inicio'
            ];

            if (!validarCamposObrigatorios(
                formEl,
                obrigatoriosExp,
                'Preencha os campos da experiência antes de adicionar ou deixe-os em branco se for seu primeiro emprego.'
            )) {
                return;
            }

            const cargoEl = formEl.querySelector('#exp-cargo');
            const empresaEl = formEl.querySelector('#exp-empresa');
            const contratoEl = formEl.querySelector('#exp-contrato');
            const iniEl = formEl.querySelector('#exp-inicio');
            const fimEl = formEl.querySelector('#exp-fim');
            const atualEl = formEl.querySelector('#exp-atual');
            const obsEl = formEl.querySelector('#exp-obs');

            const cargo = cargoEl ? cargoEl.value.trim() : '';
            const empresa = empresaEl ? empresaEl.value.trim() : '';
            const contrato = contratoEl ? contratoEl.value : '';
            const ini = iniEl ? iniEl.value.trim() : '';
            const fim = fimEl ? fimEl.value.trim() : '';
            const atual = atualEl ? atualEl.checked : false;
            const obs = obsEl ? obsEl.value.trim() : '';

            const dataInicioIso = formatarDataParaIso(ini);
            if (!dataInicioIso) {
                exibirErro('Data de início inválida. Use o formato dd/mm/aaaa.');
                return;
            }

            const dataFimIso = (!atual && fim) ? formatarDataParaIso(fim) : null;
            if (!atual && fim && !dataFimIso) {
                exibirErro('Data de conclusão inválida. Use o formato dd/mm/aaaa.');
                return;
            }

            if (dataFimIso && dataFimIso < dataInicioIso) {
                exibirErro('A data de conclusão não pode ser anterior à data de início.');
                return;
            }

            const btnAdd = formEl.querySelector('#btn-adicionar-experiencia');
            if (btnAdd) {
                btnAdd.disabled = true;
                btnAdd.textContent = 'A guardar...';
            }

            try {
                const payload = {
                    cargo,
                    empresa,
                    tipo_contrato: contrato || null,
                    data_inicio: dataInicioIso,
                    data_fim: dataFimIso,
                    emprego_atual: atual,
                    descricao_experiencia: obs || null
                };

                const criada = await criarExperienciaNaApi(payload);
                state.experiencias.push(mapearExperienciaBancoParaItem(criada));
                persistirEstadoPerfil(state);

                if (cargoEl) cargoEl.value = '';
                if (empresaEl) empresaEl.value = '';
                if (contratoEl) contratoEl.value = '';
                if (iniEl) iniEl.value = '';
                if (fimEl) fimEl.value = '';
                if (atualEl) {
                    atualEl.checked = false;
                    atualEl.dispatchEvent(new Event('change'));
                }
                if (obsEl) obsEl.value = '';

                renderizarTelaAtual();
            } catch (err) {
                exibirErro(err.message);
                if (btnAdd) {
                    btnAdd.disabled = false;
                    btnAdd.textContent = '+ Adicionar experiência';
                }
            }
        }

        async function removerExperienciaItem(idx) {
            const item = state.experiencias[idx];
            if (!item) return;

            try {
                if (item.id_experiencia) {
                    await removerExperienciaNaApi(item.id_experiencia);
                }
                state.experiencias.splice(idx, 1);
                persistirEstadoPerfil(state);
                renderizarTelaAtual();
            } catch (err) {
                exibirErro(err.message);
            }
        }

        async function adicionarCursoDoFormulario(formEl) {
            const obrigatoriosCurso = [
                'c-nome',
                'c-instituicao',
                'c-tipo',
                'c-inicio'
            ];

            if (!validarCamposObrigatorios(
                formEl,
                obrigatoriosCurso,
                'Preencha os campos do curso/certificado antes de adicionar ou deixe-os em branco.'
            )) {
                return;
            }

            const nomeEl = formEl.querySelector('#c-nome');
            const instEl = formEl.querySelector('#c-instituicao');
            const tipoEl = formEl.querySelector('#c-tipo');
            const iniEl = formEl.querySelector('#c-inicio');
            const fimEl = formEl.querySelector('#c-fim');
            const cursandoEl = formEl.querySelector('#c-cursando');
            const obsEl = formEl.querySelector('#c-obs');

            const nome = nomeEl ? nomeEl.value.trim() : '';
            const inst = instEl ? instEl.value.trim() : '';
            const tipo = tipoEl ? tipoEl.value : '';
            const ini = iniEl ? iniEl.value.trim() : '';
            const fim = fimEl ? fimEl.value.trim() : '';
            const cursando = cursandoEl ? cursandoEl.checked : false;
            const obs = obsEl ? obsEl.value.trim() : '';

            const dataInicioIso = formatarDataParaIso(ini);
            if (!dataInicioIso) {
                exibirErro('Data de início inválida. Use o formato dd/mm/aaaa.');
                return;
            }

            const dataFimIso = (!cursando && fim) ? formatarDataParaIso(fim) : null;
            if (!cursando && fim && !dataFimIso) {
                exibirErro('Data de conclusão inválida. Use o formato dd/mm/aaaa.');
                return;
            }

            if (dataFimIso && dataFimIso < dataInicioIso) {
                exibirErro('A data de conclusão não pode ser anterior à data de início.');
                return;
            }

            const dataEmissaoIso = dataFimIso || dataInicioIso || new Date().toISOString().slice(0, 10);

            const btnAdd = formEl.querySelector('#btn-adicionar-curso');
            if (btnAdd) {
                btnAdd.disabled = true;
                btnAdd.textContent = 'A guardar...';
            }

            try {
                const criado = await criarCertificadoNaApi({
                    nome_certificado: `${nome}${tipo ? ` (${tipo})` : ''}`,
                    instituicao: inst,
                    carga_horaria: 0,
                    data_emissao: dataEmissaoIso,
                    codigo_validacao: null,
                    url_validacao: null
                });

                const itemMapeado = mapearCertificadoBancoParaItem(criado);
                if (obs) {
                    itemMapeado.subtitulo = `${itemMapeado.subtitulo} — ${obs}`;
                }
                if (cursando) {
                    itemMapeado.periodo = `${ini} - Cursando atualmente`;
                }

                state.cursos.push(itemMapeado);
                persistirEstadoPerfil(state);

                if (nomeEl) nomeEl.value = '';
                if (instEl) instEl.value = '';
                if (tipoEl) tipoEl.value = '';
                if (iniEl) iniEl.value = '';
                if (fimEl) fimEl.value = '';
                if (cursandoEl) {
                    cursandoEl.checked = false;
                    cursandoEl.dispatchEvent(new Event('change'));
                }
                if (obsEl) obsEl.value = '';

                renderizarTelaAtual();
            } catch (err) {
                exibirErro(err.message);
                if (btnAdd) {
                    btnAdd.disabled = false;
                    btnAdd.textContent = '+ Adicionar curso';
                }
            }
        }

        async function removerCursoItem(idx) {
            const item = state.cursos[idx];
            if (!item) return;

            try {
                if (item.id_certificado) {
                    await removerCertificadoNaApi(item.id_certificado);
                }
                state.cursos.splice(idx, 1);
                persistirEstadoPerfil(state);
                renderizarTelaAtual();
            } catch (err) {
                exibirErro(err.message);
            }
        }

        async function adicionarIdiomaDoFormulario(formEl) {
            if (!validarCamposObrigatorios(
                formEl,
                ['i-idioma', 'i-nivel'],
                'Selecione o idioma e o nível de proficiência antes de adicionar.'
            )) {
                return;
            }

            const idiomaEl = formEl.querySelector('#i-idioma');
            const nivelEl = formEl.querySelector('#i-nivel');
            const idioma = idiomaEl ? idiomaEl.value.trim() : '';
            const nivel = nivelEl ? nivelEl.value.trim() : '';

            const btnAdd = formEl.querySelector('#btn-adicionar-idioma');
            if (btnAdd) {
                btnAdd.disabled = true;
                btnAdd.textContent = 'A guardar...';
            }

            try {
                const salvo = await criarIdiomaNaApi({
                    nome: idioma,
                    proficiencia: nivel
                });

                const itemMapeado = mapearIdiomaBancoParaItem(salvo);
                const idxExistente = state.idiomas.findIndex(
                    (it) =>
                        (salvo?.id_idioma && it.id_idioma === salvo.id_idioma) ||
                        String(it.nome || '').toLowerCase() === idioma.toLowerCase()
                );

                if (idxExistente >= 0) {
                    state.idiomas[idxExistente] = itemMapeado;
                } else {
                    state.idiomas.push(itemMapeado);
                }

                persistirEstadoPerfil(state);

                if (idiomaEl) idiomaEl.value = '';
                if (nivelEl) nivelEl.value = '';

                renderizarTelaAtual();
            } catch (err) {
                exibirErro(err.message);
                if (btnAdd) {
                    btnAdd.disabled = false;
                    btnAdd.textContent = '+ Adicionar idioma';
                }
            }
        }

        async function removerIdiomaItem(idx) {
            const item = state.idiomas[idx];
            if (!item) return;

            try {
                if (item.id_idioma) {
                    await removerIdiomaNaApi(item.id_idioma);
                }
                state.idiomas.splice(idx, 1);
                persistirEstadoPerfil(state);
                renderizarTelaAtual();
            } catch (err) {
                exibirErro(err.message);
            }
        }

        async function adicionarHabilidadeDoFormulario(formEl) {
            if (!validarCamposObrigatorios(
                formEl,
                ['h-habilidade'],
                'Digite uma habilidade antes de adicionar.'
            )) {
                return;
            }

            const habEl = formEl.querySelector('#h-habilidade');
            const hab = habEl ? habEl.value.trim() : '';

            const btnAdd = formEl.querySelector('#btn-adicionar-habilidade');
            if (btnAdd) {
                btnAdd.disabled = true;
                btnAdd.textContent = 'A guardar...';
            }

            try {
                const salva = await criarHabilidadeNaApi({
                    nome_habilidade: hab
                });

                const itemMapeado = mapearHabilidadeBancoParaItem(salva);
                const idxExistente = state.habilidades.findIndex(
                    (it) =>
                        (salva?.id_habilidade && it.id_habilidade === salva.id_habilidade) ||
                        String(it.nome_habilidade || it.titulo || '').trim().toLowerCase() ===
                        String(itemMapeado.nome_habilidade || '').trim().toLowerCase()
                );

                if (idxExistente >= 0) {
                    state.habilidades[idxExistente] = itemMapeado;
                } else {
                    state.habilidades.push(itemMapeado);
                }

                persistirEstadoPerfil(state);

                if (habEl) habEl.value = '';

                renderizarTelaAtual();
            } catch (err) {
                exibirErro(err.message);
                if (btnAdd) {
                    btnAdd.disabled = false;
                    btnAdd.textContent = '+ Adicionar habilidade';
                }
            }
        }

        async function removerHabilidadeItem(idx) {
            const item = state.habilidades[idx];
            if (!item) return;

            try {
                if (item.id_habilidade) {
                    await removerHabilidadeNaApi(item.id_habilidade);
                }
                state.habilidades.splice(idx, 1);
                persistirEstadoPerfil(state);
                renderizarTelaAtual();
            } catch (err) {
                exibirErro(err.message);
            }
        }

        function montarControlesListaDinamica(formEl, {
            idPrefix,
            textoBotaoAdicionar,
            tituloLista,
            textoVazio,
            itens,
            camposLimpar,
            checkboxAtualId,
            onAdicionar,
            onRemover
        }) {
            const secaoAlvo = formEl.querySelector('.secao-form-bloco') || formEl;
            const rodapePrincipal = formEl.querySelector('.acoes-formulario');

            const jaTemBotaoAdicionar = Array.from(formEl.querySelectorAll('button')).some(
                btn => btn.textContent && btn.textContent.toLowerCase().includes(textoBotaoAdicionar.toLowerCase())
            );

            if (!jaTemBotaoAdicionar) {
                const barraAcoes = document.createElement('div');
                barraAcoes.className = 'acoes-formacao-lista';

                const btnAdd = document.createElement('button');
                btnAdd.type = 'button';
                btnAdd.id = `btn-adicionar-${idPrefix}`;
                btnAdd.className = 'btn-adicionar-item';
                btnAdd.textContent = `+ ${textoBotaoAdicionar}`;
                btnAdd.addEventListener('click', () => onAdicionar(formEl));

                const btnLimpar = document.createElement('button');
                btnLimpar.type = 'button';
                btnLimpar.id = `btn-limpar-${idPrefix}`;
                btnLimpar.className = 'btn-limpar-campos';
                btnLimpar.textContent = 'Limpar campos';
                btnLimpar.addEventListener('click', () => {
                    camposLimpar.forEach(id => {
                        const el = formEl.querySelector(`#${id}`);
                        if (el) el.value = '';
                        const grupo = el ? el.closest('.grupo-campo') : null;
                        if (grupo) grupo.classList.remove('erro-campo');
                    });
                    if (checkboxAtualId) {
                        const chk = formEl.querySelector(`#${checkboxAtualId}`);
                        if (chk) {
                            chk.checked = false;
                            chk.dispatchEvent(new Event('change'));
                        }
                    }
                    if (alertaErroEl) alertaErroEl.style.display = 'none';
                });

                barraAcoes.appendChild(btnAdd);
                barraAcoes.appendChild(btnLimpar);

                if (rodapePrincipal) {
                    formEl.insertBefore(barraAcoes, rodapePrincipal);
                } else {
                    secaoAlvo.appendChild(barraAcoes);
                }
            }

            const listaId = `lista-itens-${idPrefix}`;
            if (!formEl.querySelector(`#${listaId}`)) {
                const containerLista = document.createElement('div');
                containerLista.id = listaId;
                containerLista.className = 'lista-itens-dinamica';

                const tituloEl = document.createElement('h4');
                tituloEl.className = 'lista-itens-titulo';
                tituloEl.textContent = `${tituloLista} (${itens.length})`;
                containerLista.appendChild(tituloEl);

                if (itens.length === 0) {
                    const vazio = document.createElement('p');
                    vazio.className = 'lista-itens-vazio';
                    vazio.textContent = textoVazio;
                    containerLista.appendChild(vazio);
                } else {
                    itens.forEach((item, idx) => {
                        const card = document.createElement('div');
                        card.className = 'card-item-adicionado';

                        const info = document.createElement('div');
                        info.innerHTML = `
                            <div class="item-adicionado-titulo">${item.titulo}</div>
                            ${item.subtitulo ? `<div class="item-adicionado-subtitulo">${item.subtitulo}</div>` : ''}
                            ${item.periodo ? `<div class="item-adicionado-periodo">${item.periodo}</div>` : ''}
                        `;

                        const btnRemover = document.createElement('button');
                        btnRemover.type = 'button';
                        btnRemover.className = 'btn-remover-item';
                        btnRemover.textContent = 'Remover';
                        btnRemover.addEventListener('click', () => onRemover(idx));

                        card.appendChild(info);
                        card.appendChild(btnRemover);
                        containerLista.appendChild(card);
                    });
                }

                if (rodapePrincipal) {
                    formEl.insertBefore(containerLista, rodapePrincipal);
                } else {
                    secaoAlvo.appendChild(containerLista);
                }
            }
        }

        function aplicarMascarasNaTela(formEl) {
            const mapa = [
                { id: 'input-cpf', fn: mascaras.cpf },
                { id: 'input-rg', fn: mascaras.rg },
                { id: 'input-cep', fn: mascaras.cep },
                { id: 'input-celular', fn: mascaras.celular },
                { id: 'input-telefone', fn: mascaras.telefone }
            ];
            mapa.forEach(({ id, fn }) => {
                const el = formEl.querySelector(`#${id}`);
                if (el) {
                    el.addEventListener('input', (e) => {
                        e.target.value = fn(e.target.value);
                    });
                }
            });
            configurarCamposData(formEl);
        }

        function configurarViaCep(formEl) {
            const inputCep = formEl.querySelector('#input-cep');
            if (!inputCep) return;

            inputCep.addEventListener('input', async (e) => {
                const cepLimpo = e.target.value.replace(/\D/g, '');
                if (cepLimpo.length === 8) {
                    const inputLog = formEl.querySelector('#input-logradouro');
                    const inputNum = formEl.querySelector('#input-numero');
                    const selBairro = formEl.querySelector('#select-bairro');
                    const selCidade = formEl.querySelector('#select-cidade');
                    const selEstado = formEl.querySelector('#select-estado');

                    if (inputLog) inputLog.value = 'Buscando endereço...';

                    try {
                        const resp = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
                        const dados = await resp.json();

                        if (!dados.erro) {
                            if (inputLog) inputLog.value = dados.logradouro || '';
                            if (dados.bairro && selBairro) {
                                selBairro.innerHTML = `<option value="${dados.bairro}" selected>${dados.bairro}</option>`;
                            }
                            if (dados.localidade && selCidade) {
                                selCidade.innerHTML = `<option value="${dados.localidade}" selected>${dados.localidade}</option>`;
                            }
                            if (dados.uf && selEstado) {
                                selEstado.value = dados.uf;
                            }
                            salvarDadosDaEtapaAtual(formEl);
                            if (inputNum) inputNum.focus();
                        } else {
                            if (inputLog) inputLog.value = '';
                            exibirErro('CEP não encontrado.');
                        }
                    } catch (err) {
                        if (inputLog) inputLog.value = '';
                        exibirErro('Erro ao consultar o CEP. Verifique sua conexão.');
                    }
                }
            });
        }

        function salvarDadosDaEtapaAtual(formEl) {
            if (!formEl) return;
            const val = (id) => {
                const el = formEl.querySelector(`#${id}`);
                return el ? el.value.trim() : '';
            };

            if (state.etapaAtual === 1) {
                state.dadosPessoais.nome = val('input-nome');
                state.dadosPessoais.nascimento = val('input-nascimento');
                state.dadosPessoais.genero = val('select-genero');
                state.dadosPessoais.estadoCivil = val('select-estado-civil');
                state.dadosPessoais.cpf = val('input-cpf');
                state.dadosPessoais.rg = val('input-rg');
                state.dadosPessoais.email = val('input-email');
                state.dadosPessoais.celular = val('input-celular');
                state.dadosPessoais.telefone = val('input-telefone');
                state.dadosPessoais.linkedin = val('input-linkedin');
                state.dadosPessoais.portfolio = val('input-portfolio');
                state.dadosPessoais.cep = val('input-cep');
                state.dadosPessoais.logradouro = val('input-logradouro');
                state.dadosPessoais.numero = val('input-numero');
                state.dadosPessoais.complemento = val('input-complemento');
                state.dadosPessoais.bairro = val('select-bairro');
                state.dadosPessoais.cidade = val('select-cidade');
                state.dadosPessoais.estado = val('select-estado');
                atualizarNomeSidebar(state.dadosPessoais.nome);
            } else if (state.etapaAtual === 7) {
                const raca = formEl.querySelector('input[name="div-raca"]:checked');
                const genero = formEl.querySelector('input[name="div-genero"]:checked');
                const pcd = formEl.querySelector('input[name="div-pcd"]:checked');
                const idade = formEl.querySelector('input[name="div-idade"]:checked');
                const orientacao = formEl.querySelector('input[name="div-orientacao"]:checked');
                const pronomes = formEl.querySelector('input[name="div-pronomes"]:checked');
                const acessibilidade = formEl.querySelector('#div-acessibilidade');

                state.diversidade.raca = raca ? raca.value : '';
                state.diversidade.genero = genero ? genero.value : '';
                state.diversidade.pcd = pcd ? pcd.value : '';
                state.diversidade.faixaEtaria = idade ? idade.value : '';
                state.diversidade.orientacao = orientacao ? orientacao.value : '';
                state.diversidade.pronomes = pronomes ? pronomes.value : '';
                state.diversidade.acessibilidade = acessibilidade ? acessibilidade.value.trim() : '';
            }

            persistirEstadoPerfil(state);
        }

        function agendarSalvamentoAutomatico(formEl, onSalvo) {
            if (timerAutosave) clearTimeout(timerAutosave);
            timerAutosave = setTimeout(() => {
                salvarDadosDaEtapaAtual(formEl);
                if (typeof onSalvo === 'function') {
                    onSalvo();
                }
            }, 350);
        }

        const iconeCalendario = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;
        const iconeLinkedin = `<svg width="15" height="15" viewBox="0 0 24 24" fill="#0a66c2"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>`;
        const iconeLink = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#475569" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`;

        function obterConfigFormularioPorEtapa(etapaId) {
            if (etapaId === 1) {
                const dp = state.dadosPessoais;
                return {
                    mostrarBotaoVoltar: false,
                    textoContinuar: 'Continuar',
                    secoes: [
                        {
                            titulo: 'Dados pessoais',
                            icone: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
                            comFoto: true,
                            fotoUrl: dp.fotoUrl,
                            onFotoChange: (url) => {
                                state.dadosPessoais.fotoUrl = url;
                                persistirEstadoPerfil(state);
                            },
                            linhas: [
                                [
                                    { id: 'input-nome', label: 'Nome completo', placeholder: 'Digite seu nome completo', valor: dp.nome, obrigatorio: true },
                                    { id: 'input-nascimento', label: 'Data de nascimento', placeholder: 'dd/mm/aaaa', valor: dp.nascimento, maxLength: 10, obrigatorio: true, iconeDireita: iconeCalendario },
                                    { id: 'select-genero', label: 'Gênero', tipo: 'select', valor: dp.genero, opcoes: ['Feminino', 'Masculino', 'Não binário', 'Prefiro não informar'], obrigatorio: true }
                                ],
                                [
                                    { id: 'select-estado-civil', label: 'Estado civil', tipo: 'select', valor: dp.estadoCivil, opcoes: ['Solteiro(a)', 'Casado(a)', 'Divorciado(a)', 'Viúvo(a)'], obrigatorio: true },
                                    { id: 'input-cpf', label: 'CPF', placeholder: '000.000.000-00', valor: dp.cpf, maxLength: 14, obrigatorio: true },
                                    { id: 'input-rg', label: 'RG', placeholder: '00.000.000-0', valor: dp.rg, maxLength: 12, obrigatorio: true }
                                ],
                                [
                                    { id: 'input-email', label: 'E-mail', tipo: 'email', placeholder: 'seuemail@example.com', valor: dp.email, obrigatorio: true },
                                    { id: 'input-celular', label: 'Celular', placeholder: '(00) 00000-0000', valor: dp.celular, maxLength: 15, obrigatorio: true },
                                    { id: 'input-telefone', label: 'Telefone (opcional)', placeholder: '(00) 0000-0000', valor: dp.telefone, maxLength: 14 }
                                ],
                                [
                                    { id: 'input-linkedin', label: 'LinkedIn (opcional)', placeholder: 'https://www.linkedin.com/in/seu-perfil', valor: dp.linkedin, iconeEsquerda: iconeLinkedin },
                                    { id: 'input-portfolio', label: 'Portfólio (opcional)', placeholder: 'https://seuportfolio.com', valor: dp.portfolio, iconeEsquerda: iconeLink }
                                ]
                            ]
                        },
                        {
                            titulo: 'Endereço',
                            icone: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
                            linhas: [
                                [
                                    { id: 'input-cep', label: 'CEP', placeholder: '00000-000', valor: dp.cep, maxLength: 9, obrigatorio: true },
                                    { id: 'input-logradouro', label: 'Logradouro', placeholder: 'Rua, Avenida, etc.', valor: dp.logradouro, obrigatorio: true },
                                    { id: 'input-numero', label: 'Número', placeholder: 'Nº', valor: dp.numero, obrigatorio: true },
                                    { id: 'input-complemento', label: 'Complemento', placeholder: 'Apto, Bloco, Sala, etc.', valor: dp.complemento }
                                ],
                                [
                                    { id: 'select-bairro', label: 'Bairro', tipo: 'select', placeholder: 'Selecione o bairro...', valor: dp.bairro, opcoes: dp.bairro ? [dp.bairro, 'Centro', 'Campolim', 'Jardim Europa'] : ['Centro', 'Campolim', 'Jardim Europa'], obrigatorio: true },
                                    { id: 'select-cidade', label: 'Cidade', tipo: 'select', placeholder: 'Selecione a cidade...', valor: dp.cidade, opcoes: dp.cidade ? [dp.cidade, 'Sorocaba', 'Votorantim', 'São Paulo'] : ['Sorocaba', 'Votorantim', 'São Paulo'], obrigatorio: true },
                                    { id: 'select-estado', label: 'Estado', tipo: 'select', placeholder: 'Selecione', valor: dp.estado, opcoes: ['SP', 'RJ', 'MG', 'PR', 'SC', 'RS', 'BA', 'PE', 'CE', 'DF'], obrigatorio: true }
                                ]
                            ]
                        }
                    ]
                };
            }

            if (etapaId === 2) {
                return {
                    mostrarBotaoVoltar: true,
                    textoContinuar: 'Continuar',
                    secoes: [
                        {
                            titulo: 'Formação Académica',
                            icone: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>`,
                            linhas: [
                                [
                                    { id: 'f-instituicao', label: 'Instituição de ensino', placeholder: 'Nome da instituição...', obrigatorio: true },
                                    { id: 'f-curso', label: 'Curso', placeholder: 'Nome do curso...', obrigatorio: true }
                                ],
                                [
                                    { id: 'f-grau', label: 'Grau académico', placeholder: 'Ex: Bacharelado, Técnico...', obrigatorio: true },
                                    { id: 'f-situacao', label: 'Situação', tipo: 'select', opcoes: ['Em andamento', 'Concluído', 'Trancado'], obrigatorio: true },
                                    { id: 'f-inicio', label: 'Data de início', placeholder: 'dd/mm/aaaa', maxLength: 10, obrigatorio: true, iconeDireita: iconeCalendario },
                                    { id: 'f-fim', label: 'Data de conclusão', placeholder: 'dd/mm/aaaa', maxLength: 10, iconeDireita: iconeCalendario }
                                ],
                                [
                                    { id: 'f-cursando', label: 'Cursando atualmente', tipo: 'checkbox' }
                                ],
                                [
                                    { id: 'f-obs', label: 'Descrição / Observação', tipo: 'textarea', placeholder: 'Escreva aqui a descrição ou observação...' }
                                ]
                            ],
                            botaoAdicionar: {
                                texto: 'Adicionar formação',
                                onClick: (formEl) => adicionarFormacaoDoFormulario(formEl)
                            },
                            listaItens: {
                                titulo: 'Suas Formações',
                                textoVazio: 'Nenhuma formação cadastrada.',
                                itens: state.formacoes,
                                onRemover: (idx) => removerFormacaoItem(idx)
                            }
                        }
                    ]
                };
            }

            if (etapaId === 3) {
                return {
                    mostrarBotaoVoltar: true,
                    textoContinuar: 'Continuar',
                    secoes: [
                        {
                            titulo: 'Experiência profissional (opcional)',
                            icone: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>`,
                            linhas: [
                                [
                                    { id: 'exp-cargo', label: 'Cargo', placeholder: 'Nome do cargo...' },
                                    { id: 'exp-empresa', label: 'Empresa', placeholder: 'Nome da empresa...' }
                                ],
                                [
                                    { id: 'exp-contrato', label: 'Tipo de contrato', tipo: 'select', opcoes: ['CLT', 'PJ', 'Estágio', 'Temporário'] },
                                    { id: 'exp-inicio', label: 'Data de início', placeholder: 'dd/mm/aaaa', maxLength: 10, iconeDireita: iconeCalendario },
                                    { id: 'exp-fim', label: 'Data de conclusão', placeholder: 'dd/mm/aaaa', maxLength: 10, iconeDireita: iconeCalendario }
                                ],
                                [
                                    { id: 'exp-atual', label: 'Trabalho atual', tipo: 'checkbox' }
                                ],
                                [
                                    { id: 'exp-obs', label: 'Descrição / Observação', tipo: 'textarea', placeholder: 'Descreva suas responsabilidades e conquistas...' }
                                ]
                            ],
                            botaoAdicionar: {
                                texto: 'Adicionar Experiência',
                                onClick: (formEl) => adicionarExperienciaDoFormulario(formEl)
                            },
                            listaItens: {
                                titulo: 'Suas Experiências',
                                textoVazio: 'Nenhuma experiência cadastrada. Se for seu primeiro emprego, você pode avançar sem preencher.',
                                itens: state.experiencias,
                                onRemover: (idx) => removerExperienciaItem(idx)
                            }
                        }
                    ]
                };
            }

            if (etapaId === 4) {
                return {
                    mostrarBotaoVoltar: true,
                    textoContinuar: 'Continuar',
                    secoes: [
                        {
                            titulo: 'Cursos e Certificados (opcional)',
                            icone: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11"/></svg>`,
                            linhas: [
                                [
                                    { id: 'c-nome', label: 'Nome do curso/certificação', placeholder: 'Nome do curso/certificado...' },
                                    { id: 'c-instituicao', label: 'Instituição', placeholder: 'Nome da instituição...' }
                                ],
                                [
                                    { id: 'c-tipo', label: 'Tipo', tipo: 'select', opcoes: ['Curso', 'Certificado', 'Workshop', 'Bootcamp'] },
                                    { id: 'c-inicio', label: 'Data de início', placeholder: 'dd/mm/aaaa', maxLength: 10, iconeDireita: iconeCalendario },
                                    { id: 'c-fim', label: 'Data de conclusão', placeholder: 'dd/mm/aaaa', maxLength: 10, iconeDireita: iconeCalendario }
                                ],
                                [
                                    { id: 'c-cursando', label: 'Cursando atualmente', tipo: 'checkbox' }
                                ],
                                [
                                    { id: 'c-obs', label: 'Descrição / Observação', tipo: 'textarea', placeholder: 'Escreva aqui a descrição ou observação...' }
                                ]
                            ],
                            botaoAdicionar: {
                                texto: 'Adicionar Curso/Certificação',
                                onClick: (formEl) => adicionarCursoDoFormulario(formEl)
                            },
                            listaItens: {
                                titulo: 'Seus cursos e certificados',
                                textoVazio: 'Nenhum curso cadastrado.',
                                itens: state.cursos,
                                onRemover: (idx) => removerCursoItem(idx)
                            }
                        }
                    ]
                };
            }

            if (etapaId === 5) {
                return {
                    mostrarBotaoVoltar: true,
                    textoContinuar: 'Continuar',
                    secoes: [
                        {
                            titulo: 'Idiomas',
                            icone: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
                            linhas: [
                                [
                                    {
                                        id: 'i-idioma',
                                        label: 'Idioma',
                                        tipo: 'select',
                                        placeholder: 'Selecione o idioma...',
                                        opcoes: LISTA_IDIOMAS,
                                        obrigatorio: true
                                    },
                                    {
                                        id: 'i-nivel',
                                        label: 'Nível de proficiência',
                                        tipo: 'select',
                                        placeholder: 'Selecione o nível...',
                                        opcoes: ['Básico', 'Intermediário', 'Avançado', 'Fluente', 'Nativo'],
                                        obrigatorio: true
                                    }
                                ]
                            ],
                            botaoAdicionar: {
                                texto: 'Adicionar idioma',
                                onClick: (formEl) => adicionarIdiomaDoFormulario(formEl)
                            },
                            listaItens: {
                                titulo: 'Seus idiomas',
                                textoVazio: 'Nenhum idioma cadastrado.',
                                itens: state.idiomas,
                                onRemover: (idx) => removerIdiomaItem(idx)
                            }
                        }
                    ]
                };
            }

            if (etapaId === 6) {
                return {
                    mostrarBotaoVoltar: true,
                    textoContinuar: 'Continuar',
                    secoes: [
                        {
                            titulo: 'Habilidades (opcional)',
                            icone: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14"/></svg>`,
                            linhas: [
                                [
                                    {
                                        id: 'h-habilidade',
                                        label: 'Habilidade',
                                        placeholder: 'Ex: Excel, Comunicação, Trabalho em equipe, Organização...'
                                    }
                                ]
                            ],
                            botaoAdicionar: {
                                texto: 'Adicionar habilidade',
                                onClick: (formEl) => adicionarHabilidadeDoFormulario(formEl)
                            },
                            listaItens: {
                                titulo: 'Suas habilidades',
                                textoVazio: 'Nenhuma habilidade cadastrada.',
                                itens: state.habilidades,
                                onRemover: (idx) => removerHabilidadeItem(idx)
                            }
                        }
                    ]
                };
            }

            if (etapaId === 7) {
                return {
                    mostrarBotaoVoltar: true,
                    textoContinuar: 'Finalizar cadastro',
                    secoes: [
                        {
                            titulo: 'Diversidade',
                            icone: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
                            linhas: []
                        }
                    ]
                };
            }

            return null;
        }

        let alertaErroEl = null;
        let formularioAtualEl = null;

        function exibirErro(mensagem) {
            if (!alertaErroEl) return;
            const span = alertaErroEl.querySelector('#texto-alerta-erro');
            if (span) span.textContent = mensagem;
            alertaErroEl.style.display = 'flex';
            alertaErroEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }

        function dispararCarregamentoEtapa(etapa) {
            if (etapa === 2) {
                carregarFormacoesDaApi();
            } else if (etapa === 3) {
                carregarExperienciasDaApi();
            } else if (etapa === 4) {
                carregarCertificadosDaApi();
            } else if (etapa === 5) {
                carregarIdiomasDaApi();
            } else if (etapa === 6) {
                carregarHabilidadesDaApi();
            } else if (etapa === 7) {
                carregarDiversidadeDaApi();
            }
        }

        function renderizarTelaAtual() {
            conteudoPrincipal.innerHTML = '';

            if (state.etapaAtual > 7) {
                state.cadastroConcluido = true;
                persistirEstadoPerfil(state);

                conteudoPrincipal.innerHTML = `
                    <div class="card-sucesso-container">
                        <div class="sucesso-cabecalho">
                            <div class="sucesso-icone-check">✓</div>
                            <h2 class="sucesso-titulo">Cadastro concluído!</h2>
                            <p class="sucesso-subtitulo">As suas informações foram guardadas com sucesso. Agora o seu perfil está pronto para candidaturas e para ser encontrado pelos recrutadores.</p>
                        </div>

                        <div class="sucesso-banner-status">
                            Perfil atualizado com sucesso. Pode alterar as suas informações a qualquer momento.
                        </div>

                        <div class="secao-resumo-perfil">
                            <h3 class="resumo-titulo">Resumo do seu perfil</h3>
                            <div class="grid-opcoes-perfil">
                                <div class="card-opcao-item">
                                    <span class="card-opcao-check">✓</span>
                                    <div>
                                        <h4 class="card-opcao-titulo">Dados pessoais</h4>
                                        <p class="card-opcao-desc">${state.dadosPessoais.nome ? `${state.dadosPessoais.nome} • ` : ''}Informações básicas e contacto</p>
                                    </div>
                                </div>
                                <div class="card-opcao-item">
                                    <span class="card-opcao-check">✓</span>
                                    <div>
                                        <h4 class="card-opcao-titulo">Formação académica</h4>
                                        <p class="card-opcao-desc">${state.formacoes.length} formação(ões) registada(s)</p>
                                    </div>
                                </div>
                                <div class="card-opcao-item">
                                    <span class="card-opcao-check">✓</span>
                                    <div>
                                        <h4 class="card-opcao-titulo">Experiência profissional</h4>
                                        <p class="card-opcao-desc">${state.experiencias.length} experiência(s) registada(s)</p>
                                    </div>
                                </div>
                                <div class="card-opcao-item">
                                    <span class="card-opcao-check">✓</span>
                                    <div>
                                        <h4 class="card-opcao-titulo">Cursos e certificados</h4>
                                        <p class="card-opcao-desc">${state.cursos.length} curso(s) registado(s)</p>
                                    </div>
                                </div>
                                <div class="card-opcao-item">
                                    <span class="card-opcao-check">✓</span>
                                    <div>
                                        <h4 class="card-opcao-titulo">Idiomas</h4>
                                        <p class="card-opcao-desc">${state.idiomas.length} idioma(s) registado(s)</p>
                                    </div>
                                </div>
                                <div class="card-opcao-item">
                                    <span class="card-opcao-check">✓</span>
                                    <div>
                                        <h4 class="card-opcao-titulo">Habilidades</h4>
                                        <p class="card-opcao-desc">${state.habilidades.length} habilidade(s) registada(s)</p>
                                    </div>
                                </div>
                                <div class="card-opcao-item">
                                    <span class="card-opcao-check">✓</span>
                                    <div>
                                        <h4 class="card-opcao-titulo">Diversidade</h4>
                                        <p class="card-opcao-desc">Informações de diversidade e inclusão</p>
                                    </div>
                                </div>
                                <div class="card-opcao-item">
                                    <span class="card-opcao-check">✓</span>
                                    <div>
                                        <h4 class="card-opcao-titulo">Perfil completo</h4>
                                        <p class="card-opcao-desc">100% das etapas preenchidas</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="sucesso-dica-box">
                            <strong>Dica:</strong> Mantenha o seu perfil sempre atualizado para aumentar a relevância das oportunidades recomendadas para si.
                        </div>

                        <div class="sucesso-acoes">
                            <button type="button" id="btn-editar-dados" class="btn-resumo-secundario">
                                Editar meus dados
                            </button>
                            <button type="button" id="btn-voltar-dashboard" class="btn-resumo-primario">
                                Voltar ao início
                            </button>
                        </div>
                    </div>
                `;

                const btnEditar = conteudoPrincipal.querySelector('#btn-editar-dados');
                if (btnEditar) {
                    btnEditar.addEventListener('click', () => {
                        state.etapaAtual = 1;
                        persistirEstadoPerfil(state);
                        renderizarTelaAtual();
                    });
                }

                const btnDashboard = conteudoPrincipal.querySelector('#btn-voltar-dashboard');
                if (btnDashboard) {
                    btnDashboard.addEventListener('click', () => {
                        window.location.hash = '#dashboard-candidato';
                    });
                }

                return;
            }

            const h1 = document.createElement('h1');
            h1.className = 'titulo-pagina';
            h1.textContent = 'Meus dados';
            conteudoPrincipal.appendChild(h1);

            const pSub = document.createElement('p');
            pSub.className = 'subtitulo-pagina';
            pSub.textContent = 'Gerencie suas informações pessoais e profissionais. O seu progresso é guardado automaticamente.';
            conteudoPrincipal.appendChild(pSub);

            const stepperElement = criarStepper({
                etapaAtual: state.etapaAtual,
                onChange: (idDestino) => {
                    salvarDadosDaEtapaAtual(formularioAtualEl);
                    state.etapaAtual = idDestino;
                    persistirEstadoPerfil(state);
                    renderizarTelaAtual();
                    dispararCarregamentoEtapa(idDestino);
                }
            });
            conteudoPrincipal.appendChild(stepperElement);

            const configForm = obterConfigFormularioPorEtapa(state.etapaAtual);
            formularioAtualEl = criarFormularioDinamico(configForm);
            formularioAtualEl.dataset.etapa = String(state.etapaAtual);

            alertaErroEl = document.createElement('div');
            alertaErroEl.className = 'alerta-erro-formulario';
            alertaErroEl.style.display = 'none';
            alertaErroEl.innerHTML = `
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="8" x2="12" y2="13"></line>
                    <line x1="12" y1="16" x2="12" y2="16.01"></line>
                </svg>
                <span id="texto-alerta-erro"></span>
            `;
            formularioAtualEl.insertBefore(alertaErroEl, formularioAtualEl.firstChild);

            aplicarMascarasNaTela(formularioAtualEl);
            hidratarCamposEtapa1(formularioAtualEl);

            if (state.etapaAtual === 1) {
                configurarViaCep(formularioAtualEl);
                configurarLimpezaErroAoDigitar(formularioAtualEl, [
                    'input-nome', 'input-nascimento', 'select-genero',
                    'select-estado-civil', 'input-cpf', 'input-rg',
                    'input-email', 'input-celular', 'input-cep',
                    'input-logradouro', 'input-numero', 'select-bairro',
                    'select-cidade', 'select-estado'
                ]);
            } else if (state.etapaAtual === 2) {
                configurarEstadoAtualOuCursando(formularioAtualEl, {
                    checkboxId: 'f-cursando',
                    inputFimId: 'f-fim',
                    placeholderAtivo: 'dd/mm/aaaa',
                    textoAtual: 'Cursando atualmente',
                    selectSituacaoId: 'f-situacao',
                    valorSituacaoAtual: 'Em andamento'
                });
                configurarLimpezaErroAoDigitar(formularioAtualEl, [
                    'f-instituicao', 'f-curso', 'f-grau', 'f-situacao', 'f-inicio'
                ]);
                montarControlesListaDinamica(formularioAtualEl, {
                    idPrefix: 'formacao',
                    textoBotaoAdicionar: 'Adicionar formação',
                    tituloLista: 'Suas Formações',
                    textoVazio: 'Nenhuma formação cadastrada.',
                    itens: state.formacoes,
                    camposLimpar: ['f-instituicao', 'f-curso', 'f-grau', 'f-situacao', 'f-inicio', 'f-fim', 'f-obs'],
                    checkboxAtualId: 'f-cursando',
                    onAdicionar: adicionarFormacaoDoFormulario,
                    onRemover: (idx) => removerFormacaoItem(idx)
                });
            } else if (state.etapaAtual === 3) {
                configurarEstadoAtualOuCursando(formularioAtualEl, {
                    checkboxId: 'exp-atual',
                    inputFimId: 'exp-fim',
                    placeholderAtivo: 'dd/mm/aaaa',
                    textoAtual: 'Trabalho atual'
                });
                configurarLimpezaErroAoDigitar(formularioAtualEl, [
                    'exp-cargo', 'exp-empresa', 'exp-contrato', 'exp-inicio'
                ]);
                montarControlesListaDinamica(formularioAtualEl, {
                    idPrefix: 'experiencia',
                    textoBotaoAdicionar: 'Adicionar experiência',
                    tituloLista: 'Suas Experiências',
                    textoVazio: 'Nenhuma experiência cadastrada. Se for seu primeiro emprego, você pode avançar sem preencher.',
                    itens: state.experiencias,
                    camposLimpar: ['exp-cargo', 'exp-empresa', 'exp-contrato', 'exp-inicio', 'exp-fim', 'exp-obs'],
                    checkboxAtualId: 'exp-atual',
                    onAdicionar: adicionarExperienciaDoFormulario,
                    onRemover: (idx) => removerExperienciaItem(idx)
                });
            } else if (state.etapaAtual === 4) {
                configurarEstadoAtualOuCursando(formularioAtualEl, {
                    checkboxId: 'c-cursando',
                    inputFimId: 'c-fim',
                    placeholderAtivo: 'dd/mm/aaaa',
                    textoAtual: 'Cursando atualmente'
                });
                configurarLimpezaErroAoDigitar(formularioAtualEl, [
                    'c-nome', 'c-instituicao', 'c-tipo', 'c-inicio'
                ]);
                montarControlesListaDinamica(formularioAtualEl, {
                    idPrefix: 'curso',
                    textoBotaoAdicionar: 'Adicionar curso',
                    tituloLista: 'Seus Cursos e Certificados',
                    textoVazio: 'Nenhum curso cadastrado.',
                    itens: state.cursos,
                    camposLimpar: ['c-nome', 'c-instituicao', 'c-tipo', 'c-inicio', 'c-fim', 'c-obs'],
                    checkboxAtualId: 'c-cursando',
                    onAdicionar: adicionarCursoDoFormulario,
                    onRemover: (idx) => removerCursoItem(idx)
                });
            } else if (state.etapaAtual === 5) {
                configurarLimpezaErroAoDigitar(formularioAtualEl, ['i-idioma', 'i-nivel']);
                montarControlesListaDinamica(formularioAtualEl, {
                    idPrefix: 'idioma',
                    textoBotaoAdicionar: 'Adicionar idioma',
                    tituloLista: 'Seus idiomas',
                    textoVazio: 'Nenhum idioma cadastrado.',
                    itens: state.idiomas,
                    camposLimpar: ['i-idioma', 'i-nivel'],
                    onAdicionar: adicionarIdiomaDoFormulario,
                    onRemover: (idx) => removerIdiomaItem(idx)
                });
            } else if (state.etapaAtual === 6) {
                configurarLimpezaErroAoDigitar(formularioAtualEl, ['h-habilidade']);
                const inputHab = formularioAtualEl.querySelector('#h-habilidade');
                if (inputHab) {
                    inputHab.addEventListener('keydown', (e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            adicionarHabilidadeDoFormulario(formularioAtualEl);
                        }
                    });
                }
                montarControlesListaDinamica(formularioAtualEl, {
                    idPrefix: 'habilidade',
                    textoBotaoAdicionar: 'Adicionar habilidade',
                    tituloLista: 'Suas habilidades',
                    textoVazio: 'Nenhuma habilidade cadastrada.',
                    itens: state.habilidades,
                    camposLimpar: ['h-habilidade'],
                    onAdicionar: adicionarHabilidadeDoFormulario,
                    onRemover: (idx) => removerHabilidadeItem(idx)
                });
            } else if (state.etapaAtual === 7) {
                montarSecaoDiversidade(formularioAtualEl);
            }

            const statusAutosaveEl = document.createElement('div');
            statusAutosaveEl.className = 'status-autosave-rascunho';
            statusAutosaveEl.style.cssText = 'font-size:12.5px;color:#475569;margin:8px 0 12px;display:flex;align-items:center;gap:8px;';
            statusAutosaveEl.innerHTML = `<span style="color:#16a34a;">●</span><span id="texto-status-autosave">Salvamento automático ativo</span>`;

            const atualizarIndicadorSalvo = (mensagemCustom = null) => {
                const hora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                const spanTexto = statusAutosaveEl.querySelector('#texto-status-autosave');
                if (spanTexto) {
                    spanTexto.textContent = mensagemCustom || `Rascunho guardado automaticamente às ${hora}`;
                }
            };

            const barraAcoesForm = formularioAtualEl.querySelector('.acoes-formulario');
            if (barraAcoesForm && !barraAcoesForm.querySelector('#btn-salvar-rascunho')) {
                const btnSalvarRascunho = document.createElement('button');
                btnSalvarRascunho.type = 'button';
                btnSalvarRascunho.id = 'btn-salvar-rascunho';
                btnSalvarRascunho.className = 'btn-resumo-secundario';
                btnSalvarRascunho.textContent = 'Salvar agora';
                btnSalvarRascunho.addEventListener('click', async () => {
                    salvarDadosDaEtapaAtual(formularioAtualEl);
                    if (state.etapaAtual === 1) {
                        btnSalvarRascunho.disabled = true;
                        const textoOriginal = btnSalvarRascunho.textContent;
                        btnSalvarRascunho.textContent = 'Guardando...';
                        try {
                            await salvarDadosPessoaisNaApi();
                            const hora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                            atualizarIndicadorSalvo(`Dados pessoais guardados no servidor às ${hora}`);
                        } catch (err) {
                            exibirErro(err.message);
                        } finally {
                            btnSalvarRascunho.disabled = false;
                            btnSalvarRascunho.textContent = textoOriginal;
                        }
                    } else if (state.etapaAtual === 7) {
                        btnSalvarRascunho.disabled = true;
                        const textoOriginal = btnSalvarRascunho.textContent;
                        btnSalvarRascunho.textContent = 'Guardando...';
                        try {
                            await salvarDiversidadeNaApi();
                            const hora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                            atualizarIndicadorSalvo(`Diversidade guardada no servidor às ${hora}`);
                        } catch (err) {
                            exibirErro(err.message);
                        } finally {
                            btnSalvarRascunho.disabled = false;
                            btnSalvarRascunho.textContent = textoOriginal;
                        }
                    } else {
                        atualizarIndicadorSalvo();
                    }
                });
                barraAcoesForm.insertBefore(btnSalvarRascunho, barraAcoesForm.firstChild);
            }

            formularioAtualEl.insertBefore(statusAutosaveEl, barraAcoesForm || formularioAtualEl.lastChild);

            formularioAtualEl.addEventListener('input', () => {
                agendarSalvamentoAutomatico(formularioAtualEl, atualizarIndicadorSalvo);
            });

            formularioAtualEl.addEventListener('change', () => {
                agendarSalvamentoAutomatico(formularioAtualEl, atualizarIndicadorSalvo);
            });

            const btnContinuar = formularioAtualEl.querySelector('#btn-continuar');
            if (btnContinuar) {
                btnContinuar.addEventListener('click', async () => {
                    salvarDadosDaEtapaAtual(formularioAtualEl);

                    if (state.etapaAtual === 1) {
                        const idsObrigatorios = [
                            'input-nome', 'input-nascimento', 'select-genero',
                            'select-estado-civil', 'input-cpf', 'input-rg',
                            'input-email', 'input-celular', 'input-cep',
                            'input-logradouro', 'input-numero', 'select-bairro',
                            'select-cidade', 'select-estado'
                        ];
                        if (!validarCamposObrigatorios(
                            formularioAtualEl,
                            idsObrigatorios,
                            'Existem campos obrigatórios não preenchidos. Verifique os itens destacados em vermelho.'
                        )) {
                            return;
                        }

                        btnContinuar.disabled = true;
                        const textoOriginal = btnContinuar.textContent;
                        btnContinuar.textContent = 'Guardando...';
                        try {
                            await salvarDadosPessoaisNaApi();
                        } catch (err) {
                            btnContinuar.disabled = false;
                            btnContinuar.textContent = textoOriginal;
                            exibirErro(err.message);
                            return;
                        }
                        btnContinuar.disabled = false;
                        btnContinuar.textContent = textoOriginal;
                    } else if (state.etapaAtual === 2) {
                        const camposFormacao = [
                            'f-instituicao',
                            'f-curso',
                            'f-grau',
                            'f-situacao',
                            'f-inicio',
                            'f-fim',
                            'f-obs'
                        ];
                        const algumCampoPreenchido = camposFormacao.some(id => {
                            const el = formularioAtualEl.querySelector(`#${id}`);
                            if (!el) return false;
                            if (el.type === 'checkbox') return el.checked;
                            return Boolean(el.value.trim());
                        });

                        if (algumCampoPreenchido) {
                            exibirErro('Clique em "+ Adicionar formação" para guardar a formação preenchida ou em "Limpar campos" para avançar.');
                            return;
                        }

                        if (state.formacoes.length === 0) {
                            exibirErro('Adicione pelo menos uma formação académica antes de continuar.');
                            return;
                        }
                    } else if (state.etapaAtual === 3) {
                        const camposExperiencia = [
                            'exp-cargo',
                            'exp-empresa',
                            'exp-contrato',
                            'exp-inicio',
                            'exp-fim',
                            'exp-obs'
                        ];
                        const algumPreenchido = camposExperiencia.some(id => {
                            const el = formularioAtualEl.querySelector(`#${id}`);
                            if (!el) return false;
                            if (el.type === 'checkbox') return el.checked;
                            return Boolean(el.value.trim());
                        });

                        if (algumPreenchido) {
                            exibirErro('Clique em "+ Adicionar experiência" para guardar a experiência preenchida ou em "Limpar campos" para avançar.');
                            return;
                        }
                    } else if (state.etapaAtual === 4) {
                        const camposCurso = ['c-nome', 'c-instituicao', 'c-tipo', 'c-inicio', 'c-fim', 'c-obs'];
                        const algumPreenchido = camposCurso.some(id => {
                            const el = formularioAtualEl.querySelector(`#${id}`);
                            if (!el) return false;
                            if (el.type === 'checkbox') return el.checked;
                            return Boolean(el.value.trim());
                        });

                        if (algumPreenchido) {
                            exibirErro('Clique em "+ Adicionar Curso/Certificação" para guardar o item preenchido ou em "Limpar campos" para avançar.');
                            return;
                        }
                    } else if (state.etapaAtual === 5) {
                        const idiomaVal = formularioAtualEl.querySelector('#i-idioma')?.value.trim();
                        const nivelVal = formularioAtualEl.querySelector('#i-nivel')?.value.trim();
                        if ((idiomaVal || nivelVal) || state.idiomas.length === 0) {
                            if (!validarCamposObrigatorios(
                                formularioAtualEl,
                                ['i-idioma', 'i-nivel'],
                                'Adicione ao menos um idioma ou preencha os campos antes de continuar.'
                            )) {
                                return;
                            }
                        }
                    } else if (state.etapaAtual === 6) {
                        const habVal = formularioAtualEl.querySelector('#h-habilidade')?.value.trim();
                        if (habVal) {
                            exibirErro('Clique em "+ Adicionar habilidade" para incluir a habilidade digitada ou limpe o campo para continuar.');
                            return;
                        }
                    } else if (state.etapaAtual === 7) {
                        btnContinuar.disabled = true;
                        const textoOriginal = btnContinuar.textContent;
                        btnContinuar.textContent = 'A finalizar...';
                        try {
                            await salvarDiversidadeNaApi();
                            state.cadastroConcluido = true;
                        } catch (err) {
                            btnContinuar.disabled = false;
                            btnContinuar.textContent = textoOriginal;
                            exibirErro(err.message);
                            return;
                        }
                        btnContinuar.disabled = false;
                        btnContinuar.textContent = textoOriginal;
                    }

                    state.etapaAtual++;
                    persistirEstadoPerfil(state);
                    renderizarTelaAtual();
                    dispararCarregamentoEtapa(state.etapaAtual);
                });
            }

            const btnVoltar = formularioAtualEl.querySelector('#btn-voltar');
            if (btnVoltar) {
                btnVoltar.addEventListener('click', () => {
                    salvarDadosDaEtapaAtual(formularioAtualEl);
                    if (state.etapaAtual > 1) {
                        state.etapaAtual--;
                        persistirEstadoPerfil(state);
                        renderizarTelaAtual();
                        dispararCarregamentoEtapa(state.etapaAtual);
                    }
                });
            }

            const btnCancelar = formularioAtualEl.querySelector('#btn-cancelar');
            if (btnCancelar) {
                btnCancelar.addEventListener('click', () => {
                    salvarDadosDaEtapaAtual(formularioAtualEl);
                    window.location.hash = '#dashboard-candidato';
                });
            }

            conteudoPrincipal.appendChild(formularioAtualEl);
        }

        const salvarAoSair = () => {
            if (formularioAtualEl) {
                salvarDadosDaEtapaAtual(formularioAtualEl);
            }
            persistirEstadoPerfil(state);
        };

        window.addEventListener('beforeunload', salvarAoSair);
        window.addEventListener('pagehide', salvarAoSair);

        renderizarTelaAtual();
        carregarDadosPessoaisDaApi();
        carregarFormacoesDaApi();
        carregarExperienciasDaApi();
        carregarCertificadosDaApi();
        carregarIdiomasDaApi();
        carregarHabilidadesDaApi();
        carregarDiversidadeDaApi();
        containerPagina.appendChild(conteudoPrincipal);
        return containerPagina;

    } catch (err) {
        console.error('Erro crítico ao renderizar Meus Dados:', err);
        const erroDiv = document.createElement('div');
        erroDiv.className = 'erro-critico-container';
        erroDiv.innerHTML = `<h3>Erro ao carregar a página:</h3><pre>${err.message}</pre>`;
        return erroDiv;
    }
}