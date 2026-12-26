import { api } from '../utils/api.js';
import { mascararTelefone } from '../utils/mascaras.js';
import { criarSidebar } from '../components/sidebar.js';
import { criarFormularioDinamico } from '../components/form.js';
import { criarStepper } from '../components/stepper.js';

const STORAGE_KEY_PERFIL = 'conecta_talent_perfil_candidato_v1';
const ENDPOINT_PERFIL_CANDIDATO = '/api/candidatos/perfil';

const LISTA_IDIOMAS = [
    'Português', 'Inglês', 'Espanhol', 'Francês', 'Alemão', 'Italiano',
    'Japonês', 'Mandarim', 'Coreano', 'Russo', 'Árabe', 'Holandês',
    'Sueco', 'Norueguês', 'Dinamarquês', 'Polonês', 'Turco', 'Grego',
    'Hebraico', 'Hindi', 'Bengali', 'Tailandês', 'Vietnamita', 'Indonésio',
    'Malaio', 'Húngaro', 'Tcheco', 'Romeno', 'Finlandês', 'Ucraniano', 'Libras'
];

const OPCOES_GRAU_ACADEMICO = [
    'Ensino Fundamental', 'Ensino Médio', 'Técnico', 'Tecnólogo',
    'Bacharelado', 'Licenciatura', 'Pós-graduação / Especialização',
    'MBA', 'Mestrado', 'Doutorado'
];

let timerAutosave = null;
let alertaErroAtivoEl = null;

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
            raca: '', genero: '', pcd: '', faixaEtaria: '',
            orientacao: '', pronomes: '', acessibilidade: ''
        }
    };
}

function carregarEstadoSalvo() {
    const base = criarEstadoInicial();
    const atualMemoria = window.perfilCandidatoState || {};
    let parsedStorage = {};

    try {
        const bruto = localStorage.getItem(STORAGE_KEY_PERFIL);
        if (bruto) parsedStorage = JSON.parse(bruto) || {};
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

    window.perfilCandidatoState = mesclado;
    return window.perfilCandidatoState;
}

function persistirEstadoPerfil(state) {
    window.perfilCandidatoState = state;
    try {
        localStorage.setItem(STORAGE_KEY_PERFIL, JSON.stringify(state));
    } catch (_) {
        // Ignora falhas de storage
    }
}

function obterNomeSidebarCandidato(state) {
    const direto = String(
        state?.dadosPessoais?.nome
        || state?.perfil?.nome
        || state?.nome
        || window.perfilCandidatoState?.dadosPessoais?.nome
        || ''
    ).trim();
    if (direto) return direto;

    try {
        const bruto = localStorage.getItem(STORAGE_KEY_PERFIL);
        if (bruto) {
            const parsed = JSON.parse(bruto) || {};
            const salvo = String(
                parsed?.dadosPessoais?.nome
                || parsed?.perfil?.nome
                || parsed?.nome
                || ''
            ).trim();
            if (salvo) return salvo;
        }
    } catch (_) {
        // Ignora falhas de storage
    }

    return 'Candidato';
}

export function carregarPerfilCandidatoSalvo() {
    return carregarEstadoSalvo();
}

export function validarCadastroManualCandidato(perfil) {
    const dados = perfil || carregarEstadoSalvo() || {};
    const dp = dados.dadosPessoais || {};
    const obrigatorios = [
        ['nome', 'Nome completo'], ['nascimento', 'Data de nascimento'],
        ['cpf', 'CPF'], ['celular', 'Celular'], ['cep', 'CEP'],
        ['logradouro', 'Logradouro'], ['numero', 'Número'], ['bairro', 'Bairro'],
        ['cidade', 'Cidade'], ['estado', 'Estado']
    ];

    const faltantes = obrigatorios
        .filter(([campo]) => !String(dp[campo] || dados[campo] || '').trim())
        .map(([, rotulo]) => rotulo);

    return {
        perfil: dados,
        completo: faltantes.length === 0,
        percentualPreenchimento: Math.round(((obrigatorios.length - faltantes.length) / obrigatorios.length) * 100),
        primeiraEtapaPendente: 1,
        pendenciasPorEtapa: faltantes.length
            ? [{ etapa: 1, titulo: 'Dados pessoais e endereço', campos: faltantes }]
            : []
    };
}

function formatarDataParaBR(valor) {
    if (!valor) return '';
    const s = String(valor).trim();
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) return s;
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return `${m[3]}/${m[2]}/${m[1]}`;
    return '';
}

function formatarDataParaISO(valor) {
    if (!valor) return '';
    const s = String(valor).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (m) return `${m[3]}-${m[2]}-${m[1]}`;
    return '';
}

function obterValorDataInput(formEl, id) {
    const el = formEl?.querySelector(`#${id}`);
    if (!el) return '';
    const raw = String(el.value || '').trim();
    if (!raw) return '';
    return formatarDataParaBR(raw) || raw;
}

function formatarTelefoneServidor(telObj) {
    if (!telObj) return '';
    const t = telObj.telefone || telObj;
    const ddd = String(t.ddd || '').replace(/\D/g, '');
    const num = String(t.numero || '').replace(/\D/g, '');
    if (!ddd || !num) return '';
    if (num.length === 9) return `(${ddd}) ${num.slice(0, 5)}-${num.slice(5)}`;
    if (num.length === 8) return `(${ddd}) ${num.slice(0, 4)}-${num.slice(4)}`;
    return `(${ddd}) ${num}`;
}

function decomporTelefone(telefoneFormatado, tipoTelefone) {
    const digitos = String(telefoneFormatado || '').replace(/\D/g, '');
    if (digitos.length < 10) return null;
    return {
        tipo_telefone: tipoTelefone,
        ddd: digitos.slice(0, 2),
        numero: digitos.slice(2)
    };
}

function normalizarStatusFormacaoBackend(situacao, cursando) {
    if (cursando) return 'Em andamento';
    const s = String(situacao || '').trim().toLowerCase();
    if (s === 'concluído' || s === 'concluido') return 'Concluído';
    if (s === 'trancado') return 'Trancado';
    return 'Em andamento';
}

