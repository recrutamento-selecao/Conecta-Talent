import {
    obterCurriculosCandidato as obterCurriculosLocais,
    obterCurriculoPadraoCandidato as obterCurriculoPadraoLocal
} from "./curriculo-candidato.js";

const STORAGE_KEY_PERFIL = "conecta_talent_perfil_candidato_v1";

// Candidaturas enviadas na sessão
const candidaturasEmMemoria = [];

// Contexto temporário caso o candidato seja direcionado para #meus-dados
let candidaturaPendenteContexto = null;

function criarEstadoPadrao() {
    return {
        etapaAtual: 1,
        cadastroConcluido: false,
        dadosPessoais: {
            nome: "", nascimento: "", genero: "", estadoCivil: "",
            cpf: "", rg: "", email: "", celular: "", telefone: "",
            linkedin: "", portfolio: "", fotoUrl: "",
            cep: "", logradouro: "", numero: "", complemento: "",
            bairro: "", cidade: "", estado: ""
        },
        formacoes: [],
        experiencias: [],
        cursos: [],
        idiomas: [],
        habilidades: [],
        diversidade: {
            raca: "",
            genero: "",
            pcd: "",
            faixaEtaria: "",
            orientacao: "",
            pronomes: "",
            acessibilidade: ""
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

function obterTokenAuth() {
    return (
        localStorage.getItem("token") ||
        localStorage.getItem("access_token") ||
        sessionStorage.getItem("token") ||
        sessionStorage.getItem("access_token") ||
        ""
    );
}

function montarHeadersAuth() {
    const token = obterTokenAuth();
    const headers = { "Content-Type": "application/json" };
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }
    return headers;
}

function formatarDataBr(dataIso = "") {
    const texto = String(dataIso || "").trim();
    if (!texto) return "";
    const matchIso = /^(\d{4})-(\d{2})-(\d{2})/.exec(texto);
    if (matchIso) return `${matchIso[3]}/${matchIso[2]}/${matchIso[1]}`;
    return texto;
}

function formatarCpf(valor = "") {
    const digitos = String(valor || "").replace(/\D/g, "").slice(0, 11);
    if (digitos.length === 11) {
        return digitos.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
    }
    return String(valor || "").trim();
}

function formatarTelefone(tel) {
    if (!tel) return "";
    if (typeof tel === "string") return tel.trim();
    const ddd = String(tel.ddd || "").replace(/\D/g, "");
    const numero = String(tel.numero || "").replace(/\D/g, "");
    if (!ddd && !numero) return "";
    if (numero.length === 9) return `(${ddd}) ${numero.slice(0, 5)}-${numero.slice(5)}`;
    if (numero.length === 8) return `(${ddd}) ${numero.slice(0, 4)}-${numero.slice(4)}`;
    return `${ddd}${numero}`.trim();
}

function formatarTamanhoArquivo(bytes) {
    const num = Number(bytes);
    if (!Number.isFinite(num) || num <= 0) return "";
    if (num < 1024) return `${num} B`;
    if (num < 1024 * 1024) return `${Math.round(num / 1024)} KB`;
    return `${(num / (1024 * 1024)).toFixed(1)} MB`;
}

function normalizarListaTexto(lista, formatadorItem) {
    if (!Array.isArray(lista)) return "";
    return lista
        .map((item) => {
            if (!item) return "";
            if (typeof item === "string") return item.trim();
            if (typeof formatadorItem === "function") return formatadorItem(item);
            return extrairTextoItemLista(item);
        })
        .filter(Boolean)
        .join("\n");
}

function normalizarListaInline(lista, formatadorItem) {
    if (!Array.isArray(lista)) return "";
    return lista
        .map((item) => {
            if (!item) return "";
            if (typeof item === "string") return item.trim();
            if (typeof formatadorItem === "function") return formatadorItem(item);
            return extrairTextoItemLista(item);
        })
        .filter(Boolean)
        .join(", ");
}

function aplicarPerfilApiNoEstado(payload = {}) {
    const state = garantirEstadoPerfilGlobal();
    const cand = payload.candidato || payload.dados || payload;
    const meta = payload.metadata || cand.metadata || {};
    const endLista = Array.isArray(cand.endereco)
        ? cand.endereco
        : (Array.isArray(payload.endereco) ? payload.endereco : []);
    const end = endLista[0] || cand.endereco || payload.endereco || {};
    const telefones = Array.isArray(cand.telefones)
        ? cand.telefones.filter(Boolean)
        : (Array.isArray(payload.telefones) ? payload.telefones.filter(Boolean) : []);

    const celularItem = telefones.find((t) =>
        ["celular", "movel", "móvel", "whatsapp", "pessoal"].includes(
            String(t?.tipo_telefone || t?.tipo || "").toLowerCase()
        )
    ) || telefones[0];

    const fixoItem = telefones.find((t) => t !== celularItem &&
        ["residencial", "fixo", "telefone", "comercial"].includes(
            String(t?.tipo_telefone || t?.tipo || "").toLowerCase()
        )
    );

    const dp = state.dadosPessoais;
    dp.nome = cand.nome || cand.nome_completo || meta.nome || meta.nome_completo || dp.nome || "";
    dp.nascimento = formatarDataBr(cand.data_nascimento || meta.data_nascimento) || dp.nascimento || "";
    dp.genero = cand.genero || meta.genero || dp.genero || "";
    dp.estadoCivil = cand.estado_civil || meta.estadoCivil || meta.estado_civil || dp.estadoCivil || "";
    dp.cpf = formatarCpf(cand.cpf || meta.cpf) || dp.cpf || "";
    dp.rg = cand.rg || meta.rg || dp.rg || "";
    dp.email = payload.email || cand.email || meta.email || dp.email || "";
    dp.celular = formatarTelefone(celularItem?.telefone || celularItem || cand.celular || meta.celular) || dp.celular || "";
    dp.telefone = formatarTelefone(fixoItem?.telefone || fixoItem || cand.telefone || meta.telefone) || dp.telefone || "";
    dp.linkedin = cand.linkedin || meta.linkedin || dp.linkedin || "";
    dp.portfolio = cand.portfolio || meta.portfolio || dp.portfolio || "";
    dp.cep = end.cep || cand.cep || meta.cep || dp.cep || "";
    dp.logradouro = end.logradouro || end.rua || cand.logradouro || dp.logradouro || "";
    dp.numero = end.numero || cand.numero || dp.numero || "";
    dp.complemento = end.complemento || cand.complemento || dp.complemento || "";
    dp.bairro = end.bairro || cand.bairro || dp.bairro || "";
    dp.cidade = end.cidade || cand.cidade || dp.cidade || "";
    dp.estado = end.estado || end.uf || cand.estado || dp.estado || "";

    const formacoesApi = payload.formacoes || cand.formacoes;
    if (Array.isArray(formacoesApi) && formacoesApi.length > 0) {
        state.formacoes = formacoesApi.map((f) =>
            typeof f === "string"
                ? { titulo: f }
                : {
                      titulo: [f.curso || f.titulo || f.nome, f.instituicao || f.escola]
                          .filter(Boolean)
                          .join(" • "),
                      subtitulo: f.nivel || f.grau || "",
                      periodo: f.periodo || f.ano_conclusao || ""
                  }
        );
    }

    const experienciasApi = payload.experiencias || cand.experiencias;
    if (Array.isArray(experienciasApi) && experienciasApi.length > 0) {
        state.experiencias = experienciasApi.map((ex) =>
            typeof ex === "string"
                ? { titulo: ex }
                : {
                      titulo: [ex.cargo || ex.titulo || ex.funcao, ex.empresa]
                          .filter(Boolean)
                          .join(" • "),
                      subtitulo: ex.descricao || "",
                      periodo: ex.periodo || ""
                  }
        );
    }

    const cursosApi = payload.cursos || payload.certificados || cand.cursos || cand.certificados;
    if (Array.isArray(cursosApi) && cursosApi.length > 0) {
        state.cursos = cursosApi.map((c) =>
            typeof c === "string"
                ? { titulo: c }
                : {
                      titulo: [c.nome || c.titulo || c.curso, c.instituicao || c.emissora]
                          .filter(Boolean)
                          .join(" • "),
                      periodo: c.carga_horaria ? `${c.carga_horaria}h` : (c.data_conclusao || c.periodo || "")
                  }
        );
    }

    const idiomasApi = payload.idiomas || cand.idiomas;
    if (Array.isArray(idiomasApi) && idiomasApi.length > 0) {
        state.idiomas = idiomasApi.map((id) =>
            typeof id === "string"
                ? { titulo: id }
                : {
                      titulo: [id.idioma || id.nome || id.titulo, id.nivel]
                          .filter(Boolean)
                          .join(" - ")
                  }
        );
    }

    const habilidadesApi = payload.habilidades || cand.habilidades;
    if (Array.isArray(habilidadesApi) && habilidadesApi.length > 0) {
        state.habilidades = habilidadesApi.map((h) =>
            typeof h === "string" ? { titulo: h } : { titulo: h.nome || h.habilidade || h.titulo || "" }
        ).filter((h) => h.titulo);
    }

    const divApi = payload.diversidade || cand.diversidade || meta.diversidade;
    if (divApi && typeof divApi === "object") {
        state.diversidade = {
            ...state.diversidade,
            ...divApi
        };
    }

    persistirEstadoPerfilGlobal();
}

async function buscarPerfilCandidatoApi() {
    const resp = await fetch("/candidato/perfil", {
        method: "GET",
        headers: montarHeadersAuth()
    });

    if (!resp.ok) {
        return null;
    }

    const data = await resp.json().catch(() => null);
    if (!data || typeof data !== "object") {
        return null;
    }

    aplicarPerfilApiNoEstado(data);
    return obterDadosCandidato();
}

function normalizarCurriculoItem(cv = {}, indice = 0) {
    const id = String(cv.id_curriculo ?? cv.id ?? cv.uuid ?? `cv-${indice}`);
    const titulo = cv.titulo || cv.nome_curriculo || cv.nome || `Currículo ${indice + 1}`;
    const tipo = cv.tipo || cv.area || cv.categoria || "Currículo";
    const nomeArquivo = cv.nomeArquivo || cv.nome_arquivo || cv.arquivo_nome || cv.arquivo || "";
    const tamanhoFormatado =
        cv.tamanhoFormatado ||
        cv.tamanho_formatado ||
        formatarTamanhoArquivo(cv.tamanho_bytes ?? cv.tamanho) ||
        "";
    const padrao = Boolean(cv.padrao ?? cv.principal ?? cv.is_padrao ?? indice === 0);

    return {
        ...cv,
        id,
        titulo,
        tipo,
        nomeArquivo,
        tamanhoFormatado,
        padrao
    };
}

async function buscarCurriculosCandidatoApi() {
    const rotas = ["/curriculos", "/candidato/curriculos"];

    for (const rota of rotas) {
        try {
            const resp = await fetch(rota, {
                method: "GET",
                headers: montarHeadersAuth()
            });

            if (resp.status === 404) continue;
            if (!resp.ok) continue;

            const data = await resp.json().catch(() => null);
            const listaBruta = Array.isArray(data)
                ? data
                : (Array.isArray(data?.curriculos) ? data.curriculos : (Array.isArray(data?.dados) ? data.dados : null));

            if (Array.isArray(listaBruta)) {
                return listaBruta.map(normalizarCurriculoItem);
            }
        } catch (_) {
            // Tenta a próxima rota candidata
        }
    }

    const locais = typeof obterCurriculosLocais === "function" ? obterCurriculosLocais() : [];
    return Array.isArray(locais) ? locais.map(normalizarCurriculoItem) : [];
}

async function enviarCandidaturaApi(payload) {
    const idVaga = payload?.vaga?.id;
    const candidatosRota = [
        ...(idVaga ? [{ url: `/vagas/${encodeURIComponent(idVaga)}/candidatar`, method: "POST" }] : []),
        { url: "/candidaturas", method: "POST" }
    ];

    let ultimoErro = null;

    for (const tentativa of candidatosRota) {
        try {
            const resp = await fetch(tentativa.url, {
                method: tentativa.method,
                headers: montarHeadersAuth(),
                body: JSON.stringify({
                    id_vaga: idVaga,
                    id_curriculo: payload.curriculo?.id ?? null,
                    mensagem: payload.mensagem || "",
                    dados_candidato: payload.dadosCandidato
                })
            });

            if (resp.status === 404) {
                ultimoErro = new Error("Rota de candidatura não encontrada.");
                continue;
            }

            const corpo = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                throw new Error(corpo.erro || corpo.mensagem || `Erro HTTP ${resp.status} ao enviar candidatura.`);
            }

            return corpo;
        } catch (err) {
            ultimoErro = err;
        }
    }

    throw ultimoErro || new Error("Não foi possível concluir o envio da candidatura.");
}

function extrairTextoItemLista(item) {
    if (!item) return "";
    if (typeof item === "string") return item;
    const temp = document.createElement("div");
    temp.innerHTML = item.titulo || "";
    const tituloLimpo = (temp.textContent || temp.innerText || "").trim();
    return [tituloLimpo, item.subtitulo, item.periodo]
        .filter(Boolean)
        .join(" • ");
}

export function obterDadosCandidato() {
    const state = garantirEstadoPerfilGlobal();
    const dp = state.dadosPessoais || {};
    const div = state.diversidade || {};

    const diversidadeResumo = [
        div.raca ? `Raça/Cor: ${div.raca}` : "",
        div.genero ? `Identidade de gênero: ${div.genero}` : "",
        div.pcd ? `PCD: ${div.pcd}` : "",
        div.faixaEtaria ? `Faixa etária: ${div.faixaEtaria}` : "",
        div.orientacao ? `Orientação sexual: ${div.orientacao}` : "",
        div.pronomes ? `Pronomes: ${div.pronomes}` : "",
        div.acessibilidade ? `Acessibilidade: ${div.acessibilidade}` : ""
    ].filter(Boolean).join(" | ");

    return {
        nome: dp.nome || "",
        nascimento: dp.nascimento || "",
        genero: dp.genero || "",
        estadoCivil: dp.estadoCivil || "",
        cpf: dp.cpf || "",
        rg: dp.rg || "",
        email: dp.email || "",
        celular: dp.celular || "",
        telefone: dp.telefone || "",
        linkedin: dp.linkedin || "",
        portfolio: dp.portfolio || "",
        cep: dp.cep || "",
        logradouro: dp.logradouro || "",
        numero: dp.numero || "",
        complemento: dp.complemento || "",
        bairro: dp.bairro || "",
        cidade: dp.cidade || "",
        estado: dp.estado || "",
        formacoesTexto: normalizarListaTexto(state.formacoes),
        experienciasTexto: normalizarListaTexto(state.experiencias),
        cursosTexto: normalizarListaTexto(state.cursos),
        idiomasTexto: normalizarListaInline(state.idiomas),
        habilidadesTexto: normalizarListaInline(state.habilidades),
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
            .split("\n")
            .map((l) => l.trim())
            .filter(Boolean)
            .map((titulo) => ({ titulo }));
    }

    if (novosDados.experienciasTexto !== undefined) {
        state.experiencias = novosDados.experienciasTexto
            .split("\n")
            .map((l) => l.trim())
            .filter(Boolean)
            .map((titulo) => ({ titulo }));
    }

    if (novosDados.cursosTexto !== undefined) {
        state.cursos = novosDados.cursosTexto
            .split("\n")
            .map((l) => l.trim())
            .filter(Boolean)
            .map((titulo) => ({ titulo }));
    }

    if (novosDados.idiomasTexto !== undefined) {
        state.idiomas = novosDados.idiomasTexto
            .split(",")
            .map((l) => l.trim())
            .filter(Boolean)
            .map((titulo) => ({ titulo }));
    }

    if (novosDados.habilidadesTexto !== undefined) {
        state.habilidades = novosDados.habilidadesTexto
            .split(",")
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
 * Verifica se o candidato preencheu os dados obrigatórios em Meus Dados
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

function escaparHtml(texto = "") {
    return String(texto)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function garantirEstiloModalCandidatura() {
    if (!document.getElementById("estilo-modal-candidatura")) {
        const link = document.createElement("link");
        link.id = "estilo-modal-candidatura";
        link.rel = "stylesheet";
        link.href = "./view/css/modal-candidatura.css";
        document.head.appendChild(link);
    }
}

/**
 * Abre o modal de candidatura para uma vaga carregando dados do candidato e currículos via API.
 * @param {Object} vaga - { id, titulo, empresa, localidade, modelo, salario }
 * @param {Function} onSucesso - callback opcional após candidatar-se
 */
export async function abrirModalCandidatura(vaga = {}, onSucesso = null) {
    garantirEstiloModalCandidatura();

    const anterior = document.getElementById("modal-candidatura-backdrop");
    if (anterior) anterior.remove();

    const vagaAtual = {
        id: vaga.id ?? vaga.id_vaga ?? "vaga-atual",
        titulo: vaga.titulo || vaga.titulo_vaga || "Vaga disponível",
        empresa: vaga.empresa || vaga.nome_empresa || "Conecta Talent",
        localidade: vaga.localidade || vaga.localizacao || "Sorocaba, SP",
        modelo: vaga.modelo || vaga.modalidade || "Híbrido",
        salario: vaga.salario || ""
    };

    const backdrop = document.createElement("div");
    backdrop.id = "modal-candidatura-backdrop";
    backdrop.className = "mc-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-labelledby", "mc-titulo-modal");

    const metaVagaInicial = [vagaAtual.empresa, vagaAtual.localidade, vagaAtual.modelo, vagaAtual.salario]
        .filter(Boolean)
        .join(" • ");

    backdrop.innerHTML = `
        <div class="mc-dialog" onclick="event.stopPropagation()">
            <header class="mc-header">
                <div>
                    <h2 id="mc-titulo-modal" class="mc-titulo">Candidatar-se à vaga</h2>
                    <p class="mc-vaga-info">
                        <strong>${escaparHtml(vagaAtual.titulo)}</strong>${metaVagaInicial ? ` — ${escaparHtml(metaVagaInicial)}` : ""}
                    </p>
                </div>
                <button type="button" id="mc-btn-fechar-carregando" class="mc-fechar" aria-label="Fechar modal">✕</button>
            </header>
            <div class="mc-box">
                <p class="mc-vaga-info">Carregando seus dados e currículos...</p>
            </div>
        </div>
    `;

    function fecharModal() {
        backdrop.remove();
    }

    backdrop.querySelector("#mc-btn-fechar-carregando")?.addEventListener("click", fecharModal);
    backdrop.addEventListener("click", fecharModal);
    document.body.appendChild(backdrop);

    let perfilPreenchido = dadosCandidatoEstaoPreenchidos();
    let curriculos = [];
    let curriculoSelecionadoId = "";
    let modoEdicao = false;
    let enviandoCandidatura = false;

    let base = obterDadosCandidato();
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

    let mensagem = "";
    let erroMsg = "";
    let enviadaComSucesso = false;

    function sincronizarCamposComEstado() {
        base = obterDadosCandidato();
        nome = base.nome;
        nascimento = base.nascimento;
        genero = base.genero;
        estadoCivil = base.estadoCivil;
        cpf = base.cpf;
        rg = base.rg;
        email = base.email;
        celular = base.celular;
        telefone = base.telefone;
        linkedin = base.linkedin;
        portfolio = base.portfolio;
        cep = base.cep;
        logradouro = base.logradouro;
        numero = base.numero;
        complemento = base.complemento;
        bairro = base.bairro;
        cidade = base.cidade;
        estado = base.estado;
        formacoesTexto = base.formacoesTexto;
        experienciasTexto = base.experienciasTexto;
        cursosTexto = base.cursosTexto;
        idiomasTexto = base.idiomasTexto;
        habilidadesTexto = base.habilidadesTexto;
        diversidadeTexto = base.diversidadeTexto;
        perfilPreenchido = dadosCandidatoEstaoPreenchidos();
    }

    try {
        const [, curriculosApi] = await Promise.all([
            buscarPerfilCandidatoApi(),
            buscarCurriculosCandidatoApi()
        ]);

        sincronizarCamposComEstado();
        curriculos = curriculosApi;

        const padraoLocal = typeof obterCurriculoPadraoLocal === "function"
            ? obterCurriculoPadraoLocal()
            : null;
        const padrao = curriculos.find((c) => c.padrao) || padraoLocal || curriculos[0] || null;
        curriculoSelecionadoId = padrao ? String(padrao.id) : "";
    } catch (err) {
        erroMsg = err?.message || "Não foi possível carregar os dados do candidato via API.";
    }

    if (!document.body.contains(backdrop)) {
        return;
    }

    function irParaMeusDados(exigidoPorSubmissao = false) {
        candidaturaPendenteContexto = {
            vaga: vagaAtual,
            curriculoSelecionadoId,
            mensagem,
            exigidoPorSubmissao,
            criadoEm: new Date().toISOString()
        };
        fecharModal();
        window.location.hash = "#meus-dados";
    }

    function validarCandidatura() {
        if (!perfilPreenchido) {
            return "Você precisa preencher suas informações obrigatórias em Meus Dados antes de se candidatar.";
        }

        if (!nome.trim() || !email.trim() || !celular.trim() || !cpf.trim()) {
            return "Mantenha preenchidos nome completo, e-mail, celular e CPF antes de enviar.";
        }

        if (!curriculos.length) {
            return "Você ainda não possui currículo cadastrado. Cadastre ao menos 1 currículo antes de enviar.";
        }

        if (!curriculoSelecionadoId) {
            return "Selecione 1 currículo para enviar nesta vaga.";
        }

        return "";
    }

    function renderizarBlocoVisualizacao({ permitirEditarInline = true } = {}) {
        const enderecoCompleto = [
            logradouro,
            numero ? `nº ${numero}` : "",
            complemento,
            bairro,
            cidade && estado ? `${cidade} - ${estado}` : (cidade || estado),
            cep ? `CEP: ${cep}` : ""
        ].filter(Boolean).join(", ");

        return `
            <div class="mc-box">
                <h3 class="mc-box-titulo">
                    <span>Conferência dos seus dados pessoais e endereço (Meus Dados)</span>
                    ${
                        permitirEditarInline
                            ? `<button type="button" id="mc-btn-ativar-edicao" class="mc-link-inline">Editar dados</button>`
                            : `<button type="button" id="mc-btn-ir-perfil-completo" class="mc-link-inline">Abrir Meus Dados</button>`
                    }
                </h3>
                <div class="mc-grid">
                    <p class="mc-vaga-info"><strong>Nome completo:</strong> ${escaparHtml(nome || "Não informado")}</p>
                    <p class="mc-vaga-info"><strong>Data de nascimento:</strong> ${escaparHtml(nascimento || "Não informada")}</p>
                    <p class="mc-vaga-info"><strong>CPF:</strong> ${escaparHtml(cpf || "Não informado")}</p>
                    <p class="mc-vaga-info"><strong>RG:</strong> ${escaparHtml(rg || "Não informado")}</p>
                    <p class="mc-vaga-info"><strong>Gênero:</strong> ${escaparHtml(genero || "Não informado")}</p>
                    <p class="mc-vaga-info"><strong>Estado civil:</strong> ${escaparHtml(estadoCivil || "Não informado")}</p>
                    <p class="mc-vaga-info"><strong>E-mail:</strong> ${escaparHtml(email || "Não informado")}</p>
                    <p class="mc-vaga-info"><strong>Celular:</strong> ${escaparHtml(celular || "Não informado")}</p>
                    <p class="mc-vaga-info"><strong>Telefone:</strong> ${escaparHtml(telefone || "Não informado")}</p>
                    <p class="mc-vaga-info"><strong>LinkedIn:</strong> ${escaparHtml(linkedin || "Não informado")}</p>
                    <p class="mc-vaga-info"><strong>Portfólio:</strong> ${escaparHtml(portfolio || "Não informado")}</p>
                    <p class="mc-vaga-info"><strong>CEP:</strong> ${escaparHtml(cep || "Não informado")}</p>
                </div>
                <p class="mc-vaga-info" style="margin-top: 0.65rem;">
                    <strong>Endereço completo:</strong> ${escaparHtml(enderecoCompleto || "Não informado")}
                </p>
            </div>

            <div class="mc-box">
                <h3 class="mc-box-titulo">
                    <span>Conferência de formação, experiências e demais etapas</span>
                    ${
                        permitirEditarInline
                            ? `<button type="button" id="mc-btn-ir-perfil-completo" class="mc-link-inline">Editar em Meus Dados</button>`
                            : ""
                    }
                </h3>
                <p class="mc-vaga-info"><strong>Formação acadêmica:</strong><br>${escaparHtml(formacoesTexto || "Nenhuma formação cadastrada").replace(/\n/g, "<br>")}</p>
                <p class="mc-vaga-info" style="margin-top: 0.6rem;"><strong>Experiência profissional:</strong><br>${escaparHtml(experienciasTexto || "Nenhuma experiência cadastrada").replace(/\n/g, "<br>")}</p>
                <p class="mc-vaga-info" style="margin-top: 0.6rem;"><strong>Cursos e certificações:</strong><br>${escaparHtml(cursosTexto || "Nenhum curso cadastrado").replace(/\n/g, "<br>")}</p>
                <p class="mc-vaga-info" style="margin-top: 0.65rem;"><strong>Idiomas:</strong> ${escaparHtml(idiomasTexto || "Nenhum idioma cadastrado")}</p>
                <p class="mc-vaga-info" style="margin-top: 0.45rem;"><strong>Habilidades:</strong> ${escaparHtml(habilidadesTexto || "Nenhuma habilidade cadastrada")}</p>
                <p class="mc-vaga-info" style="margin-top: 0.45rem;"><strong>Diversidade e inclusão:</strong> ${escaparHtml(diversidadeTexto || "Não informado")}</p>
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
        const salvo = salvarDadosCandidato({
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
        perfilPreenchido = dadosCandidatoEstaoPreenchidos();
        return salvo;
    }

    function renderizar() {
        const metaVaga = [vagaAtual.empresa, vagaAtual.localidade, vagaAtual.modelo, vagaAtual.salario]
            .filter(Boolean)
            .join(" • ");

        const curriculoAtualObj =
            curriculos.find((item) => String(item.id) === String(curriculoSelecionadoId)) || null;

        backdrop.innerHTML = `
            <div class="mc-dialog" onclick="event.stopPropagation()">
                <header class="mc-header">
                    <div>
                        <h2 id="mc-titulo-modal" class="mc-titulo">Candidatar-se à vaga</h2>
                        <p class="mc-vaga-info">
                            <strong>${escaparHtml(vagaAtual.titulo)}</strong>${metaVaga ? ` — ${escaparHtml(metaVaga)}` : ""}
                        </p>
                    </div>
                    <button type="button" id="mc-btn-fechar" class="mc-fechar" aria-label="Fechar modal">✕</button>
                </header>

                ${
                    erroMsg
                        ? `<div class="mc-erro" role="alert">${escaparHtml(erroMsg)}</div>`
                        : ""
                }

                ${
                    !perfilPreenchido
                        ? `
                    <div class="mc-alerta-perfil">
                        <strong>Complete seu cadastro em Meus Dados antes de se candidatar.</strong><br>
                        Confira abaixo tudo o que você já preencheu em <em>Meus Dados</em> e clique em <strong>Preencher Meus Dados agora</strong> para concluir os itens pendentes (dados pessoais obrigatórios, formação acadêmica e idiomas).
                    </div>

                    ${renderizarBlocoVisualizacao({ permitirEditarInline: false })}

                    <div class="mc-footer">
                        <button type="button" id="mc-btn-cancelar" class="mc-btn-secundario">Cancelar</button>
                        <button type="button" id="mc-btn-ir-preencher" class="mc-btn-primario">Preencher Meus Dados agora</button>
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
                                    ? `<p class="mc-vaga-info"><strong>Currículo anexado:</strong> ${escaparHtml(curriculoAtualObj.titulo)}${curriculoAtualObj.nomeArquivo ? ` (${escaparHtml(curriculoAtualObj.nomeArquivo)})` : ""}</p>`
                                    : ""
                            }
                            <p class="mc-vaga-info"><strong>Candidato:</strong> ${escaparHtml(nome)} • ${escaparHtml(email)} • ${escaparHtml(celular)}</p>
                            <p class="mc-vaga-info"><strong>Formação:</strong> ${escaparHtml(formacoesTexto || "-")}</p>
                            <p class="mc-vaga-info"><strong>Idiomas:</strong> ${escaparHtml(idiomasTexto || "-")}</p>
                            ${mensagem ? `<p class="mc-vaga-info"><strong>Mensagem ao recrutador:</strong> ${escaparHtml(mensagem)}</p>` : ""}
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
                                            <label class="mc-cv-opcao ${String(cv.id) === String(curriculoSelecionadoId) ? "is-selecionado" : ""}">
                                                <input
                                                    type="radio"
                                                    name="mcCurriculo"
                                                    value="${escaparHtml(cv.id)}"
                                                    ${String(cv.id) === String(curriculoSelecionadoId) ? "checked" : ""}
                                                />
                                                <span>
                                                    <span class="mc-cv-nome">
                                                        ${escaparHtml(cv.titulo)}${cv.tipo ? ` (${escaparHtml(cv.tipo)})` : ""}
                                                        ${cv.padrao ? " • <em>Padrão</em>" : ""}
                                                    </span>
                                                    <span class="mc-cv-meta">${escaparHtml([cv.nomeArquivo, cv.tamanhoFormatado].filter(Boolean).join(" • "))}</span>
                                                </span>
                                            </label>
                                        `
                                              )
                                              .join("")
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
                                <button type="button" id="mc-btn-cancelar" class="mc-btn-secundario" ${enviandoCandidatura ? "disabled" : ""}>Cancelar</button>
                                <button type="submit" id="mc-btn-enviar" class="mc-btn-primario" ${enviandoCandidatura ? "disabled" : ""}>
                                    ${enviandoCandidatura ? "Enviando..." : "Confirmar e enviar candidatura"}
                                </button>
                            </div>
                        </form>
                    `
                }
            </div>
        `;

        backdrop.querySelector("#mc-btn-fechar")?.addEventListener("click", fecharModal);
        backdrop.querySelector("#mc-btn-cancelar")?.addEventListener("click", fecharModal);
        backdrop.querySelector("#mc-btn-concluir")?.addEventListener("click", fecharModal);

        backdrop.querySelector("#mc-btn-ir-preencher")?.addEventListener("click", () => {
            irParaMeusDados(true);
        });

        backdrop.querySelector("#mc-btn-ir-perfil-completo")?.addEventListener("click", () => {
            irParaMeusDados(false);
        });

        backdrop.querySelector("#mc-ir-curriculo")?.addEventListener("click", () => {
            fecharModal();
            window.location.hash = "#curriculo-candidato";
        });

        backdrop.querySelector("#mc-ir-curriculo-vazio")?.addEventListener("click", () => {
            fecharModal();
            window.location.hash = "#curriculo-candidato";
        });

        backdrop.querySelector("#mc-btn-ativar-edicao")?.addEventListener("click", () => {
            modoEdicao = true;
            renderizar();
        });

        backdrop.querySelector("#mc-btn-concluir-edicao")?.addEventListener("click", () => {
            salvarCamposParaEstado();
            modoEdicao = false;
            renderizar();
        });

        backdrop.querySelectorAll('input[name="mcCurriculo"]').forEach((radio) => {
            radio.addEventListener("change", (e) => {
                curriculoSelecionadoId = e.target.value;
                erroMsg = "";
                renderizar();
            });
        });

        const ligacoesCampos = [
            ["#mc-nome", (v) => { nome = v; }],
            ["#mc-nascimento", (v) => { nascimento = v; }],
            ["#mc-genero", (v) => { genero = v; }],
            ["#mc-estado-civil", (v) => { estadoCivil = v; }],
            ["#mc-cpf", (v) => { cpf = v; }],
            ["#mc-rg", (v) => { rg = v; }],
            ["#mc-email", (v) => { email = v; }],
            ["#mc-celular", (v) => { celular = v; }],
            ["#mc-telefone", (v) => { telefone = v; }],
            ["#mc-linkedin", (v) => { linkedin = v; }],
            ["#mc-portfolio", (v) => { portfolio = v; }],
            ["#mc-cep", (v) => { cep = v; }],
            ["#mc-logradouro", (v) => { logradouro = v; }],
            ["#mc-numero", (v) => { numero = v; }],
            ["#mc-complemento", (v) => { complemento = v; }],
            ["#mc-bairro", (v) => { bairro = v; }],
            ["#mc-cidade", (v) => { cidade = v; }],
            ["#mc-estado", (v) => { estado = v; }],
            ["#mc-formacoes", (v) => { formacoesTexto = v; }],
            ["#mc-experiencias", (v) => { experienciasTexto = v; }],
            ["#mc-cursos", (v) => { cursosTexto = v; }],
            ["#mc-idiomas", (v) => { idiomasTexto = v; }],
            ["#mc-habilidades", (v) => { habilidadesTexto = v; }],
            ["#mc-diversidade", (v) => { diversidadeTexto = v; }],
            ["#mc-mensagem", (v) => { mensagem = v; }]
        ];

        ligacoesCampos.forEach(([seletor, atualizarValor]) => {
            const el = backdrop.querySelector(seletor);
            el?.addEventListener("input", (e) => {
                atualizarValor(e.target.value);
            });
        });

        backdrop.querySelector("#mc-form-candidatura")?.addEventListener("submit", async (e) => {
            e.preventDefault();

            const erro = validarCandidatura();
            if (erro) {
                erroMsg = erro;
                renderizar();
                return;
            }

            const curriculoEscolhido =
                curriculos.find((item) => String(item.id) === String(curriculoSelecionadoId)) || null;

            const dadosAtualizados = salvarCamposParaEstado();

            enviandoCandidatura = true;
            erroMsg = "";
            renderizar();

            try {
                const registroBase = {
                    id: `cand-${Date.now()}`,
                    vaga: vagaAtual,
                    curriculo: curriculoEscolhido,
                    dadosCandidato: { ...dadosAtualizados },
                    mensagem: mensagem.trim(),
                    enviadaEm: new Date().toLocaleDateString("pt-BR")
                };

                const respostaApi = await enviarCandidaturaApi(registroBase);
                const registroFinal = {
                    ...registroBase,
                    id: respostaApi?.id_candidatura ?? respostaApi?.id ?? registroBase.id,
                    respostaApi
                };

                candidaturasEmMemoria.push(registroFinal);
                enviandoCandidatura = false;
                enviadaComSucesso = true;
                erroMsg = "";
                renderizar();

                if (typeof onSucesso === "function") {
                    onSucesso(registroFinal);
                }
            } catch (err) {
                enviandoCandidatura = false;
                erroMsg = err?.message || "Não foi possível enviar a candidatura via API.";
                renderizar();
            }
        });
    }

    renderizar();
}