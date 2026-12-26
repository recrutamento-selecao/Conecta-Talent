import { api } from '../utils/api.js';
import {
    obterCurriculosCandidato,
    obterCurriculoPadraoCandidato
} from './curriculo-candidato.js';

const STORAGE_KEY_PERFIL = 'conecta_talent_perfil_candidato_v1';

// Candidaturas enviadas na sessão
const candidaturasEmMemoria = [];

// Contexto temporário caso o candidato seja direcionado para #candidato-perfil
let candidaturaPendenteContexto = null;

function criarEstadoPadrao() {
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

function garantirEstadoPerfilGlobal() {
    if (window.perfilCandidatoState) {
        return window.perfilCandidatoState;
    }

    const base = criarEstadoPadrao();

    try {
        const bruto = localStorage.getItem(STORAGE_KEY_PERFIL);
        if (bruto) {
            const parsed = JSON.parse(bruto);
            window.perfilCandidatoState = {
                ...base,
                ...parsed,
                dadosPessoais: { ...base.dadosPessoais, ...(parsed.dadosPessoais || {}) },
                diversidade: { ...base.diversidade, ...(parsed.diversidade || {}) },
                formacoes: Array.isArray(parsed.formacoes) ? parsed.formacoes : [],
                experiencias: Array.isArray(parsed.experiencias) ? parsed.experiencias : [],
                cursos: Array.isArray(parsed.cursos) ? parsed.cursos : [],
                idiomas: Array.isArray(parsed.idiomas) ? parsed.idiomas : [],
                habilidades: Array.isArray(parsed.habilidades) ? parsed.habilidades : []
            };
            return window.perfilCandidatoState;
        }
    } catch (_) {
        // Ignora falhas de storage
    }

    window.perfilCandidatoState = base;
    return window.perfilCandidatoState;
}

function persistirEstadoPerfilGlobal() {
    try {
        localStorage.setItem(STORAGE_KEY_PERFIL, JSON.stringify(window.perfilCandidatoState));
    } catch (_) {
        // Ignora falhas de storage
    }
}

function extrairTextoItemLista(item) {
    if (!item) return '';
    if (typeof item === 'string') return item;
    const temp = document.createElement('div');
    temp.innerHTML = item.titulo || '';
    const tituloLimpo = (temp.textContent || temp.innerText || '').trim();
    return [tituloLimpo, item.subtitulo, item.periodo]
        .filter(Boolean)
        .join(' • ');
}

function formatarTamanho(bytes = 0) {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n <= 0) return '—';
    const kb = n / 1024;
    if (kb < 1024) return `${Math.round(kb)} KB`;
    return `${(kb / 1024).toFixed(1)} MB`;
}

function normalizarCurriculoDaApi(c = {}) {
    return {
        id: String(c.id_curriculo ?? c.id ?? ''),
        id_curriculo: c.id_curriculo ?? null,
        tipo: c.tipo || '—',
        titulo: c.nome_curriculo || c.titulo || c.nome_arquivo || 'Currículo',
        nomeArquivo: c.nome_arquivo || c.nomeArquivo || 'Arquivo cadastrado',
        tamanhoFormatado: c.tamanho_bytes
            ? formatarTamanho(c.tamanho_bytes)
            : (c.tamanhoFormatado || '—'),
        padrao: Boolean(c.padrao)
    };
}

async function resolverCurriculosCandidato() {
    const emMemoria = obterCurriculosCandidato();
    if (Array.isArray(emMemoria) && emMemoria.length > 0) {
        return emMemoria.map(normalizarCurriculoDaApi);
    }

    try {
        const resposta = await api('/api/candidatos/curriculos');
        const lista = Array.isArray(resposta)
            ? resposta
            : Array.isArray(resposta?.curriculos)
                ? resposta.curriculos
                : Array.isArray(resposta?.data)
                    ? resposta.data
                    : (resposta?.curriculo ? [resposta.curriculo] : []);

        return lista
            .filter(c => c && (c.id_curriculo || c.caminho_arquivo || c.nome_arquivo))
            .map(normalizarCurriculoDaApi);
    } catch {
        return [];
    }
}