function montarPayloadPerfilServidor(state) {
    const dp = state.dadosPessoais || {};
    const div = state.diversidade || {};

    const telefones = [
        decomporTelefone(dp.celular, 'Celular'),
        decomporTelefone(dp.telefone, 'Fixo')
    ].filter(Boolean);

    const formacoesPayload = (state.formacoes || [])
        .map((f) => {
            const raw = f?.raw || {};
            const inicioIso = formatarDataParaISO(raw.inicio || f?.data_inicio);
            const cursando = Boolean(raw.cursando ?? (raw.situacao === 'Cursando'));
            const fimIso = cursando ? null : (formatarDataParaISO(raw.fim || f?.data_fim) || null);
            const statusFormacao = normalizarStatusFormacaoBackend(raw.situacao || f?.status_formacao, cursando);

            return {
                curso: String(raw.curso || f?.curso || '').trim(),
                nivel: String(raw.grau || f?.nivel || 'Graduação').trim(),
                instituicao: String(raw.instituicao || f?.instituicao || '').trim(),
                status_formacao: statusFormacao,
                data_inicio: inicioIso,
                data_fim: fimIso,
                descricao_formacao: raw.obs ?? f?.descricao_formacao ?? ''
            };
        })
        .filter(f => f.curso && f.instituicao && f.data_inicio);

    const experienciasPayload = (state.experiencias || [])
        .map((e) => {
            const raw = e?.raw || {};
            const inicioIso = formatarDataParaISO(raw.inicio || e?.data_inicio);
            const atual = Boolean(raw.atual ?? e?.emprego_atual);
            const fimIso = atual ? null : (formatarDataParaISO(raw.fim || e?.data_fim) || null);

            return {
                cargo: String(raw.cargo || e?.cargo || '').trim(),
                empresa: String(raw.empresa || e?.empresa || '').trim(),
                localizacao: String(raw.localizacao || e?.localizacao || '').trim(),
                tipo_contrato: raw.contrato || e?.tipo_contrato || null,
                data_inicio: inicioIso,
                data_fim: fimIso,
                emprego_atual: atual,
                descricao_experiencia: raw.obs ?? e?.descricao_experiencia ?? null
            };
        })
        .filter(e => e.cargo && e.empresa && e.data_inicio);

    const cursosPayload = (state.cursos || [])
        .map((c) => {
            const raw = c?.raw || {};
            const inicioIso = formatarDataParaISO(raw.inicio || c?.data_inicio) || null;
            const cursando = Boolean(raw.cursando);
            const fimIso = cursando ? null : (formatarDataParaISO(raw.fim || c?.data_fim) || null);

            return {
                nome_certificado: String(raw.nome || c?.nome_certificado || '').trim(),
                instituicao: String(raw.instituicao || c?.instituicao || '').trim(),
                tipo: raw.tipo || c?.tipo || null,
                data_inicio: inicioIso,
                data_fim: fimIso
            };
        })
        .filter(c => c.nome_certificado && c.instituicao);

    const idiomasPayload = (state.idiomas || [])
        .map((i) => {
            const raw = i?.raw || {};
            return {
                nome: String(raw.idioma || i?.nome || '').trim(),
                proficiencia: String(raw.nivel || i?.proficiencia || '').trim()
            };
        })
        .filter(i => i.nome && i.proficiencia);

    const habilidadesPayload = (state.habilidades || [])
        .map((h) => {
            if (typeof h === 'string') return { nome_habilidade: h.trim() };
            const raw = h?.raw || {};
            return {
                nome_habilidade: String(raw.nome || h?.nome_habilidade || h?.titulo || '').trim()
            };
        })
        .filter(h => h.nome_habilidade);

    const diversidadePayload = {
        raca_cor: div.raca || div.raca_cor || null,
        identidade_genero: div.genero || div.identidade_genero || null,
        pcd: div.pcd || null,
        faixa_etaria: div.faixaEtaria || div.faixa_etaria || null,
        orientacao_sexual: div.orientacao || div.orientacao_sexual || null,
        pronomes: div.pronomes || null,
        acessibilidade: (div.acessibilidade || '').trim() || null
    };

    return {
        email: dp.email || '',
        dadosPessoais: {
            ...dp,
            nascimentoIso: formatarDataParaISO(dp.nascimento) || null
        },
        endereco: {
            cep: String(dp.cep || '').replace(/\D/g, ''),
            logradouro: dp.logradouro || '',
            numero: dp.numero || '',
            complemento: dp.complemento || '',
            bairro: dp.bairro || '',
            cidade: dp.cidade || '',
            estado: dp.estado || ''
        },
        perfil: {
            nome: dp.nome || '',
            data_nascimento: formatarDataParaISO(dp.nascimento) || null,
            genero: dp.genero || '',
            estado_civil: dp.estadoCivil || '',
            cpf: String(dp.cpf || '').replace(/\D/g, ''),
            rg: dp.rg || '',
            linkedin: dp.linkedin || '',
            url_portfolio: dp.portfolio || '',
            foto_url: dp.fotoUrl || '',
            telefones,
            diversidade: diversidadePayload
        },
        diversidade: diversidadePayload,
        formacoes: formacoesPayload,
        experiencias: experienciasPayload,
        cursos: cursosPayload,
        certificados: cursosPayload,
        idiomas: idiomasPayload,
        habilidades: habilidadesPayload
    };
}

function mapearFormacoesServidor(lista = []) {
    return lista
        .filter(f => f && (f.curso || f.instituicao))
        .map((f) => {
            const ini = formatarDataParaBR(f.data_inicio);
            const fim = formatarDataParaBR(f.data_fim);
            const cursando = f.status_formacao === 'Em andamento' && !f.data_fim;
            const sitUi = f.status_formacao === 'Em andamento' ? 'Cursando' : (f.status_formacao || '');
            return {
                titulo: `${f.curso || ''}${f.nivel ? ` (${f.nivel})` : ''}`,
                subtitulo: `${f.instituicao || ''}${sitUi ? ` • ${sitUi}` : ''}${f.descricao_formacao ? ` — ${f.descricao_formacao}` : ''}`,
                periodo: `${ini} - ${cursando ? 'Cursando atualmente' : (fim || 'Não informada')}`,
                raw: {
                    instituicao: f.instituicao || '',
                    curso: f.curso || '',
                    grau: f.nivel || '',
                    situacao: sitUi,
                    inicio: ini,
                    fim,
                    cursando,
                    obs: f.descricao_formacao || ''
                }
            };
        });
}

function mapearExperienciasServidor(lista = []) {
    return lista
        .filter(e => e && (e.cargo || e.empresa))
        .map((e) => {
            const ini = formatarDataParaBR(e.data_inicio);
            const fim = formatarDataParaBR(e.data_fim);
            const atual = Boolean(e.emprego_atual);
            return {
                titulo: `${e.cargo || ''}${e.tipo_contrato ? ` (${e.tipo_contrato})` : ''}`,
                subtitulo: `${e.empresa || ''}${e.localizacao ? ` • ${e.localizacao}` : ''}${e.descricao_experiencia ? ` — ${e.descricao_experiencia}` : ''}`,
                periodo: `${ini} - ${atual ? 'Trabalho atual' : (fim || 'Não informada')}`,
                raw: {
                    cargo: e.cargo || '',
                    empresa: e.empresa || '',
                    localizacao: e.localizacao || '',
                    contrato: e.tipo_contrato || '',
                    inicio: ini,
                    fim,
                    atual,
                    obs: e.descricao_experiencia || ''
                }
            };
        });
}

function mapearCertificadosServidor(lista = []) {
    return lista
        .filter(c => c && (c.nome_certificado || c.instituicao))
        .map((c) => {
            const ini = formatarDataParaBR(c.data_inicio);
            const fim = formatarDataParaBR(c.data_fim);
            const cursando = Boolean(c.data_inicio && !c.data_fim);
            return {
                titulo: `${c.nome_certificado || ''}${c.tipo ? ` (${c.tipo})` : ''}`,
                subtitulo: `${c.instituicao || ''}`,
                periodo: `${ini} - ${cursando ? 'Cursando atualmente' : (fim || 'Não informada')}`,
                raw: {
                    nome: c.nome_certificado || '',
                    instituicao: c.instituicao || '',
                    tipo: c.tipo || '',
                    inicio: ini,
                    fim,
                    cursando,
                    obs: ''
                }
            };
        });
}

function mapearIdiomasServidor(lista = []) {
    return lista
        .filter(i => i && (i.nome || i.proficiencia))
        .map((i) => {
            const nome = i.nome || '';
            const prof = i.proficiencia || '';
            const bandeiraImg = obterBandeiraIdioma(nome);
            return {
                titulo: `<div class="item-idioma-conteudo">${bandeiraImg}<span>${nome}</span></div>`,
                subtitulo: `Nível: ${prof}`,
                raw: { idioma: nome, nivel: prof }
            };
        });
}

function mapearHabilidadesServidor(lista = []) {
    return lista
        .map((h) => (typeof h === 'string' ? h : (h?.nome_habilidade || h?.nome || h?.titulo || '')).trim())
        .filter(Boolean)
        .map((nome) => ({ titulo: nome, raw: { nome } }));
}

