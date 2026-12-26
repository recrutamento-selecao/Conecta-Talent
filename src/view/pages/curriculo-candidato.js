import { mostrarMensagem, confirmarAcao } from '../utils/modais.js';
import { api } from '../utils/api.js';
import { nomeUsuario, dataBR } from '../utils/painelDados.js';
import { criarSidebar } from '../components/sidebar.js';

const LIMITE_CURRICULOS = 3;
const TAMANHO_MAX_MB = 5;
const FORMATOS_ACEITOS = ['.pdf', '.doc', '.docx'];

const AREAS_CURRICULO = [
    'Tecnologia / TI',
    'Dados e BI',
    'Desenvolvimento / Engenharia de Software',
    'Segurança da Informação / Cibersegurança',
    'Suporte Técnico / Infraestrutura / Redes',
    'Produto / UX / UI / Design',
    'Administração / Gestão Corporativa',
    'Finanças / Controladoria / Contabilidade',
    'Recursos Humanos / Talentos',
    'Jurídico / Compliance',
    'Comercial / Vendas / Account Management',
    'Marketing / Comunicação / Conteúdo',
    'Atendimento ao Cliente / Sucesso do Cliente (CS)',
    'Logística / Supply Chain / Almoxarifado / Estoque',
    'Compras / Suprimentos',
    'Operações / Processos / Qualidade (QA)',
    'Engenharia / Manutenção Industrial',
    'Saúde / Enfermagem / Farmácia / Clínica',
    'Educação / Ensino / Pesquisa',
    'Construção Civil / Arquitetura',
    'Varejo / E-commerce / Marketplace',
    'Gastronomia / Hotelaria / Turismo',
    'Agronegócio / Meio Ambiente',
    'Outros'
];

const curriculosEmMemoria = [];

export function obterCurriculosCandidato() {
    return curriculosEmMemoria.map((item) => ({ ...item }));
}

export function obterCurriculoPadraoCandidato() {
    return (
        curriculosEmMemoria.find((item) => item.padrao) ||
        curriculosEmMemoria[0] ||
        null
    );
}

function escaparHtml(texto = '') {
    return String(texto)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function formatarTamanho(bytes = 0) {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n <= 0) return '—';
    const kb = n / 1024;
    if (kb < 1024) return `${Math.round(kb)} KB`;
    return `${(kb / 1024).toFixed(1)} MB`;
}

function extrairListaCurriculos(resposta) {
    if (Array.isArray(resposta)) return resposta;
    if (Array.isArray(resposta?.curriculos)) return resposta.curriculos;
    if (Array.isArray(resposta?.data)) return resposta.data;
    if (resposta?.curriculo) return [resposta.curriculo];
    return [];
}

function detectarMimeType(nomeArquivo = '') {
    const lower = nomeArquivo.toLowerCase();
    if (lower.endsWith('.pdf')) return 'application/pdf';
    if (lower.endsWith('.docx')) {
        return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    }
    if (lower.endsWith('.doc')) return 'application/msword';
    return 'application/octet-stream';
}

function lerArquivoComoBase64(arquivo) {
    return new Promise((resolve, reject) => {
        const leitor = new FileReader();
        leitor.onload = () => {
            const resultado = String(leitor.result || '');
            const base64 = resultado.includes(',') ? resultado.split(',')[1] : resultado;
            resolve(base64);
        };
        leitor.onerror = () => reject(new Error('Falha ao ler o arquivo selecionado.'));
        leitor.readAsDataURL(arquivo);
    });
}