export function obterDadosCandidato() {
    const state = garantirEstadoPerfilGlobal();
    const dp = state.dadosPessoais || {};
    const div = state.diversidade || {};

    const diversidadeResumo = [
        div.raca ? `Raça/Cor: ${div.raca}` : '',
        div.genero ? `Identidade de gênero: ${div.genero}` : '',
        div.pcd ? `PCD: ${div.pcd}` : '',
        div.faixaEtaria ? `Faixa etária: ${div.faixaEtaria}` : '',
        div.orientacao ? `Orientação sexual: ${div.orientacao}` : '',
        div.pronomes ? `Pronomes: ${div.pronomes}` : '',
        div.acessibilidade ? `Acessibilidade: ${div.acessibilidade}` : ''
    ].filter(Boolean).join(' | ');

    return {
        nome: dp.nome || '',
        nascimento: dp.nascimento || '',
        genero: dp.genero || '',
        estadoCivil: dp.estadoCivil || '',
        cpf: dp.cpf || '',
        rg: dp.rg || '',
        email: dp.email || '',
        celular: dp.celular || '',
        telefone: dp.telefone || '',
        linkedin: dp.linkedin || '',
        portfolio: dp.portfolio || '',
        cep: dp.cep || '',
        logradouro: dp.logradouro || '',
        numero: dp.numero || '',
        complemento: dp.complemento || '',
        bairro: dp.bairro || '',
        cidade: dp.cidade || '',
        estado: dp.estado || '',
        formacoesTexto: (state.formacoes || []).map(extrairTextoItemLista).filter(Boolean).join('\n'),
        experienciasTexto: (state.experiencias || []).map(extrairTextoItemLista).filter(Boolean).join('\n'),
        cursosTexto: (state.cursos || []).map(extrairTextoItemLista).filter(Boolean).join('\n'),
        idiomasTexto: (state.idiomas || []).map(extrairTextoItemLista).filter(Boolean).join(', '),
        habilidadesTexto: (state.habilidades || []).map(extrairTextoItemLista).filter(Boolean).join(', '),
        diversidadeTexto: diversidadeResumo
    };
}

export function salvarDadosCandidato(novosDados = {}) {
    const state = garantirEstadoPerfilGlobal();
    const dp = state.dadosPessoais;

    if (novosDados.nome !== undefined) dp.nome = novosDados.nome;
    if (novosDados.nascimento !== undefined) dp.nascimento = novosDados.nascimento;
    if (novosDados.genero !== undefined) dp.genero = novosDados.genero;
    if (novosDados.estadoCivil !== undefined) dp.estadoCivil = novosDados.estadoCivil;
    if (novosDados.cpf !== undefined) dp.cpf = novosDados.cpf;
    if (novosDados.rg !== undefined) dp.rg = novosDados.rg;
    if (novosDados.email !== undefined) dp.email = novosDados.email;
    if (novosDados.celular !== undefined) dp.celular = novosDados.celular;
    if (novosDados.telefone !== undefined) dp.telefone = novosDados.telefone;
    if (novosDados.linkedin !== undefined) dp.linkedin = novosDados.linkedin;
    if (novosDados.portfolio !== undefined) dp.portfolio = novosDados.portfolio;
    if (novosDados.cep !== undefined) dp.cep = novosDados.cep;
    if (novosDados.logradouro !== undefined) dp.logradouro = novosDados.logradouro;
    if (novosDados.numero !== undefined) dp.numero = novosDados.numero;
    if (novosDados.complemento !== undefined) dp.complemento = novosDados.complemento;
    if (novosDados.bairro !== undefined) dp.bairro = novosDados.bairro;
    if (novosDados.cidade !== undefined) dp.cidade = novosDados.cidade;
    if (novosDados.estado !== undefined) dp.estado = novosDados.estado;

    if (novosDados.formacoesTexto !== undefined) {
        state.formacoes = novosDados.formacoesTexto
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean)
            .map((titulo) => ({ titulo }));
    }

    if (novosDados.experienciasTexto !== undefined) {
        state.experiencias = novosDados.experienciasTexto
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean)
            .map((titulo) => ({ titulo }));
    }

    if (novosDados.cursosTexto !== undefined) {
        state.cursos = novosDados.cursosTexto
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean)
            .map((titulo) => ({ titulo }));
    }

    if (novosDados.idiomasTexto !== undefined) {
        state.idiomas = novosDados.idiomasTexto
            .split(',')
            .map((l) => l.trim())
            .filter(Boolean)
            .map((titulo) => ({ titulo }));
    }

    if (novosDados.habilidadesTexto !== undefined) {
        state.habilidades = novosDados.habilidadesTexto
            .split(',')
            .map((l) => l.trim())
            .filter(Boolean)
            .map((titulo) => ({ titulo }));
    }

    if (novosDados.diversidadeTexto !== undefined) {
        state.diversidade.acessibilidade = novosDados.diversidadeTexto;
    }

    persistirEstadoPerfilGlobal();
    return obterDadosCandidato();
}