function mesclarPerfilDoServidor(state, resposta) {
    const perfil = resposta?.perfil || resposta || {};
    const end = resposta?.endereco || perfil?.endereco || {};
    const emailServidor = resposta?.email || perfil?.email || '';

    const telefones = Array.isArray(perfil.telefones) ? perfil.telefones : [];
    const cel = telefones.find(t => String(t.tipo_telefone || '').toLowerCase().includes('cel'));
    const fixo = telefones.find(t => !String(t.tipo_telefone || '').toLowerCase().includes('cel'));

    const dp = state.dadosPessoais;
    state.dadosPessoais = {
        ...dp,
        nome: dp.nome || perfil.nome || '',
        nascimento: dp.nascimento || formatarDataParaBR(perfil.data_nascimento) || '',
        genero: dp.genero || perfil.genero || '',
        estadoCivil: dp.estadoCivil || perfil.estado_civil || '',
        cpf: dp.cpf || perfil.cpf || '',
        rg: dp.rg || perfil.rg || '',
        email: emailServidor || dp.email || '',
        celular: dp.celular || formatarTelefoneServidor(cel) || '',
        telefone: dp.telefone || formatarTelefoneServidor(fixo) || '',
        linkedin: dp.linkedin || perfil.linkedin || '',
        portfolio: dp.portfolio || perfil.url_portfolio || '',
        fotoUrl: dp.fotoUrl || perfil.foto_url || '',
        cep: dp.cep || end.cep || '',
        logradouro: dp.logradouro || end.logradouro || '',
        numero: dp.numero || end.numero || '',
        complemento: dp.complemento || end.complemento || '',
        bairro: dp.bairro || end.bairro || '',
        cidade: dp.cidade || end.cidade || '',
        estado: dp.estado || end.estado || ''
    };

    if (perfil.diversidade) {
        const div = perfil.diversidade;
        state.diversidade = {
            raca: div.raca_cor || state.diversidade.raca || '',
            genero: div.identidade_genero || state.diversidade.genero || '',
            pcd: div.pcd || state.diversidade.pcd || '',
            faixaEtaria: div.faixa_etaria || state.diversidade.faixaEtaria || '',
            orientacao: div.orientacao_sexual || state.diversidade.orientacao || '',
            pronomes: div.pronomes || state.diversidade.pronomes || '',
            acessibilidade: div.acessibilidade || state.diversidade.acessibilidade || ''
        };
    }

    const formacoesSrv = perfil.formacoes ?? resposta?.formacoes;
    if (Array.isArray(formacoesSrv)) {
        const mapeadas = mapearFormacoesServidor(formacoesSrv);
        if (mapeadas.length || !state.formacoes.length) state.formacoes = mapeadas;
    }

    const experienciasSrv = perfil.experiencias ?? resposta?.experiencias;
    if (Array.isArray(experienciasSrv)) {
        const mapeadas = mapearExperienciasServidor(experienciasSrv);
        if (mapeadas.length || !state.experiencias.length) state.experiencias = mapeadas;
    }

    const certificadosSrv = perfil.certificados ?? resposta?.certificados ?? resposta?.cursos;
    if (Array.isArray(certificadosSrv)) {
        const mapeadas = mapearCertificadosServidor(certificadosSrv);
        if (mapeadas.length || !state.cursos.length) state.cursos = mapeadas;
    }

    const idiomasSrv = perfil.idiomas ?? resposta?.idiomas;
    if (Array.isArray(idiomasSrv)) {
        const mapeadas = mapearIdiomasServidor(idiomasSrv);
        if (mapeadas.length || !state.idiomas.length) state.idiomas = mapeadas;
    }

    const habilidadesSrv = perfil.habilidades ?? resposta?.habilidades;
    if (Array.isArray(habilidadesSrv)) {
        const mapeadas = mapearHabilidadesServidor(habilidadesSrv);
        if (mapeadas.length || !state.habilidades.length) state.habilidades = mapeadas;
    }

    persistirEstadoPerfil(state);
}

async function salvarPerfilNoServidor(state) {
    if (typeof api !== 'function') throw new Error('Cliente da API indisponível.');
    const payload = montarPayloadPerfilServidor(state);

    try {
        return await api(ENDPOINT_PERFIL_CANDIDATO, {
            method: 'PUT',
            body: JSON.stringify(payload)
        });
    } catch (err) {
        const status = err?.status || err?.response?.status;
        if (status === 404 || status === 405) {
            return await api(ENDPOINT_PERFIL_CANDIDATO, {
                method: 'POST',
                body: JSON.stringify(payload)
            });
        }
        throw err;
    }
}

async function sincronizarPerfilDoServidor(state, onAtualizado) {
    try {
        if (typeof api !== 'function') return;
        const resposta = await api(ENDPOINT_PERFIL_CANDIDATO, { method: 'GET' });
        if (resposta) {
            mesclarPerfilDoServidor(state, resposta);
            if (typeof onAtualizado === 'function') onAtualizado();
        }
    } catch (_) {
        // Mantém rascunho local se o backend não estiver disponível
    }
}

function obterBandeiraIdioma(nomeIdioma) {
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

    return codigoPais
        ? `<img src="https://flagcdn.com/w80/${codigoPais}.png" alt="${nomeIdioma}" class="bandeira-idioma-img">`
        : `<span class="bandeira-idioma-fallback">🌐</span>`;
}