export function renderCurriculoCandidato(registros = []) {
    const usuarioLogado = nomeUsuario();

    function sincronizar(dados) {
        const lista = extrairListaCurriculos(dados);
        curriculosEmMemoria.splice(
            0,
            curriculosEmMemoria.length,
            ...lista.map((c) => ({
                id: String(c.id_curriculo ?? c.id ?? ''),
                id_curriculo: c.id_curriculo ?? c.id ?? null,
                tipo: c.tipo || '—',
                tipoOutro: c.tipo_outro || '',
                titulo: c.nome_curriculo || c.titulo || c.nome_arquivo || 'Currículo',
                nomeArquivo: c.nome_arquivo || 'Arquivo legado',
                mimeType: c.mime_type || detectarMimeType(c.nome_arquivo),
                resumoProfissional: c.resumo_profissional || '',
                temTextoExtraido: Boolean(c.texto_extraido || c.tem_texto_extraido),
                tamanhoBytes: Number(c.tamanho_bytes) || 0,
                tamanhoFormatado: c.tamanho_bytes ? formatarTamanho(c.tamanho_bytes) : '—',
                atualizadoEm: dataBR(c.data_atualizacao || c.data_criacao) || '—',
                padrao: Boolean(c.padrao)
            }))
        );
    }

    sincronizar(registros);

    async function recarregar() {
        const resposta = await api('/api/candidatos/curriculos');
        sincronizar(resposta);
    }

    const container = document.createElement('div');
    container.className = 'pagina-layout-dashboard cv-layout';

    const sidebar = criarSidebar('candidato', usuarioLogado);
    container.appendChild(sidebar);

    const main = document.createElement('main');
    main.className = 'conteudo-principal cv-main';
    container.appendChild(main);

    let tipoCurriculo = 'Dados e BI';
    let tipoOutroTexto = '';
    let tituloCurriculo = '';
    let arquivoSelecionado = null;
    let definirComoPadrao = false;
    let feedback = null;
    let salvando = false;

    function validarUpload() {
        if (curriculosEmMemoria.length >= LIMITE_CURRICULOS) {
            return `Você já cadastrou o limite máximo de ${LIMITE_CURRICULOS} currículos. Remova um para enviar outro.`;
        }

        if (!tipoCurriculo.trim()) {
            return 'Selecione o tipo ou área do currículo.';
        }

        if (tipoCurriculo === 'Outros' && !tipoOutroTexto.trim()) {
            return 'Informe qual é a área em "Outros" para identificar o currículo.';
        }

        if (!tituloCurriculo.trim()) {
            return 'Informe um título para identificar esse currículo.';
        }

        if (!arquivoSelecionado) {
            return 'Selecione um arquivo de currículo (PDF, DOC ou DOCX).';
        }

        const nomeLower = arquivoSelecionado.name.toLowerCase();
        const formatoValido = FORMATOS_ACEITOS.some((ext) => nomeLower.endsWith(ext));
        if (!formatoValido) {
            return 'Formato inválido. Envie apenas arquivos PDF, DOC ou DOCX.';
        }

        const limiteBytes = TAMANHO_MAX_MB * 1024 * 1024;
        if (arquivoSelecionado.size > limiteBytes) {
            return `O arquivo excede o tamanho máximo de ${TAMANHO_MAX_MB} MB.`;
        }

        return null;
    }

    function renderizar() {
        const atingiuLimite = curriculosEmMemoria.length >= LIMITE_CURRICULOS;
        const padraoMarcado = definirComoPadrao || curriculosEmMemoria.length === 0;
        const exibirCampoOutro = tipoCurriculo === 'Outros';

        const opcoesArea = AREAS_CURRICULO.map(
            (area) => `<option value="${escaparHtml(area)}" ${tipoCurriculo === area ? 'selected' : ''}>${escaparHtml(area)}</option>`
        ).join('');

        main.innerHTML = `
            <header class="cv-header">
                <div class="cv-header-topo">
                    <div>
                        <h1 class="cv-titulo">Currículo</h1>
                        <p class="cv-subtitulo">
                            Cadastre até ${LIMITE_CURRICULOS} versões de currículo por área de atuação. Em cada vaga, você escolhe 1 currículo para enviar.
                        </p>
                    </div>
                </div>
            </header>

            ${
                feedback
                    ? `<div class="cv-feedback cv-feedback--${escaparHtml(feedback.tipo)}" role="status">${escaparHtml(feedback.texto)}</div>`
                    : ''
            }

            <div class="cv-regra-box">
                <strong>Como funciona:</strong> Você pode manter até <strong>${LIMITE_CURRICULOS} currículos diferentes</strong> (ex.: <em>Dados e BI</em>, <em>Tecnologia / TI</em> e <em>Administrativo</em>). O arquivo e a área ficam salvos para leitura e triagem pelo recrutador.
            </div>

            <section class="cv-card" aria-labelledby="titulo-curriculos-cadastrados">
                <div class="cv-card-topo">
                    <div>
                        <h2 id="titulo-curriculos-cadastrados" class="cv-card-titulo">Meus currículos cadastrados</h2>
                        <p class="cv-card-desc">Defina o currículo padrão ou use a tela de vagas para escolher qual enviar em cada oportunidade.</p>
                    </div>
                    <span class="cv-contador-badge">${curriculosEmMemoria.length} de ${LIMITE_CURRICULOS} currículos</span>
                </div>

                <div class="cv-lista">
                    ${
                        curriculosEmMemoria.length
                            ? curriculosEmMemoria
                                  .map((curr) => {
                                      const rotuloArea =
                                          curr.tipo === 'Outros' && curr.tipoOutro
                                              ? `Outros: ${curr.tipoOutro}`
                                              : curr.tipo;
                                      return `
                        <article class="cv-item ${curr.padrao ? 'is-padrao' : ''}">
                            <div>
                                <div class="cv-item-topo">
                                    <span class="cv-tipo-tag">${escaparHtml(rotuloArea)}</span>
                                    ${curr.padrao ? '<span class="cv-padrao-tag">Padrão</span>' : ''}
                                    ${curr.temTextoExtraido ? '<span class="cv-tipo-tag">ATS pronto</span>' : ''}
                                </div>
                                <h3 class="cv-item-nome">${escaparHtml(curr.titulo)}</h3>
                                <p class="cv-item-arquivo">📄 ${escaparHtml(curr.nomeArquivo)}</p>
                                <p class="cv-item-meta">${escaparHtml(curr.tamanhoFormatado)} • Atualizado em ${escaparHtml(curr.atualizadoEm)}</p>
                            </div>

                            <div class="cv-item-acoes">
                                ${
                                    !curr.padrao
                                        ? `<button type="button" class="cv-btn-light-sm" data-acao="padrao" data-id="${escaparHtml(curr.id)}">Tornar padrão</button>`
                                        : ''
                                }
                                <button type="button" class="cv-btn-light-sm" data-acao="baixar" data-id="${escaparHtml(curr.id)}">Baixar</button>
                                <button type="button" class="cv-btn-danger-sm" data-acao="remover" data-id="${escaparHtml(curr.id)}">Remover</button>
                            </div>
                        </article>
                    `;
                                  })
                                  .join('')
                            : '<p class="cv-card-desc">Nenhum currículo cadastrado ainda.</p>'
                    }
                </div>
            </section>

            <section class="cv-card" aria-labelledby="titulo-novo-curriculo">
                <div class="cv-card-topo">
                    <div>
                        <h2 id="titulo-novo-curriculo" class="cv-card-titulo">Adicionar novo currículo</h2>
                        <p class="cv-card-desc">
                            ${
                                atingiuLimite
                                    ? 'Limite de 3 currículos atingido. Remova um currículo existente para adicionar outro.'
                                    : 'Envie um arquivo em PDF, DOC ou DOCX (até 5 MB).'
                            }
                        </p>
                    </div>
                </div>

                <form id="form-curriculo-candidato" novalidate>
                    <div class="cv-form-grid">
                        <div class="cv-field">
                            <label for="cv-tipo" class="cv-label">
                                Tipo / área do currículo <span class="cv-required">*</span>
                            </label>
                            <select id="cv-tipo" name="tipo" class="cv-select" ${atingiuLimite || salvando ? 'disabled' : ''}>
                                ${opcoesArea}
                            </select>
                        </div>

                        <div class="cv-field">
                            <label for="cv-titulo" class="cv-label">
                                Título de identificação <span class="cv-required">*</span>
                            </label>
                            <input
                                id="cv-titulo"
                                name="titulo"
                                type="text"
                                class="cv-input"
                                placeholder="Ex.: Currículo Dados / Power BI / SQL"
                                value="${escaparHtml(tituloCurriculo)}"
                                ${atingiuLimite || salvando ? 'disabled' : ''}
                            />
                        </div>

                        ${
                            exibirCampoOutro
                                ? `
                        <div class="cv-field cv-field--full">
                            <label for="cv-tipo-outro" class="cv-label">
                                Especificar área (Outros) <span class="cv-required">*</span>
                            </label>
                            <input
                                id="cv-tipo-outro"
                                name="tipo_outro"
                                type="text"
                                class="cv-input"
                                placeholder="Ex.: Tradução, Audiovisual, Aviação..."
                                value="${escaparHtml(tipoOutroTexto)}"
                                ${atingiuLimite || salvando ? 'disabled' : ''}
                            />
                        </div>
                        `
                                : ''
                        }

                        <div class="cv-field cv-field--full">
                            <label for="cv-arquivo" class="cv-label">
                                Arquivo do currículo (PDF, DOC, DOCX) <span class="cv-required">*</span>
                            </label>
                            <input
                                id="cv-arquivo"
                                name="arquivo"
                                type="file"
                                class="cv-file-input"
                                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                                ${atingiuLimite || salvando ? 'disabled' : ''}
                            />
                        </div>
                    </div>

                    <label class="cv-check-linha">
                        <input
                            type="checkbox"
                            id="cv-marcar-padrao"
                            ${padraoMarcado ? 'checked' : ''}
                            ${atingiuLimite || salvando ? 'disabled' : ''}
                        />
                        Definir este currículo como padrão para candidaturas
                    </label>

                    <div class="cv-divider"></div>

                    <div class="cv-actions">
                        <button type="button" id="cv-btn-limpar" class="cv-btn-secondary" ${salvando ? 'disabled' : ''}>
                            Limpar campos
                        </button>
                        <button type="submit" id="cv-btn-salvar" class="cv-btn-primary" ${atingiuLimite || salvando ? 'disabled' : ''}>
                            ${salvando ? 'Salvando...' : 'Salvar currículo'}
                        </button>
                    </div>
                </form>
            </section>
        `;

        const form = main.querySelector('#form-curriculo-candidato');

        main.querySelector('#cv-tipo')?.addEventListener('change', (e) => {
            tipoCurriculo = e.target.value;
            if (tipoCurriculo !== 'Outros') {
                tipoOutroTexto = '';
            }
            renderizar();
        });

        main.querySelector('#cv-tipo-outro')?.addEventListener('input', (e) => {
            tipoOutroTexto = e.target.value;
        });

        main.querySelector('#cv-titulo')?.addEventListener('input', (e) => {
            tituloCurriculo = e.target.value;
        });

        main.querySelector('#cv-arquivo')?.addEventListener('change', (e) => {
            arquivoSelecionado = e.target.files?.[0] || null;
        });

        main.querySelector('#cv-marcar-padrao')?.addEventListener('change', (e) => {
            definirComoPadrao = e.target.checked;
        });

        main.querySelector('#cv-btn-limpar')?.addEventListener('click', () => {
            tipoOutroTexto = '';
            tituloCurriculo = '';
            arquivoSelecionado = null;
            definirComoPadrao = false;
            feedback = null;
            renderizar();
        });

        main.querySelectorAll('[data-acao="padrao"]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                btn.disabled = true;
                try {
                    await api(`/api/candidatos/curriculos/${btn.dataset.id}/padrao`, { method: 'PUT' });
                    await recarregar();
                    feedback = { tipo: 'sucesso', texto: 'Currículo padrão atualizado.' };
                } catch (err) {
                    feedback = { tipo: 'erro', texto: err?.message || 'Erro ao atualizar currículo padrão.' };
                } finally {
                    renderizar();
                }
            });
        });

        main.querySelectorAll('[data-acao="baixar"]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                btn.disabled = true;
                try {
                    const resposta = await api(`/api/candidatos/curriculos/${btn.dataset.id}/arquivo`);
                    const url = resposta?.signedUrl || resposta?.url;
                    if (!url) throw new Error('Link de download indisponível.');
                    const link = document.createElement('a');
                    link.href = url;
                    link.target = '_blank';
                    link.rel = 'noopener';
                    document.body.appendChild(link);
                    link.click();
                    link.remove();
                } catch (err) {
                    mostrarMensagem(err?.message || 'Não foi possível baixar o currículo.');
                } finally {
                    btn.disabled = false;
                }
            });
        });

        main.querySelectorAll('[data-acao="remover"]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                if (!(await confirmarAcao('Remover este currículo?'))) return;
                btn.disabled = true;
                try {
                    await api(`/api/candidatos/curriculos/${btn.dataset.id}`, { method: 'DELETE' });
                    await recarregar();
                    feedback = { tipo: 'sucesso', texto: 'Currículo removido.' };
                } catch (err) {
                    feedback = { tipo: 'erro', texto: err?.message || 'Erro ao remover currículo.' };
                } finally {
                    renderizar();
                }
            });
        });

        form?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const erro = validarUpload();
            if (erro) {
                feedback = { tipo: 'erro', texto: erro };
                renderizar();
                return;
            }

            salvando = true;
            renderizar();

            try {
                const arquivoBase64 = await lerArquivoComoBase64(arquivoSelecionado);
                const padraoFinal = definirComoPadrao || curriculosEmMemoria.length === 0;
                const tipoOutroLimpo = tipoCurriculo === 'Outros' ? tipoOutroTexto.trim() : '';

                await api('/api/candidatos/curriculos', {
                    method: 'POST',
                    body: JSON.stringify({
                        titulo: tituloCurriculo.trim(),
                        tipo: tipoCurriculo.trim(),
                        tipo_outro: tipoOutroLimpo || null,
                        nome_arquivo: arquivoSelecionado.name,
                        mime_type: arquivoSelecionado.type || detectarMimeType(arquivoSelecionado.name),
                        tamanho_bytes: arquivoSelecionado.size,
                        arquivo: arquivoBase64,
                        padrao: padraoFinal
                    })
                });

                await recarregar();

                tipoOutroTexto = '';
                tituloCurriculo = '';
                arquivoSelecionado = null;
                definirComoPadrao = false;
                feedback = { tipo: 'sucesso', texto: 'Currículo salvo com sucesso.' };
            } catch (err) {
                feedback = { tipo: 'erro', texto: err?.message || 'Erro ao salvar currículo.' };
            } finally {
                salvando = false;
                renderizar();
            }
        });
    }

    renderizar();
    return container;
}