export function obterCandidaturasEnviadas() {
    return candidaturasEmMemoria.map((item) => ({ ...item }));
}

export function obterCandidaturaPendente() {
    return candidaturaPendenteContexto ? { ...candidaturaPendenteContexto } : null;
}

export function limparCandidaturaPendente() {
    candidaturaPendenteContexto = null;
}

/**
 * Verifica se o candidato preencheu os dados obrigatórios em Perfil / Meus Dados
 */
export function dadosCandidatoEstaoPreenchidos() {
    const state = garantirEstadoPerfilGlobal();
    const dp = state.dadosPessoais || {};

    const dadosPessoaisOk = Boolean(
        dp.nome?.trim() &&
        dp.nascimento?.trim() &&
        dp.cpf?.trim() &&
        dp.email?.trim() &&
        dp.celular?.trim() &&
        dp.cep?.trim() &&
        dp.cidade?.trim() &&
        dp.estado?.trim()
    );

    const formacaoOk = Array.isArray(state.formacoes) && state.formacoes.length > 0;
    const idiomaOk = Array.isArray(state.idiomas) && state.idiomas.length > 0;

    return dadosPessoaisOk && formacaoOk && idiomaOk;
}

function escaparHtml(texto = '') {
    return String(texto)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function garantirEstiloModalCandidatura() {
    if (!document.getElementById('estilo-modal-candidatura')) {
        const link = document.createElement('link');
        link.id = 'estilo-modal-candidatura';
        link.rel = 'stylesheet';
        link.href = './view/css/modal-candidatura.css';
        document.head.appendChild(link);
    }
}

/**
 * Abre o modal de candidatura para uma vaga.
 * @param {Object} vaga - { id, titulo, empresa, localidade, modelo, salario }
 * @param {Function} onSucesso - callback opcional após candidatar-se
 */
export async function abrirModalCandidatura(vaga = {}, onSucesso = null) {
    garantirEstiloModalCandidatura();

    const anterior = document.getElementById('modal-candidatura-backdrop');
    if (anterior) anterior.remove();

    const vagaAtual = {
        id: vaga.id ?? 'vaga-atual',
        titulo: vaga.titulo || 'Vaga disponível',
        empresa: vaga.empresa || 'Conecta Talent',
        localidade: vaga.localidade || 'Sorocaba, SP',
        modelo: vaga.modelo || 'Híbrido',
        salario: vaga.salario || ''
    };

    const perfilPreenchido = dadosCandidatoEstaoPreenchidos();
    const curriculos = await resolverCurriculosCandidato();
    const padraoEmMemoria = obterCurriculoPadraoCandidato();
    const padrao =
        curriculos.find((item) => item.padrao) ||
        (padraoEmMemoria ? curriculos.find((item) => item.id === String(padraoEmMemoria.id)) : null) ||
        curriculos[0] ||
        null;

    let curriculoSelecionadoId = padrao ? padrao.id : '';
    let modoEdicao = false;

    const base = obterDadosCandidato();
    let nome = base.nome;
    let nascimento = base.nascimento;
    let genero = base.genero;
    let estadoCivil = base.estadoCivil;
    let cpf = base.cpf;
    let rg = base.rg;
    let email = base.email;
    let celular = base.celular;
    let telefone = base.telefone;
    let linkedin = base.linkedin;
    let portfolio = base.portfolio;
    let cep = base.cep;
    let logradouro = base.logradouro;
    let numero = base.numero;
    let complemento = base.complemento;
    let bairro = base.bairro;
    let cidade = base.cidade;
    let estado = base.estado;
    let formacoesTexto = base.formacoesTexto;
    let experienciasTexto = base.experienciasTexto;
    let cursosTexto = base.cursosTexto;
    let idiomasTexto = base.idiomasTexto;
    let habilidadesTexto = base.habilidadesTexto;
    let diversidadeTexto = base.diversidadeTexto;

    let mensagem = '';
    let erroMsg = '';
    let enviadaComSucesso = false;

    const backdrop = document.createElement('div');
    backdrop.id = 'modal-candidatura-backdrop';
    backdrop.className = 'mc-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'mc-titulo-modal');

    function fecharModal() {
        backdrop.remove();
    }

    function irParaPerfil(exigidoPorSubmissao = false) {
        candidaturaPendenteContexto = {
            vaga: vagaAtual,
            curriculoSelecionadoId,
            mensagem,
            exigidoPorSubmissao,
            criadoEm: new Date().toISOString()
        };
        fecharModal();
        window.location.hash = '#candidato-perfil';
    }

    function validarCandidatura() {
        if (!perfilPreenchido) {
            return 'Você precisa preencher suas informações obrigatórias no Perfil antes de se candidatar.';
        }

        if (!nome.trim() || !email.trim() || !celular.trim() || !cpf.trim()) {
            return 'Mantenha preenchidos nome completo, e-mail, celular e CPF antes de enviar.';
        }

        if (!curriculos.length) {
            return 'Você ainda não possui currículo cadastrado. Cadastre ao menos 1 currículo antes de enviar.';
        }

        if (!curriculoSelecionadoId) {
            return 'Selecione 1 currículo para enviar nesta vaga.';
        }

        return '';
    }

    function renderizarBlocoVisualizacao({ permitirEditarInline = true } = {}) {
        const enderecoCompleto = [
            logradouro,
            numero ? `nº ${numero}` : '',
            complemento,
            bairro,
            cidade && estado ? `${cidade} - ${estado}` : (cidade || estado),
            cep ? `CEP: ${cep}` : ''
        ].filter(Boolean).join(', ');

        return `
            <div class="mc-box">
                <h3 class="mc-box-titulo">
                    <span>Conferência dos seus dados pessoais e endereço</span>
                    ${
                        permitirEditarInline
                            ? `<button type="button" id="mc-btn-ativar-edicao" class="mc-link-inline">Editar dados</button>`
                            : `<button type="button" id="mc-btn-ir-perfil-completo" class="mc-link-inline">Abrir Perfil</button>`
                    }
                </h3>
                <div class="mc-grid">
                    <p class="mc-vaga-info"><strong>Nome completo:</strong> ${escaparHtml(nome || 'Não informado')}</p>
                    <p class="mc-vaga-info"><strong>Data de nascimento:</strong> ${escaparHtml(nascimento || 'Não informada')}</p>
                    <p class="mc-vaga-info"><strong>CPF:</strong> ${escaparHtml(cpf || 'Não informado')}</p>
                    <p class="mc-vaga-info"><strong>RG:</strong> ${escaparHtml(rg || 'Não informado')}</p>
                    <p class="mc-vaga-info"><strong>Gênero:</strong> ${escaparHtml(genero || 'Não informado')}</p>
                    <p class="mc-vaga-info"><strong>Estado civil:</strong> ${escaparHtml(estadoCivil || 'Não informado')}</p>
                    <p class="mc-vaga-info"><strong>E-mail:</strong> ${escaparHtml(email || 'Não informado')}</p>
                    <p class="mc-vaga-info"><strong>Celular:</strong> ${escaparHtml(celular || 'Não informado')}</p>
                    <p class="mc-vaga-info"><strong>Telefone:</strong> ${escaparHtml(telefone || 'Não informado')}</p>
                    <p class="mc-vaga-info"><strong>LinkedIn:</strong> ${escaparHtml(linkedin || 'Não informado')}</p>
                    <p class="mc-vaga-info"><strong>Portfólio:</strong> ${escaparHtml(portfolio || 'Não informado')}</p>
                    <p class="mc-vaga-info"><strong>CEP:</strong> ${escaparHtml(cep || 'Não informado')}</p>
                </div>
                <p class="mc-vaga-info" style="margin-top: 0.65rem;">
                    <strong>Endereço completo:</strong> ${escaparHtml(enderecoCompleto || 'Não informado')}
                </p>
            </div>

            <div class="mc-box">
                <h3 class="mc-box-titulo">
                    <span>Conferência de formação, experiências e demais etapas</span>
                    ${
                        permitirEditarInline
                            ? `<button type="button" id="mc-btn-ir-perfil-completo" class="mc-link-inline">Editar no Perfil</button>`
                            : ''
                    }
                </h3>
                <p class="mc-vaga-info"><strong>Formação acadêmica:</strong><br>${escaparHtml(formacoesTexto || 'Nenhuma formação cadastrada').replace(/\n/g, '<br>')}</p>
                <p class="mc-vaga-info" style="margin-top: 0.6rem;"><strong>Experiência profissional:</strong><br>${escaparHtml(experienciasTexto || 'Nenhuma experiência cadastrada').replace(/\n/g, '<br>')}</p>
                <p class="mc-vaga-info" style="margin-top: 0.6rem;"><strong>Cursos e certificações:</strong><br>${escaparHtml(cursosTexto || 'Nenhum curso cadastrado').replace(/\n/g, '<br>')}</p>
                <p class="mc-vaga-info" style="margin-top: 0.65rem;"><strong>Idiomas:</strong> ${escaparHtml(idiomasTexto || 'Nenhum idioma cadastrado')}</p>
                <p class="mc-vaga-info" style="margin-top: 0.45rem;"><strong>Habilidades:</strong> ${escaparHtml(habilidadesTexto || 'Nenhuma habilidade cadastrada')}</p>
                <p class="mc-vaga-info" style="margin-top: 0.45rem;"><strong>Diversidade e inclusão:</strong> ${escaparHtml(diversidadeTexto || 'Não informado')}</p>
            </div>
        `;
    }

    function renderizarBlocoEdicao() {
        return `
            <div class="mc-box">
                <h3 class="mc-box-titulo">
                    <span>Editando seus dados para esta candidatura</span>
                    <button type="button" id="mc-btn-concluir-edicao" class="mc-link-inline">Concluir edição</button>
                </h3>

                <div class="mc-grid">
                    <div class="mc-field">
                        <label for="mc-nome" class="mc-label">Nome completo *</label>
                        <input id="mc-nome" type="text" class="mc-input" value="${escaparHtml(nome)}" />
                    </div>
                    <div class="mc-field">
                        <label for="mc-nascimento" class="mc-label">Data de nascimento *</label>
                        <input id="mc-nascimento" type="text" class="mc-input" placeholder="dd/mm/aaaa" value="${escaparHtml(nascimento)}" />
                    </div>
                    <div class="mc-field">
                        <label for="mc-genero" class="mc-label">Gênero</label>
                        <input id="mc-genero" type="text" class="mc-input" value="${escaparHtml(genero)}" />
                    </div>
                    <div class="mc-field">
                        <label for="mc-estado-civil" class="mc-label">Estado civil</label>
                        <input id="mc-estado-civil" type="text" class="mc-input" value="${escaparHtml(estadoCivil)}" />
                    </div>
                    <div class="mc-field">
                        <label for="mc-cpf" class="mc-label">CPF *</label>
                        <input id="mc-cpf" type="text" class="mc-input" value="${escaparHtml(cpf)}" />
                    </div>
                    <div class="mc-field">
                        <label for="mc-rg" class="mc-label">RG</label>
                        <input id="mc-rg" type="text" class="mc-input" value="${escaparHtml(rg)}" />
                    </div>
                    <div class="mc-field">
                        <label for="mc-email" class="mc-label">E-mail *</label>
                        <input id="mc-email" type="email" class="mc-input" value="${escaparHtml(email)}" />
                    </div>
                    <div class="mc-field">
                        <label for="mc-celular" class="mc-label">Celular *</label>
                        <input id="mc-celular" type="text" class="mc-input" value="${escaparHtml(celular)}" />
                    </div>
                    <div class="mc-field">
                        <label for="mc-telefone" class="mc-label">Telefone</label>
                        <input id="mc-telefone" type="text" class="mc-input" value="${escaparHtml(telefone)}" />
                    </div>
                    <div class="mc-field">
                        <label for="mc-linkedin" class="mc-label">LinkedIn</label>
                        <input id="mc-linkedin" type="url" class="mc-input" value="${escaparHtml(linkedin)}" />
                    </div>
                    <div class="mc-field">
                        <label for="mc-portfolio" class="mc-label">Portfólio</label>
                        <input id="mc-portfolio" type="url" class="mc-input" value="${escaparHtml(portfolio)}" />
                    </div>
                    <div class="mc-field">
                        <label for="mc-cep" class="mc-label">CEP *</label>
                        <input id="mc-cep" type="text" class="mc-input" value="${escaparHtml(cep)}" />
                    </div>
                    <div class="mc-field">
                        <label for="mc-logradouro" class="mc-label">Logradouro</label>
                        <input id="mc-logradouro" type="text" class="mc-input" value="${escaparHtml(logradouro)}" />
                    </div>
                    <div class="mc-field">
                        <label for="mc-numero" class="mc-label">Número</label>
                        <input id="mc-numero" type="text" class="mc-input" value="${escaparHtml(numero)}" />
                    </div>
                    <div class="mc-field">
                        <label for="mc-complemento" class="mc-label">Complemento</label>
                        <input id="mc-complemento" type="text" class="mc-input" value="${escaparHtml(complemento)}" />
                    </div>
                    <div class="mc-field">
                        <label for="mc-bairro" class="mc-label">Bairro</label>
                        <input id="mc-bairro" type="text" class="mc-input" value="${escaparHtml(bairro)}" />
                    </div>
                    <div class="mc-field">
                        <label for="mc-cidade" class="mc-label">Cidade *</label>
                        <input id="mc-cidade" type="text" class="mc-input" value="${escaparHtml(cidade)}" />
                    </div>
                    <div class="mc-field">
                        <label for="mc-estado" class="mc-label">Estado *</label>
                        <input id="mc-estado" type="text" class="mc-input" value="${escaparHtml(estado)}" />
                    </div>
                </div>

                <div class="mc-field">
                    <label for="mc-formacoes" class="mc-label">Formação acadêmica</label>
                    <textarea id="mc-formacoes" class="mc-textarea">${escaparHtml(formacoesTexto)}</textarea>
                </div>

                <div class="mc-field">
                    <label for="mc-experiencias" class="mc-label">Experiência profissional</label>
                    <textarea id="mc-experiencias" class="mc-textarea">${escaparHtml(experienciasTexto)}</textarea>
                </div>

                <div class="mc-field">
                    <label for="mc-cursos" class="mc-label">Cursos e certificações</label>
                    <textarea id="mc-cursos" class="mc-textarea">${escaparHtml(cursosTexto)}</textarea>
                </div>

                <div class="mc-field">
                    <label for="mc-idiomas" class="mc-label">Idiomas</label>
                    <input id="mc-idiomas" type="text" class="mc-input" value="${escaparHtml(idiomasTexto)}" />
                </div>

                <div class="mc-field">
                    <label for="mc-habilidades" class="mc-label">Habilidades</label>
                    <textarea id="mc-habilidades" class="mc-textarea">${escaparHtml(habilidadesTexto)}</textarea>
                </div>

                <div class="mc-field">
                    <label for="mc-diversidade" class="mc-label">Diversidade e inclusão</label>
                    <input id="mc-diversidade" type="text" class="mc-input" value="${escaparHtml(diversidadeTexto)}" />
                </div>
            </div>
        `;
    }

    function salvarCamposParaEstado() {
        return salvarDadosCandidato({
            nome: nome.trim(),
            nascimento: nascimento.trim(),
            genero: genero.trim(),
            estadoCivil: estadoCivil.trim(),
            cpf: cpf.trim(),
            rg: rg.trim(),
            email: email.trim(),
            celular: celular.trim(),
            telefone: telefone.trim(),
            linkedin: linkedin.trim(),
            portfolio: portfolio.trim(),
            cep: cep.trim(),
            logradouro: logradouro.trim(),
            numero: numero.trim(),
            complemento: complemento.trim(),
            bairro: bairro.trim(),
            cidade: cidade.trim(),
            estado: estado.trim(),
            formacoesTexto,
            experienciasTexto,
            cursosTexto,
            idiomasTexto,
            habilidadesTexto,
            diversidadeTexto
        });
    }

    function renderizar() {
        const metaVaga = [vagaAtual.empresa, vagaAtual.localidade, vagaAtual.modelo, vagaAtual.salario]
            .filter(Boolean)
            .join(' • ');

        const curriculoAtualObj =
            curriculos.find((item) => item.id === curriculoSelecionadoId) || null;

        backdrop.innerHTML = `
            <div class="mc-dialog" onclick="event.stopPropagation()">
                <header class="mc-header">
                    <div>
                        <h2 id="mc-titulo-modal" class="mc-titulo">Candidatar-se à vaga</h2>
                        <p class="mc-vaga-info">
                            <strong>${escaparHtml(vagaAtual.titulo)}</strong>${metaVaga ? ` — ${escaparHtml(metaVaga)}` : ''}
                        </p>
                    </div>
                    <button type="button" id="mc-btn-fechar" class="mc-fechar" aria-label="Fechar modal">✕</button>
                </header>

                ${
                    erroMsg
                        ? `<div class="mc-erro" role="alert">${escaparHtml(erroMsg)}</div>`
                        : ''
                }

                ${
                    !perfilPreenchido
                        ? `
                    <div class="mc-alerta-perfil">
                        <strong>Complete seu cadastro no Perfil antes de se candidatar.</strong><br>
                        Confira abaixo tudo o que você já preencheu e clique em <strong>Preencher Perfil agora</strong> para concluir os itens pendentes (dados pessoais obrigatórios, formação acadêmica e idiomas).
                    </div>

                    ${renderizarBlocoVisualizacao({ permitirEditarInline: false })}

                    <div class="mc-footer">
                        <button type="button" id="mc-btn-cancelar" class="mc-btn-secundario">Cancelar</button>
                        <button type="button" id="mc-btn-ir-preencher" class="mc-btn-primario">Preencher Perfil agora</button>
                    </div>
                `
                        : enviadaComSucesso
                            ? `
                        <div class="mc-sucesso" role="status">
                            Candidatura enviada com sucesso para <strong>${escaparHtml(vagaAtual.titulo)}</strong>!
                        </div>
                        <div class="mc-box">
                            <h3 class="mc-box-titulo">Resumo da candidatura enviada</h3>
                            ${
                                curriculoAtualObj
                                    ? `<p class="mc-vaga-info"><strong>Currículo anexado:</strong> ${escaparHtml(curriculoAtualObj.titulo)} (${escaparHtml(curriculoAtualObj.nomeArquivo)})</p>`
                                    : ''
                            }
                            <p class="mc-vaga-info"><strong>Candidato:</strong> ${escaparHtml(nome)} • ${escaparHtml(email)} • ${escaparHtml(celular)}</p>
                            <p class="mc-vaga-info"><strong>Formação:</strong> ${escaparHtml(formacoesTexto || '-')}</p>
                            <p class="mc-vaga-info"><strong>Idiomas:</strong> ${escaparHtml(idiomasTexto || '-')}</p>
                            ${mensagem ? `<p class="mc-vaga-info"><strong>Mensagem ao recrutador:</strong> ${escaparHtml(mensagem)}</p>` : ''}
                        </div>
                        <div class="mc-footer">
                            <button type="button" id="mc-btn-concluir" class="mc-btn-primario">Concluir</button>
                        </div>
                    `
                            : `
                        <form id="mc-form-candidatura" novalidate>
                            <div class="mc-box">
                                <h3 class="mc-box-titulo">
                                    <span>Escolha o currículo para esta vaga (1 por vaga)</span>
                                    <button type="button" id="mc-ir-curriculo" class="mc-link-inline">Gerenciar currículos</button>
                                </h3>
                                ${
                                    curriculos.length
                                        ? curriculos
                                              .map(
                                                  (cv) => `
                                            <label class="mc-cv-opcao ${cv.id === curriculoSelecionadoId ? 'is-selecionado' : ''}">
                                                <input
                                                    type="radio"
                                                    name="mcCurriculo"
                                                    value="${escaparHtml(cv.id)}"
                                                    ${cv.id === curriculoSelecionadoId ? 'checked' : ''}
                                                />
                                                <span>
                                                    <span class="mc-cv-nome">
                                                        ${escaparHtml(cv.titulo)} (${escaparHtml(cv.tipo)})
                                                        ${cv.padrao ? ' • <em>Padrão</em>' : ''}
                                                    </span>
                                                    <span class="mc-cv-meta">${escaparHtml(cv.nomeArquivo)} • ${escaparHtml(cv.tamanhoFormatado)}</span>
                                                </span>
                                            </label>
                                        `
                                              )
                                              .join('')
                                        : `
                                        <p class="mc-vaga-info">
                                            Você ainda não cadastrou nenhum currículo.
                                            <button type="button" id="mc-ir-curriculo-vazio" class="mc-link-inline">Cadastrar currículo agora</button>
                                        </p>
                                    `
                                }
                            </div>

                            ${modoEdicao ? renderizarBlocoEdicao() : renderizarBlocoVisualizacao({ permitirEditarInline: true })}

                            <div class="mc-field">
                                <label for="mc-mensagem" class="mc-label">Mensagem para o recrutador (opcional)</label>
                                <textarea
                                    id="mc-mensagem"
                                    name="mensagem"
                                    class="mc-textarea"
                                    placeholder="Ex.: Tenho disponibilidade imediata e experiência alinhada aos requisitos..."
                                >${escaparHtml(mensagem)}</textarea>
                            </div>

                            <div class="mc-footer">
                                <button type="button" id="mc-btn-cancelar" class="mc-btn-secundario">Cancelar</button>
                                <button type="submit" id="mc-btn-enviar" class="mc-btn-primario">Confirmar e enviar candidatura</button>
                            </div>
                        </form>
                    `
                }
            </div>
        `;

        backdrop.querySelector('#mc-btn-fechar')?.addEventListener('click', fecharModal);
        backdrop.querySelector('#mc-btn-cancelar')?.addEventListener('click', fecharModal);
        backdrop.querySelector('#mc-btn-concluir')?.addEventListener('click', fecharModal);

        backdrop.querySelector('#mc-btn-ir-preencher')?.addEventListener('click', () => {
            irParaPerfil(true);
        });

        backdrop.querySelector('#mc-btn-ir-perfil-completo')?.addEventListener('click', () => {
            irParaPerfil(false);
        });

        backdrop.querySelector('#mc-ir-curriculo')?.addEventListener('click', () => {
            fecharModal();
            window.location.hash = '#candidato-curriculo';
        });

        backdrop.querySelector('#mc-ir-curriculo-vazio')?.addEventListener('click', () => {
            fecharModal();
            window.location.hash = '#candidato-curriculo';
        });

        backdrop.querySelector('#mc-btn-ativar-edicao')?.addEventListener('click', () => {
            modoEdicao = true;
            renderizar();
        });

        backdrop.querySelector('#mc-btn-concluir-edicao')?.addEventListener('click', () => {
            salvarCamposParaEstado();
            modoEdicao = false;
            renderizar();
        });

        backdrop.querySelectorAll('input[name="mcCurriculo"]').forEach((radio) => {
            radio.addEventListener('change', (e) => {
                curriculoSelecionadoId = e.target.value;
                erroMsg = '';
                renderizar();
            });
        });

        const ligacoesCampos = [
            ['#mc-nome', (v) => { nome = v; }],
            ['#mc-nascimento', (v) => { nascimento = v; }],
            ['#mc-genero', (v) => { genero = v; }],
            ['#mc-estado-civil', (v) => { estadoCivil = v; }],
            ['#mc-cpf', (v) => { cpf = v; }],
            ['#mc-rg', (v) => { rg = v; }],
            ['#mc-email', (v) => { email = v; }],
            ['#mc-celular', (v) => { celular = v; }],
            ['#mc-telefone', (v) => { telefone = v; }],
            ['#mc-linkedin', (v) => { linkedin = v; }],
            ['#mc-portfolio', (v) => { portfolio = v; }],
            ['#mc-cep', (v) => { cep = v; }],
            ['#mc-logradouro', (v) => { logradouro = v; }],
            ['#mc-numero', (v) => { numero = v; }],
            ['#mc-complemento', (v) => { complemento = v; }],
            ['#mc-bairro', (v) => { bairro = v; }],
            ['#mc-cidade', (v) => { cidade = v; }],
            ['#mc-estado', (v) => { estado = v; }],
            ['#mc-formacoes', (v) => { formacoesTexto = v; }],
            ['#mc-experiencias', (v) => { experienciasTexto = v; }],
            ['#mc-cursos', (v) => { cursosTexto = v; }],
            ['#mc-idiomas', (v) => { idiomasTexto = v; }],
            ['#mc-habilidades', (v) => { habilidadesTexto = v; }],
            ['#mc-diversidade', (v) => { diversidadeTexto = v; }],
            ['#mc-mensagem', (v) => { mensagem = v; }]
        ];

        ligacoesCampos.forEach(([seletor, atualizarValor]) => {
            const el = backdrop.querySelector(seletor);
            el?.addEventListener('input', (e) => {
                atualizarValor(e.target.value);
            });
        });

        backdrop.querySelector('#mc-form-candidatura')?.addEventListener('submit', (e) => {
            e.preventDefault();

            const erro = validarCandidatura();
            if (erro) {
                erroMsg = erro;
                renderizar();
                return;
            }

            const curriculoEscolhido =
                curriculos.find((item) => item.id === curriculoSelecionadoId) || null;

            const dadosAtualizados = salvarCamposParaEstado();

            const registro = {
                id: `cand-${Date.now()}`,
                vaga: vagaAtual,
                curriculo: curriculoEscolhido,
                id_curriculo: curriculoEscolhido?.id_curriculo ?? null,
                tipoCandidatura: 'curriculo',
                dadosCandidato: { ...dadosAtualizados },
                mensagem: mensagem.trim(),
                enviadaEm: new Date().toLocaleDateString('pt-BR')
            };

            candidaturasEmMemoria.push(registro);

            window.dispatchEvent(
                new CustomEvent('candidatarVagaSolicitado', {
                    detail: {
                        vagaId: vagaAtual.id,
                        vaga: vagaAtual,
                        tipoCandidatura: registro.tipoCandidatura,
                        id_curriculo: registro.id_curriculo,
                        curriculo: curriculoEscolhido,
                        mensagem: registro.mensagem
                    }
                })
            );

            enviadaComSucesso = true;
            erroMsg = '';
            renderizar();

            if (typeof onSucesso === 'function') {
                onSucesso(registro);
            }
        });
    }

    backdrop.addEventListener('click', fecharModal);
    renderizar();
    document.body.appendChild(backdrop);
}