export function renderMeusDados() {
    try {
        const state = carregarEstadoSalvo();
        if (!state.diversidade) state.diversidade = criarEstadoInicial().diversidade;

        const containerPagina = document.createElement('div');
        containerPagina.className = 'pagina-layout-dashboard';

        let sidebarEl = criarSidebar('candidato', obterNomeSidebarCandidato(state));
        containerPagina.appendChild(sidebarEl);

        const conteudoPrincipal = document.createElement('main');
        conteudoPrincipal.className = 'conteudo-principal';

        function atualizarSidebarCandidato() {
            const nomeAtual = obterNomeSidebarCandidato(state);
            const novoSidebar = criarSidebar('candidato', nomeAtual);
            if (sidebarEl?.isConnected) {
                sidebarEl.replaceWith(novoSidebar);
            } else {
                containerPagina.prepend(novoSidebar);
            }
            sidebarEl = novoSidebar;
        }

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
            celular: mascararTelefone,
            telefone: mascararTelefone
        };

        function aplicarValorCampo(formEl, id, valor) {
            if (!formEl || valor === undefined || valor === null) return;
            const el = formEl.querySelector(`#${id}`);
            if (!el) return;
            const texto = String(valor);
            if (el.tagName === 'SELECT') {
                if (texto) {
                    const existe = Array.from(el.options).some(o => o.value === texto || o.textContent.trim() === texto);
                    if (!existe) {
                        const op = document.createElement('option');
                        op.value = texto;
                        op.textContent = texto;
                        el.appendChild(op);
                    }
                    el.value = texto;
                }
            } else if (el.type === 'date') {
                el.value = formatarDataParaISO(texto);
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

        function configurarCamposData(formEl) {
            ['input-nascimento', 'f-inicio', 'f-fim', 'exp-inicio', 'exp-fim', 'c-inicio', 'c-fim'].forEach(id => {
                const grupo = formEl.querySelector(`#${id}`)?.closest('.grupo-campo');
                if (!grupo) return;
                grupo.querySelectorAll('input').forEach((inp, idx) => { if (idx > 0) inp.remove(); });
                const inputData = grupo.querySelector('input');
                if (!inputData) return;
                const valIso = formatarDataParaISO(inputData.value);
                inputData.type = 'date';
                inputData.removeAttribute('maxLength');
                inputData.removeAttribute('inputMode');
                inputData.classList.add('input-data-criar-vaga');
                inputData.style.width = '100%';
                inputData.style.boxSizing = 'border-box';
                if (valIso) inputData.value = valIso;
                if (id === 'input-nascimento') inputData.autocomplete = 'bday';
                inputData.closest('.input-wrapper')?.querySelectorAll('.icone-dir').forEach(ic => ic.remove());
            });
        }

        function montarSecaoDiversidade(formEl) {
            if (!formEl || formEl.querySelector('#container-diversidade-campos')) return;
            const div = state.diversidade;
            const check = (campo, valor) => div[campo] === valor ? 'checked' : '';
            const renderOpcoes = (nomeRadio, campoEstado, opcoes) => opcoes.map(op => `
                <label class="div-pill-opcao ${div[campoEstado] === op ? 'selecionada' : ''}">
                    <input type="radio" name="${nomeRadio}" value="${op}" ${check(campoEstado, op)}>
                    <span>${op}</span>
                </label>
            `).join('');

            const containerDiv = document.createElement('div');
            containerDiv.id = 'container-diversidade-campos';
            containerDiv.className = 'div-secao-container';
            containerDiv.innerHTML = `
                <style>
                    .div-secao-container { display:flex; flex-direction:column; gap:18px; margin-top:8px; margin-bottom:24px; }
                    .div-aviso-sigilo { background:#f8fafc; border:1px solid #e2e8f0; border-left:4px solid #1d4ed8; border-radius:10px; padding:12px 16px; font-size:13.5px; color:#475569; }
                    .div-grid-3 { display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:16px; }
                    .div-grid-2 { display:grid; grid-template-columns:repeat(auto-fit, minmax(340px, 1fr)); gap:16px; }
                    .div-card { background:#fff; border:1px solid #e2e8f0; border-radius:14px; padding:18px; display:flex; flex-direction:column; gap:14px; }
                    .div-card-titulo { font-size:14px; font-weight:600; color:#0f172a; }
                    .div-opcoes-grid { display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:10px; }
                    .div-opcoes-wrap { display:flex; flex-wrap:wrap; gap:10px; }
                    .div-pill-opcao { display:inline-flex; align-items:center; gap:9px; padding:10px 13px; border:1px solid #cbd5e1; border-radius:10px; background:#fff; color:#334155; font-size:13px; cursor:pointer; }
                    .div-pill-opcao.selecionada { border-color:#1d4ed8; background:#eff6ff; color:#1e3a8a; font-weight:600; }
                    .div-input-acessibilidade { width:100%; padding:11px 14px; border:1px solid #cbd5e1; border-radius:10px; font-size:13.5px; box-sizing:border-box; }
                </style>
                <div class="div-aviso-sigilo"><strong>Inclusão e confidencialidade:</strong> você pode escolher <em>“Prefiro não informar”</em> em qualquer pergunta.</div>
                <div class="div-grid-3">
                    <div class="div-card"><div class="div-card-titulo">1. Raça / Cor</div><div class="div-opcoes-grid">${renderOpcoes('div-raca', 'raca', ['Branca', 'Preta', 'Parda', 'Amarela', 'Indígena', 'Prefiro não informar'])}</div></div>
                    <div class="div-card"><div class="div-card-titulo">2. Identidade de gênero</div><div class="div-opcoes-grid">${renderOpcoes('div-genero', 'genero', ['Mulher cis', 'Homem cis', 'Mulher trans', 'Homem trans', 'Não binário', 'Prefiro não informar'])}</div></div>
                    <div class="div-card"><div class="div-card-titulo">3. PCD</div><div class="div-opcoes-wrap">${renderOpcoes('div-pcd', 'pcd', ['Sim', 'Não', 'Prefiro não informar'])}</div></div>
                </div>
                <div class="div-grid-2">
                    <div class="div-card"><div class="div-card-titulo">4. Faixa etária</div><div class="div-opcoes-wrap">${renderOpcoes('div-idade', 'faixaEtaria', ['Menos de 18 anos', '18 a 24 anos', '25 a 34 anos', '35 a 44 anos', '45 a 54 anos', '55 anos ou mais'])}</div></div>
                    <div class="div-card"><div class="div-card-titulo">5. Orientação sexual</div><div class="div-opcoes-wrap">${renderOpcoes('div-orientacao', 'orientacao', ['Heterossexual', 'Homossexual', 'Bissexual', 'Assexual', 'Outro', 'Prefiro não informar'])}</div></div>
                </div>
                <div class="div-grid-2">
                    <div class="div-card"><div class="div-card-titulo">6. Pronomes</div><div class="div-opcoes-wrap">${renderOpcoes('div-pronomes', 'pronomes', ['Ela / Dela', 'Ele / Dele', 'Elu / Delu', 'Qualquer pronome', 'Prefiro não informar'])}</div></div>
                    <div class="div-card"><div class="div-card-titulo">7. Acessibilidade (Opcional)</div><input type="text" id="div-acessibilidade" class="div-input-acessibilidade" value="${div.acessibilidade || ''}"></div>
                </div>
            `;

            const rodape = formEl.querySelector('.acoes-formulario');
            const bloco = formEl.querySelector('.secao-form-bloco');
            if (bloco) bloco.appendChild(containerDiv);
            else if (rodape) formEl.insertBefore(containerDiv, rodape);
            else formEl.appendChild(containerDiv);

            containerDiv.querySelectorAll('input[type="radio"]').forEach(radio => {
                radio.addEventListener('change', () => {
                    containerDiv.querySelectorAll(`input[name="${radio.name}"]`).forEach(item => {
                        item.closest('.div-pill-opcao')?.classList.toggle('selecionada', item.checked);
                    });
                    salvarDadosDaEtapaAtual(formEl);
                });
            });
            containerDiv.querySelector('#div-acessibilidade')?.addEventListener('input', () => salvarDadosDaEtapaAtual(formEl));
        }

        let alertaErroEl = null;
        let formularioAtualEl = null;
        let usuarioInteragiu = false;
        let salvandoNoServidor = false;

        function exibirErro(mensagem) {
            const alvo = alertaErroEl || alertaErroAtivoEl;
            if (!alvo) {
                console.warn(mensagem);
                return;
            }
            const span = alvo.querySelector('#texto-alerta-erro');
            if (span) span.textContent = mensagem;
            alvo.style.display = 'flex';
            alvo.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }

        function validarCamposObrigatorios(formEl, ids, msg) {
            let valido = true;
            ids.forEach(id => {
                const el = formEl.querySelector(`#${id}`);
                const grupo = el?.closest('.grupo-campo');
                grupo?.classList.remove('erro-campo');
                if (el && !String(el.value || '').trim()) {
                    valido = false;
                    grupo?.classList.add('erro-campo');
                }
            });
            if (!valido) {
                exibirErro(msg);
            } else {
                const alertaAtual = alertaErroEl || alertaErroAtivoEl;
                if (alertaAtual) alertaAtual.style.display = 'none';
            }
            return valido;
        }

        function configurarLimpezaErroAoDigitar(formEl, ids) {
            ids.forEach(id => {
                const el = formEl.querySelector(`#${id}`);
                if (!el) return;
                const limpar = () => {
                    if (String(el.value || '').trim()) el.closest('.grupo-campo')?.classList.remove('erro-campo');
                };
                el.addEventListener('input', limpar);
                el.addEventListener('change', limpar);
            });
        }

        function configurarEstadoAtualOuCursando(formEl, { checkboxId, inputFimId, placeholderAtivo, textoAtual, selectSituacaoId, valorSituacaoAtual }) {
            const chk = formEl.querySelector(`#${checkboxId}`);
            const fim = formEl.querySelector(`#${inputFimId}`);
            const sit = selectSituacaoId ? formEl.querySelector(`#${selectSituacaoId}`) : null;
            if (!chk || !fim) return;
            const atualizar = () => {
                fim.disabled = chk.checked;
                if (chk.checked) {
                    fim.value = '';
                    fim.title = textoAtual;
                    fim.closest('.grupo-campo')?.classList.remove('erro-campo');
                    if (sit && valorSituacaoAtual && (!sit.value || sit.value === 'Concluído')) {
                        sit.value = valorSituacaoAtual;
                        sit.closest('.grupo-campo')?.classList.remove('erro-campo');
                    }
                } else {
                    fim.title = placeholderAtivo;
                }
            };
            chk.addEventListener('change', atualizar);
            atualizar();
        }

        function adicionarFormacaoDoFormulario(formEl) {
            if (!validarCamposObrigatorios(formEl, ['f-instituicao', 'f-curso', 'f-grau', 'f-situacao', 'f-inicio'], 'Preencha os campos obrigatórios da formação.')) return;
            const inst = formEl.querySelector('#f-instituicao')?.value.trim() || '';
            const curso = formEl.querySelector('#f-curso')?.value.trim() || '';
            const grau = formEl.querySelector('#f-grau')?.value.trim() || '';
            const sit = formEl.querySelector('#f-situacao')?.value || '';
            const ini = obterValorDataInput(formEl, 'f-inicio');
            const fim = obterValorDataInput(formEl, 'f-fim');
            const cursando = Boolean(formEl.querySelector('#f-cursando')?.checked);
            const obs = formEl.querySelector('#f-obs')?.value.trim() || '';

            state.formacoes.push({
                titulo: `${curso}${grau ? ` (${grau})` : ''}`,
                subtitulo: `${inst} • ${sit}${obs ? ` — ${obs}` : ''}`,
                periodo: `${ini} - ${cursando ? 'Cursando atualmente' : (fim || 'Não informada')}`,
                raw: { instituicao: inst, curso, grau, situacao: sit, inicio: ini, fim, cursando, obs }
            });
            persistirEstadoPerfil(state);
            renderizarTelaAtual();
        }

        function adicionarExperienciaDoFormulario(formEl) {
            if (!validarCamposObrigatorios(formEl, ['exp-cargo', 'exp-empresa', 'exp-contrato', 'exp-inicio'], 'Preencha os campos da experiência antes de adicionar.')) return;
            const cargo = formEl.querySelector('#exp-cargo')?.value.trim() || '';
            const empresa = formEl.querySelector('#exp-empresa')?.value.trim() || '';
            const loc = formEl.querySelector('#exp-localizacao')?.value.trim() || '';
            const contrato = formEl.querySelector('#exp-contrato')?.value || '';
            const ini = obterValorDataInput(formEl, 'exp-inicio');
            const fim = obterValorDataInput(formEl, 'exp-fim');
            const atual = Boolean(formEl.querySelector('#exp-atual')?.checked);
            const obs = formEl.querySelector('#exp-obs')?.value.trim() || '';

            state.experiencias.push({
                titulo: `${cargo}${contrato ? ` (${contrato})` : ''}`,
                subtitulo: `${empresa}${loc ? ` • ${loc}` : ''}${obs ? ` — ${obs}` : ''}`,
                periodo: `${ini} - ${atual ? 'Trabalho atual' : (fim || 'Não informada')}`,
                raw: { cargo, empresa, localizacao: loc, contrato, inicio: ini, fim, atual, obs }
            });
            persistirEstadoPerfil(state);
            renderizarTelaAtual();
        }

        function adicionarCursoDoFormulario(formEl) {
            if (!validarCamposObrigatorios(formEl, ['c-nome', 'c-instituicao', 'c-tipo', 'c-inicio'], 'Preencha os campos do curso/certificado antes de adicionar.')) return;
            const nome = formEl.querySelector('#c-nome')?.value.trim() || '';
            const inst = formEl.querySelector('#c-instituicao')?.value.trim() || '';
            const tipo = formEl.querySelector('#c-tipo')?.value || '';
            const ini = obterValorDataInput(formEl, 'c-inicio');
            const fim = obterValorDataInput(formEl, 'c-fim');
            const cursando = Boolean(formEl.querySelector('#c-cursando')?.checked);
            const obs = formEl.querySelector('#c-obs')?.value.trim() || '';

            state.cursos.push({
                titulo: `${nome}${tipo ? ` (${tipo})` : ''}`,
                subtitulo: `${inst}${obs ? ` — ${obs}` : ''}`,
                periodo: `${ini} - ${cursando ? 'Cursando atualmente' : (fim || 'Não informada')}`,
                raw: { nome, instituicao: inst, tipo, inicio: ini, fim, cursando, obs }
            });
            persistirEstadoPerfil(state);
            renderizarTelaAtual();
        }

        function adicionarIdiomaDoFormulario(formEl) {
            if (!validarCamposObrigatorios(formEl, ['i-idioma', 'i-nivel'], 'Selecione o idioma e o nível antes de adicionar.')) return;
            const idioma = String(formEl.querySelector('#i-idioma')?.value || '').trim();
            const nivel = String(formEl.querySelector('#i-nivel')?.value || '').trim();

            const jaExiste = (state.idiomas || []).some((item) => {
                const raw = item?.raw || {};
                const nomeExistente = String(raw.idioma || item?.nome || '').trim().toLowerCase();
                return nomeExistente && nomeExistente === idioma.toLowerCase();
            });

            if (jaExiste) {
                exibirErro('Este idioma já foi adicionado à lista.');
                return;
            }

            const bandeiraImg = obterBandeiraIdioma(idioma);

            state.idiomas.push({
                titulo: `<div class="item-idioma-conteudo">${bandeiraImg}<span>${idioma}</span></div>`,
                subtitulo: `Nível: ${nivel}`,
                raw: { idioma, nivel }
            });
            persistirEstadoPerfil(state);
            renderizarTelaAtual();
        }

        function adicionarHabilidadeDoFormulario(formEl) {
            if (!validarCamposObrigatorios(formEl, ['h-habilidade'], 'Digite uma habilidade antes de adicionar.')) return;
            const hab = formEl.querySelector('#h-habilidade')?.value.trim() || '';
            state.habilidades.push({ titulo: hab, raw: { nome: hab } });
            persistirEstadoPerfil(state);
            renderizarTelaAtual();
        }

        function montarControlesListaDinamica(formEl, { idPrefix, textoBotaoAdicionar, tituloLista, textoVazio, itens, camposLimpar, checkboxAtualId, onAdicionar, onRemover }) {
            const secaoAlvo = formEl.querySelector('.secao-form-bloco') || formEl;
            const rodapePrincipal = formEl.querySelector('.acoes-formulario');

            if (!Array.from(formEl.querySelectorAll('button')).some(btn => btn.textContent?.toLowerCase().includes(textoBotaoAdicionar.toLowerCase()))) {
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
                        el?.closest('.grupo-campo')?.classList.remove('erro-campo');
                    });
                    if (checkboxAtualId) {
                        const chk = formEl.querySelector(`#${checkboxAtualId}`);
                        if (chk) { chk.checked = false; chk.dispatchEvent(new Event('change')); }
                    }
                    const alertaAtual = alertaErroEl || alertaErroAtivoEl;
                    if (alertaAtual) alertaAtual.style.display = 'none';
                });

                barraAcoes.appendChild(btnAdd);
                barraAcoes.appendChild(btnLimpar);
                if (rodapePrincipal) formEl.insertBefore(barraAcoes, rodapePrincipal);
                else secaoAlvo.appendChild(barraAcoes);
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

                if (!itens.length) {
                    const vazio = document.createElement('p');
                    vazio.className = 'lista-itens-vazio';
                    vazio.textContent = textoVazio;
                    containerLista.appendChild(vazio);
                } else {
                    itens.forEach((item, idx) => {
                        const card = document.createElement('div');
                        card.className = 'card-item-adicionado';
                        card.innerHTML = `
                            <div>
                                <div class="item-adicionado-titulo">${item.titulo}</div>
                                ${item.subtitulo ? `<div class="item-adicionado-subtitulo">${item.subtitulo}</div>` : ''}
                                ${item.periodo ? `<div class="item-adicionado-periodo">${item.periodo}</div>` : ''}
                            </div>
                        `;
                        const btnRemover = document.createElement('button');
                        btnRemover.type = 'button';
                        btnRemover.className = 'btn-remover-item';
                        btnRemover.textContent = 'Remover';
                        btnRemover.addEventListener('click', () => onRemover(idx));
                        card.appendChild(btnRemover);
                        containerLista.appendChild(card);
                    });
                }

                if (rodapePrincipal) formEl.insertBefore(containerLista, rodapePrincipal);
                else secaoAlvo.appendChild(containerLista);
            }
        }

        function aplicarMascarasNaTela(formEl) {
            [
                { id: 'input-cpf', fn: mascaras.cpf },
                { id: 'input-rg', fn: mascaras.rg },
                { id: 'input-cep', fn: mascaras.cep },
                { id: 'input-celular', fn: mascaras.celular },
                { id: 'input-telefone', fn: mascaras.telefone }
            ].forEach(({ id, fn }) => {
                const el = formEl.querySelector(`#${id}`);
                if (el) el.addEventListener('input', (e) => { e.target.value = fn(e.target.value); });
            });
            configurarCamposData(formEl);
        }

        function configurarViaCep(formEl) {
            const inputCep = formEl.querySelector('#input-cep');
            if (!inputCep) return;
            inputCep.addEventListener('input', async (e) => {
                const cepLimpo = e.target.value.replace(/\D/g, '');
                if (cepLimpo.length !== 8) return;
                const inputLog = formEl.querySelector('#input-logradouro');
                const inputNum = formEl.querySelector('#input-numero');
                const selBairro = formEl.querySelector('#select-bairro');
                const selCidade = formEl.querySelector('#select-cidade');
                const selEstado = formEl.querySelector('#select-estado');
                if (inputLog) inputLog.value = 'Buscando endereço...';
                try {
                    const dados = await (await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`)).json();
                    if (!dados.erro) {
                        if (inputLog) inputLog.value = dados.logradouro || '';
                        if (dados.bairro && selBairro) selBairro.innerHTML = `<option value="${dados.bairro}" selected>${dados.bairro}</option>`;
                        if (dados.localidade && selCidade) selCidade.innerHTML = `<option value="${dados.localidade}" selected>${dados.localidade}</option>`;
                        if (dados.uf && selEstado) selEstado.value = dados.uf;
                        salvarDadosDaEtapaAtual(formEl);
                        inputNum?.focus();
                    } else {
                        if (inputLog) inputLog.value = '';
                        exibirErro('CEP não encontrado.');
                    }
                } catch (_) {
                    if (inputLog) inputLog.value = '';
                    exibirErro('Erro ao consultar o CEP.');
                }
            });
        }

        function salvarDadosDaEtapaAtual(formEl) {
            if (!formEl) return;
            const val = (id) => formEl.querySelector(`#${id}`)?.value.trim() || '';
            if (state.etapaAtual === 1) {
                state.dadosPessoais = {
                    ...state.dadosPessoais,
                    nome: val('input-nome'),
                    nascimento: obterValorDataInput(formEl, 'input-nascimento'),
                    genero: val('select-genero'),
                    estadoCivil: val('select-estado-civil'),
                    cpf: val('input-cpf'),
                    rg: val('input-rg'),
                    email: val('input-email'),
                    celular: val('input-celular'),
                    telefone: val('input-telefone'),
                    linkedin: val('input-linkedin'),
                    portfolio: val('input-portfolio'),
                    cep: val('input-cep'),
                    logradouro: val('input-logradouro'),
                    numero: val('input-numero'),
                    complemento: val('input-complemento'),
                    bairro: val('select-bairro'),
                    cidade: val('select-cidade'),
                    estado: val('select-estado')
                };
            } else if (state.etapaAtual === 7) {
                const raca = formEl.querySelector('input[name="div-raca"]:checked')?.value;
                const genero = formEl.querySelector('input[name="div-genero"]:checked')?.value;
                const pcd = formEl.querySelector('input[name="div-pcd"]:checked')?.value;
                const idade = formEl.querySelector('input[name="div-idade"]:checked')?.value;
                const orientacao = formEl.querySelector('input[name="div-orientacao"]:checked')?.value;
                const pronomes = formEl.querySelector('input[name="div-pronomes"]:checked')?.value;
                const acessibilidade = formEl.querySelector('#div-acessibilidade')?.value.trim();

                state.diversidade = {
                    raca: raca ?? state.diversidade.raca,
                    genero: genero ?? state.diversidade.genero,
                    pcd: pcd ?? state.diversidade.pcd,
                    faixaEtaria: idade ?? state.diversidade.faixaEtaria,
                    orientacao: orientacao ?? state.diversidade.orientacao,
                    pronomes: pronomes ?? state.diversidade.pronomes,
                    acessibilidade: acessibilidade !== undefined ? acessibilidade : state.diversidade.acessibilidade
                };
            }
            persistirEstadoPerfil(state);
            atualizarSidebarCandidato();
        }

        function agendarSalvamentoAutomatico(formEl, onSalvo) {
            if (timerAutosave) clearTimeout(timerAutosave);
            timerAutosave = setTimeout(() => {
                salvarDadosDaEtapaAtual(formEl);
                onSalvo?.();
            }, 350);
        }

        const iconeLinkedin = `<svg width="15" height="15" viewBox="0 0 24 24" fill="#0a66c2"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>`;
        const iconeLink = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#475569" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`;

        function obterConfigFormularioPorEtapa(etapaId) {
            const dp = state.dadosPessoais;
            if (etapaId === 1) {
                return {
                    mostrarBotaoVoltar: false,
                    textoContinuar: 'Continuar',
                    secoes: [
                        {
                            titulo: 'Dados pessoais',
                            comFoto: true,
                            fotoUrl: dp.fotoUrl,
                            onFotoChange: (url) => { state.dadosPessoais.fotoUrl = url; persistirEstadoPerfil(state); },
                            linhas: [
                                [
                                    { id: 'input-nome', label: 'Nome completo', valor: dp.nome, obrigatorio: true },
                                    { id: 'input-nascimento', label: 'Data de nascimento', tipo: 'date', valor: formatarDataParaISO(dp.nascimento), obrigatorio: true },
                                    { id: 'select-genero', label: 'Gênero', tipo: 'select', valor: dp.genero, opcoes: ['Feminino', 'Masculino', 'Não binário', 'Prefiro não informar'], obrigatorio: true }
                                ],
                                [
                                    { id: 'select-estado-civil', label: 'Estado civil', tipo: 'select', valor: dp.estadoCivil, opcoes: ['Solteiro(a)', 'Casado(a)', 'Divorciado(a)', 'Viúvo(a)'], obrigatorio: true },
                                    { id: 'input-cpf', label: 'CPF', valor: dp.cpf, maxLength: 14, obrigatorio: true },
                                    { id: 'input-rg', label: 'RG', valor: dp.rg, maxLength: 12, obrigatorio: true }
                                ],
                                [
                                    { id: 'input-email', label: 'E-mail', tipo: 'email', valor: dp.email, obrigatorio: true },
                                    { id: 'input-celular', label: 'Celular', valor: dp.celular, maxLength: 15, obrigatorio: true },
                                    { id: 'input-telefone', label: 'Telefone (opcional)', valor: dp.telefone, maxLength: 14 }
                                ],
                                [
                                    { id: 'input-linkedin', label: 'LinkedIn (opcional)', valor: dp.linkedin, iconeEsquerda: iconeLinkedin },
                                    { id: 'input-portfolio', label: 'Portfólio (opcional)', valor: dp.portfolio, iconeEsquerda: iconeLink }
                                ]
                            ]
                        },
                        {
                            titulo: 'Endereço',
                            linhas: [
                                [
                                    { id: 'input-cep', label: 'CEP', valor: dp.cep, maxLength: 9, obrigatorio: true },
                                    { id: 'input-logradouro', label: 'Logradouro', valor: dp.logradouro, obrigatorio: true },
                                    { id: 'input-numero', label: 'Número', valor: dp.numero, obrigatorio: true },
                                    { id: 'input-complemento', label: 'Complemento', valor: dp.complemento }
                                ],
                                [
                                    { id: 'select-bairro', label: 'Bairro', tipo: 'select', valor: dp.bairro, opcoes: dp.bairro ? [dp.bairro, 'Centro', 'Campolim', 'Jardim Europa'] : ['Centro', 'Campolim', 'Jardim Europa'], obrigatorio: true },
                                    { id: 'select-cidade', label: 'Cidade', tipo: 'select', valor: dp.cidade, opcoes: dp.cidade ? [dp.cidade, 'Sorocaba', 'Votorantim', 'São Paulo'] : ['Sorocaba', 'Votorantim', 'São Paulo'], obrigatorio: true },
                                    { id: 'select-estado', label: 'Estado', tipo: 'select', valor: dp.estado, opcoes: ['SP', 'RJ', 'MG', 'PR', 'SC', 'RS', 'BA', 'PE', 'CE', 'DF'], obrigatorio: true }
                                ]
                            ]
                        }
                    ]
                };
            }
            if (etapaId === 2) return { mostrarBotaoVoltar: true, textoContinuar: 'Continuar', secoes: [{ titulo: 'Formação Académica', linhas: [[{ id: 'f-instituicao', label: 'Instituição de ensino', obrigatorio: true }, { id: 'f-curso', label: 'Curso', obrigatorio: true }], [{ id: 'f-grau', label: 'Grau académico', tipo: 'select', opcoes: OPCOES_GRAU_ACADEMICO, obrigatorio: true }, { id: 'f-situacao', label: 'Situação', tipo: 'select', opcoes: ['Concluído', 'Cursando', 'Trancado'], obrigatorio: true }, { id: 'f-inicio', label: 'Data de início', tipo: 'date', obrigatorio: true }, { id: 'f-fim', label: 'Data de conclusão', tipo: 'date' }], [{ id: 'f-cursando', label: 'Cursando atualmente', tipo: 'checkbox' }], [{ id: 'f-obs', label: 'Descrição / Observação', tipo: 'textarea' }]] }] };
            if (etapaId === 3) return { mostrarBotaoVoltar: true, textoContinuar: 'Continuar', secoes: [{ titulo: 'Experiência profissional (opcional)', linhas: [[{ id: 'exp-cargo', label: 'Cargo' }, { id: 'exp-empresa', label: 'Empresa' }], [{ id: 'exp-contrato', label: 'Tipo de contrato', tipo: 'select', opcoes: ['CLT', 'PJ', 'Estágio', 'Temporário'] }, { id: 'exp-inicio', label: 'Data de início', tipo: 'date' }, { id: 'exp-fim', label: 'Data de conclusão', tipo: 'date' }], [{ id: 'exp-atual', label: 'Trabalho atual', tipo: 'checkbox' }], [{ id: 'exp-obs', label: 'Descrição / Observação', tipo: 'textarea' }]] }] };
            if (etapaId === 4) return { mostrarBotaoVoltar: true, textoContinuar: 'Continuar', secoes: [{ titulo: 'Cursos e Certificados (opcional)', linhas: [[{ id: 'c-nome', label: 'Nome do curso/certificação' }, { id: 'c-instituicao', label: 'Instituição' }], [{ id: 'c-tipo', label: 'Tipo', tipo: 'select', opcoes: ['Curso', 'Certificado', 'Workshop', 'Bootcamp'] }, { id: 'c-inicio', label: 'Data de início', tipo: 'date' }, { id: 'c-fim', label: 'Data de conclusão', tipo: 'date' }], [{ id: 'c-cursando', label: 'Cursando atualmente', tipo: 'checkbox' }], [{ id: 'c-obs', label: 'Descrição / Observação', tipo: 'textarea' }]] }] };
            if (etapaId === 5) return { mostrarBotaoVoltar: true, textoContinuar: 'Continuar', secoes: [{ titulo: 'Idiomas', linhas: [[{ id: 'i-idioma', label: 'Idioma', tipo: 'select', opcoes: LISTA_IDIOMAS, obrigatorio: true }, { id: 'i-nivel', label: 'Nível de proficiência', tipo: 'select', opcoes: ['Básico', 'Intermediário', 'Avançado', 'Fluente', 'Nativo'], obrigatorio: true }]] }] };
            if (etapaId === 6) return { mostrarBotaoVoltar: true, textoContinuar: 'Continuar', secoes: [{ titulo: 'Habilidades (opcional)', linhas: [[{ id: 'h-habilidade', label: 'Habilidade' }]] }] };
            if (etapaId === 7) return { mostrarBotaoVoltar: true, textoContinuar: 'Finalizar cadastro', secoes: [{ titulo: 'Diversidade', linhas: [] }] };
            return null;
        }

        function renderizarTelaAtual() {
            atualizarSidebarCandidato();
            conteudoPrincipal.innerHTML = '';

            if (state.etapaAtual > 7) {
                state.cadastroConcluido = true;
                persistirEstadoPerfil(state);
                conteudoPrincipal.innerHTML = `
                    <style>
                        .card-sucesso-wrapper {
                            width: 100%;
                            min-height: calc(100vh - 80px);
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            padding: 24px;
                            box-sizing: border-box;
                        }
                        .card-sucesso-container {
                            width: 100%;
                            max-width: 520px;
                            background: #ffffff;
                            border: 1px solid #e2e8f0;
                            border-radius: 16px;
                            padding: 36px 32px;
                            box-shadow: 0 10px 30px rgba(15, 23, 42, 0.06);
                            text-align: center;
                            display: flex;
                            flex-direction: column;
                            align-items: center;
                            gap: 24px;
                        }
                        .sucesso-cabecalho {
                            display: flex;
                            flex-direction: column;
                            align-items: center;
                            gap: 10px;
                        }
                        .sucesso-icone-check {
                            width: 52px;
                            height: 52px;
                            border-radius: 999px;
                            background: #dcfce7;
                            color: #16a34a;
                            font-size: 24px;
                            font-weight: 700;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                        }
                        .sucesso-titulo {
                            margin: 0;
                            font-size: 24px;
                            color: #0f172a;
                        }
                        .sucesso-subtitulo {
                            margin: 0;
                            font-size: 14.5px;
                            color: #475569;
                        }
                        .sucesso-acoes {
                            display: flex;
                            flex-wrap: wrap;
                            justify-content: center;
                            gap: 12px;
                            width: 100%;
                        }
                    </style>
                    <div class="card-sucesso-wrapper">
                        <div class="card-sucesso-container">
                            <div class="sucesso-cabecalho">
                                <div class="sucesso-icone-check">✓</div>
                                <h2 class="sucesso-titulo">Cadastro concluído!</h2>
                                <p class="sucesso-subtitulo">As suas informações foram guardadas com sucesso.</p>
                            </div>
                            <div class="sucesso-acoes">
                                <button type="button" id="btn-editar-dados" class="btn-resumo-secundario">Editar meus dados</button>
                                <button type="button" id="btn-voltar-dashboard" class="btn-resumo-primario">Voltar ao início</button>
                            </div>
                        </div>
                    </div>
                `;
                conteudoPrincipal.querySelector('#btn-editar-dados')?.addEventListener('click', () => {
                    usuarioInteragiu = true;
                    state.etapaAtual = 1;
                    persistirEstadoPerfil(state);
                    renderizarTelaAtual();
                });
                conteudoPrincipal.querySelector('#btn-voltar-dashboard')?.addEventListener('click', () => {
                    window.location.hash = '#dashboard-candidato';
                });
                return;
            }

            const h1 = document.createElement('h1');
            h1.className = 'titulo-pagina';
            h1.textContent = 'Meus dados';
            conteudoPrincipal.appendChild(h1);

            const pSub = document.createElement('p');
            pSub.className = 'subtitulo-pagina';
            pSub.textContent = 'Gerencie suas informações pessoais e profissionais.';
            conteudoPrincipal.appendChild(pSub);

            conteudoPrincipal.appendChild(criarStepper({
                etapaAtual: state.etapaAtual,
                onChange: (idDestino) => {
                    usuarioInteragiu = true;
                    salvarDadosDaEtapaAtual(formularioAtualEl);
                    state.etapaAtual = idDestino;
                    persistirEstadoPerfil(state);
                    renderizarTelaAtual();
                }
            }));

            const configForm = obterConfigFormularioPorEtapa(state.etapaAtual);
            formularioAtualEl = criarFormularioDinamico(configForm);
            formularioAtualEl.dataset.etapa = String(state.etapaAtual);

            alertaErroEl = document.createElement('div');
            alertaErroEl.className = 'alerta-erro-formulario';
            alertaErroEl.style.display = 'none';
            alertaErroEl.innerHTML = `<span id="texto-alerta-erro"></span>`;
            alertaErroAtivoEl = alertaErroEl;
            formularioAtualEl.insertBefore(alertaErroEl, formularioAtualEl.firstChild);

            aplicarMascarasNaTela(formularioAtualEl);
            hidratarCamposEtapa1(formularioAtualEl);

            if (state.etapaAtual === 1) {
                configurarViaCep(formularioAtualEl);
                configurarLimpezaErroAoDigitar(formularioAtualEl, ['input-nome', 'input-nascimento', 'select-genero', 'select-estado-civil', 'input-cpf', 'input-rg', 'input-email', 'input-celular', 'input-cep', 'input-logradouro', 'input-numero', 'select-bairro', 'select-cidade', 'select-estado']);
            } else if (state.etapaAtual === 2) {
                configurarEstadoAtualOuCursando(formularioAtualEl, { checkboxId: 'f-cursando', inputFimId: 'f-fim', placeholderAtivo: 'Data de conclusão', textoAtual: 'Cursando atualmente', selectSituacaoId: 'f-situacao', valorSituacaoAtual: 'Cursando' });
                montarControlesListaDinamica(formularioAtualEl, { idPrefix: 'formacao', textoBotaoAdicionar: 'Adicionar formação', tituloLista: 'Suas Formações', textoVazio: 'Nenhuma formação cadastrada.', itens: state.formacoes, camposLimpar: ['f-instituicao', 'f-curso', 'f-grau', 'f-situacao', 'f-inicio', 'f-fim', 'f-obs'], checkboxAtualId: 'f-cursando', onAdicionar: adicionarFormacaoDoFormulario, onRemover: (idx) => { state.formacoes.splice(idx, 1); persistirEstadoPerfil(state); renderizarTelaAtual(); } });
            } else if (state.etapaAtual === 3) {
                configurarEstadoAtualOuCursando(formularioAtualEl, { checkboxId: 'exp-atual', inputFimId: 'exp-fim', placeholderAtivo: 'Data de conclusão', textoAtual: 'Trabalho atual' });
                montarControlesListaDinamica(formularioAtualEl, { idPrefix: 'experiencia', textoBotaoAdicionar: 'Adicionar experiência', tituloLista: 'Suas Experiências', textoVazio: 'Nenhuma experiência cadastrada.', itens: state.experiencias, camposLimpar: ['exp-cargo', 'exp-empresa', 'exp-contrato', 'exp-inicio', 'exp-fim', 'exp-obs'], checkboxAtualId: 'exp-atual', onAdicionar: adicionarExperienciaDoFormulario, onRemover: (idx) => { state.experiencias.splice(idx, 1); persistirEstadoPerfil(state); renderizarTelaAtual(); } });
            } else if (state.etapaAtual === 4) {
                configurarEstadoAtualOuCursando(formularioAtualEl, { checkboxId: 'c-cursando', inputFimId: 'c-fim', placeholderAtivo: 'Data de conclusão', textoAtual: 'Cursando atualmente' });
                montarControlesListaDinamica(formularioAtualEl, { idPrefix: 'curso', textoBotaoAdicionar: 'Adicionar curso', tituloLista: 'Seus Cursos e Certificados', textoVazio: 'Nenhum curso cadastrado.', itens: state.cursos, camposLimpar: ['c-nome', 'c-instituicao', 'c-tipo', 'c-inicio', 'c-fim', 'c-obs'], checkboxAtualId: 'c-cursando', onAdicionar: adicionarCursoDoFormulario, onRemover: (idx) => { state.cursos.splice(idx, 1); persistirEstadoPerfil(state); renderizarTelaAtual(); } });
            } else if (state.etapaAtual === 5) {
                montarControlesListaDinamica(formularioAtualEl, { idPrefix: 'idioma', textoBotaoAdicionar: 'Adicionar idioma', tituloLista: 'Seus idiomas', textoVazio: 'Nenhum idioma cadastrado.', itens: state.idiomas, camposLimpar: ['i-idioma', 'i-nivel'], onAdicionar: adicionarIdiomaDoFormulario, onRemover: (idx) => { state.idiomas.splice(idx, 1); persistirEstadoPerfil(state); renderizarTelaAtual(); } });
            } else if (state.etapaAtual === 6) {
                montarControlesListaDinamica(formularioAtualEl, { idPrefix: 'habilidade', textoBotaoAdicionar: 'Adicionar habilidade', tituloLista: 'Suas habilidades', textoVazio: 'Nenhuma habilidade cadastrada.', itens: state.habilidades, camposLimpar: ['h-habilidade'], onAdicionar: adicionarHabilidadeDoFormulario, onRemover: (idx) => { state.habilidades.splice(idx, 1); persistirEstadoPerfil(state); renderizarTelaAtual(); } });
            } else if (state.etapaAtual === 7) {
                montarSecaoDiversidade(formularioAtualEl);
            }

            const statusAutosaveEl = document.createElement('div');
            statusAutosaveEl.className = 'status-autosave-rascunho';
            statusAutosaveEl.style.cssText = 'font-size:12.5px;color:#475569;margin:8px 0 12px;display:flex;align-items:center;gap:8px;';
            statusAutosaveEl.innerHTML = `<span style="color:#16a34a;">●</span><span id="texto-status-autosave">Salvamento automático ativo</span>`;
            const barraAcoesForm = formularioAtualEl.querySelector('.acoes-formulario');
            formularioAtualEl.insertBefore(statusAutosaveEl, barraAcoesForm || formularioAtualEl.lastChild);

            const atualizarIndicadorSalvo = () => {
                const hora = new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
                const el = statusAutosaveEl.querySelector('#texto-status-autosave');
                if (el) el.textContent = `Rascunho guardado automaticamente às ${hora}`;
            };

            formularioAtualEl.addEventListener('input', () => { usuarioInteragiu = true; agendarSalvamentoAutomatico(formularioAtualEl, atualizarIndicadorSalvo); });
            formularioAtualEl.addEventListener('change', () => { usuarioInteragiu = true; agendarSalvamentoAutomatico(formularioAtualEl, atualizarIndicadorSalvo); });

            formularioAtualEl.querySelector('#btn-continuar')?.addEventListener('click', async () => {
                if (salvandoNoServidor) return;
                usuarioInteragiu = true;
                salvarDadosDaEtapaAtual(formularioAtualEl);

                if (state.etapaAtual === 1 && !validarCamposObrigatorios(formularioAtualEl, ['input-nome', 'input-nascimento', 'select-genero', 'select-estado-civil', 'input-cpf', 'input-rg', 'input-email', 'input-celular', 'input-cep', 'input-logradouro', 'input-numero', 'select-bairro', 'select-cidade', 'select-estado'], 'Existem campos obrigatórios não preenchidos.')) return;
                if (state.etapaAtual === 2 && state.formacoes.length === 0 && !validarCamposObrigatorios(formularioAtualEl, ['f-instituicao', 'f-curso', 'f-grau', 'f-situacao', 'f-inicio'], 'Adicione ao menos uma formação ou preencha os campos obrigatórios.')) return;
                if (state.etapaAtual === 5 && state.idiomas.length === 0 && !validarCamposObrigatorios(formularioAtualEl, ['i-idioma', 'i-nivel'], 'Adicione ao menos um idioma ou preencha os campos obrigatórios.')) return;

                if (state.etapaAtual === 7) {
                    salvandoNoServidor = true;
                    const btn = formularioAtualEl.querySelector('#btn-continuar');
                    const textoOriginal = btn.textContent;
                    btn.disabled = true;
                    btn.textContent = 'A guardar...';
                    try {
                        const resposta = await salvarPerfilNoServidor(state);
                        if (resposta && typeof resposta === 'object') mesclarPerfilDoServidor(state, resposta);
                        state.cadastroConcluido = true;
                    } catch (err) {
                        exibirErro(`Não foi possível guardar no servidor: ${err?.message || 'Falha ao guardar os dados.'}`);
                        return;
                    } finally {
                        salvandoNoServidor = false;
                        btn.disabled = false;
                        btn.textContent = textoOriginal;
                    }
                }

                state.etapaAtual++;
                persistirEstadoPerfil(state);
                renderizarTelaAtual();
            });

            formularioAtualEl.querySelector('#btn-voltar')?.addEventListener('click', () => {
                usuarioInteragiu = true;
                salvarDadosDaEtapaAtual(formularioAtualEl);
                if (state.etapaAtual > 1) { state.etapaAtual--; persistirEstadoPerfil(state); renderizarTelaAtual(); }
            });

            formularioAtualEl.querySelector('#btn-cancelar')?.addEventListener('click', () => {
                salvarDadosDaEtapaAtual(formularioAtualEl);
                window.location.hash = '#dashboard-candidato';
            });

            conteudoPrincipal.appendChild(formularioAtualEl);
        }

        const salvarAoSair = () => {
            if (formularioAtualEl) salvarDadosDaEtapaAtual(formularioAtualEl);
            persistirEstadoPerfil(state);
        };
        window.addEventListener('beforeunload', salvarAoSair);
        window.addEventListener('pagehide', salvarAoSair);

        renderizarTelaAtual();
        containerPagina.appendChild(conteudoPrincipal);

        sincronizarPerfilDoServidor(state, () => {
            atualizarSidebarCandidato();
            if (!usuarioInteragiu && containerPagina.isConnected && !state.cadastroConcluido) renderizarTelaAtual();
        });

        return containerPagina;
    } catch (err) {
        console.error('Erro crítico ao renderizar Meus Dados:', err);
        const erroDiv = document.createElement('div');
        erroDiv.className = 'erro-critico-container';
        erroDiv.innerHTML = `<h3>Erro ao carregar a página:</h3><pre>${err.message}</pre>`;
        return erroDiv;
    }
}