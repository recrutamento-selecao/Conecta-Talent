import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { supabase, supabaseAdmin } from '../config/supabase.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LIMITE_CURRICULOS = 3;
const TAMANHO_MAX_BYTES = 5 * 1024 * 1024;
const EXTENSOES_PERMITIDAS = new Set(['.pdf', '.doc', '.docx']);
const PASTA_UPLOADS = path.resolve(__dirname, '../../uploads/curriculos');

function obterDbClient() {
    return supabaseAdmin || supabase;
}

function obterUsuarioDaRequisicao(req) {
    return req.usuario || req.user || {};
}

async function resolverIdCandidato(req) {
    const db = obterDbClient();
    const user = obterUsuarioDaRequisicao(req);

    if (user?.id_candidato) {
        const idNum = Number(user.id_candidato);
        if (!Number.isNaN(idNum) && idNum > 0) return idNum;
    }

    const idUsuarioAuth = user?.id_usuario || user?.id || user?.sub || null;
    if (idUsuarioAuth) {
        const { data: candidatoPorId, error: erroPorId } = await db
            .from('candidato')
            .select('id_candidato')
            .eq('id_usuario', idUsuarioAuth)
            .maybeSingle();

        if (erroPorId) {
            throw new Error(`Erro ao consultar candidato por id_usuario: ${erroPorId.message}`);
        }

        if (candidatoPorId?.id_candidato) {
            return Number(candidatoPorId.id_candidato);
        }
    }

    return null;
}

function extrairBufferEBase64(conteudo) {
    if (!conteudo || typeof conteudo !== 'string') return null;
    const texto = conteudo.trim();
    const matchDataUrl = texto.match(/^data:[^;]+;base64,(.+)$/i);
    const base64Limpo = matchDataUrl ? matchDataUrl[1] : texto;
    if (!base64Limpo) return null;
    const buffer = Buffer.from(base64Limpo, 'base64');
    return buffer.length > 0 ? buffer : null;
}

function interpretarArquivoPayload(reqBody) {
    const nomeInformado = String(
        reqBody?.nome_arquivo ||
        reqBody?.nomeArquivo ||
        reqBody?.arquivo?.nome ||
        reqBody?.arquivo?.name ||
        'curriculo.pdf'
    ).trim();

    const origemArquivo = reqBody?.arquivo ?? reqBody?.arquivoBase64 ?? null;

    if (origemArquivo && typeof origemArquivo === 'object') {
        const buffer = extrairBufferEBase64(origemArquivo.base64 || origemArquivo.conteudo || origemArquivo.data);
        if (buffer) {
            return { nomeOriginal: nomeInformado, buffer };
        }
    }

    if (typeof origemArquivo === 'string') {
        const buffer = extrairBufferEBase64(origemArquivo);
        if (buffer) {
            return { nomeOriginal: nomeInformado, buffer };
        }
    }

    return null;
}

function extrairMetadadosResumo(resumoProfissional = '', tipoInformado = '') {
    const texto = String(resumoProfissional || '');
    const padrao = /\[PADRAO\]/i.test(texto);
    const matchArea = texto.match(/\[AREA:\s*([^\]]+)\]/i);
    const tipo = (tipoInformado || matchArea?.[1] || 'Geral').trim();

    const resumoLimpo = texto
        .replace(/\[PADRAO\]/gi, '')
        .replace(/\[AREA:\s*[^\]]+\]/gi, '')
        .trim();

    return {
        padrao,
        tipo,
        resumoLimpo
    };
}

function comporResumoProfissional(resumoLimpo = '', tipo = 'Geral', padrao = false) {
    const partes = [];
    if (padrao) partes.push('[PADRAO]');
    if (tipo && String(tipo).trim()) {
        partes.push(`[AREA: ${String(tipo).trim()}]`);
    }
    if (resumoLimpo && String(resumoLimpo).trim()) {
        partes.push(String(resumoLimpo).trim());
    }
    return partes.length > 0 ? partes.join(' ') : null;
}

function obterTamanhoArquivo(caminhoArquivo) {
    if (!caminhoArquivo || !String(caminhoArquivo).startsWith('uploads/curriculos/')) {
        return '';
    }
    try {
        const caminhoAbsoluto = path.resolve(__dirname, '../../', String(caminhoArquivo));
        if (!fs.existsSync(caminhoAbsoluto)) return '';
        const stats = fs.statSync(caminhoAbsoluto);
        const kb = stats.size / 1024;
        return kb < 1024 ? `${Math.round(kb)} KB` : `${(kb / 1024).toFixed(1)} MB`;
    } catch {
        return '';
    }
}

function formatarCurriculo(registro, padraoResolvido) {
    const meta = extrairMetadadosResumo(registro.resumo_profissional);
    const caminho = String(registro.caminho_arquivo || '');
    const nomeArquivo = path.basename(caminho) || 'curriculo.pdf';

    return {
        id: registro.id_curriculo,
        id_curriculo: registro.id_curriculo,
        id_candidato: registro.id_candidato,
        titulo: registro.nome_curriculo,
        nome_curriculo: registro.nome_curriculo,
        tipo: meta.tipo,
        resumo_profissional: meta.resumoLimpo,
        caminho_arquivo: caminho,
        nomeArquivo,
        tamanhoFormatado: obterTamanhoArquivo(caminho),
        padrao: Boolean(padraoResolvido),
        data_criacao: registro.data_criacao,
        data_atualizacao: registro.data_atualizacao,
        atualizadoEm: registro.data_atualizacao
            ? new Date(registro.data_atualizacao).toLocaleDateString('pt-BR')
            : ''
    };
}

function resolverMapaPadrao(registros = []) {
    const indicesMarcados = registros
        .map((reg, idx) => (/\[PADRAO\]/i.test(String(reg.resumo_profissional || '')) ? idx : -1))
        .filter((idx) => idx >= 0);

    const indiceAtivo = indicesMarcados.length > 0
        ? indicesMarcados[indicesMarcados.length - 1]
        : (registros.length > 0 ? 0 : -1);

    return registros.map((_, idx) => idx === indiceAtivo);
}

const CurriculoController = {
    async listar(req, res) {
        try {
            const idCandidato = await resolverIdCandidato(req);
            if (!idCandidato) {
                return res.status(404).json({
                    erro: 'Perfil de candidato não encontrado para o usuário autenticado.'
                });
            }

            const db = obterDbClient();
            const { data, error } = await db
                .from('curriculo')
                .select('*')
                .eq('id_candidato', idCandidato)
                .order('id_curriculo', { ascending: true });

            if (error) {
                console.error('Erro ao listar currículos:', error);
                return res.status(500).json({ erro: 'Erro ao carregar currículos.' });
            }

            const registros = data || [];
            const mapaPadrao = resolverMapaPadrao(registros);
            const curriculos = registros.map((reg, idx) => formatarCurriculo(reg, mapaPadrao[idx]));

            return res.status(200).json({
                curriculos,
                limite: LIMITE_CURRICULOS
            });
        } catch (err) {
            console.error('Erro interno em CurriculoController.listar:', err);
            return res.status(500).json({ erro: err.message || 'Erro interno no servidor.' });
        }
    },

    async criar(req, res) {
        try {
            const idCandidato = await resolverIdCandidato(req);
            if (!idCandidato) {
                return res.status(404).json({
                    erro: 'Perfil de candidato não encontrado para o usuário autenticado.'
                });
            }

            const db = obterDbClient();
            const { data: existentes, error: erroExistentes } = await db
                .from('curriculo')
                .select('id_curriculo, resumo_profissional')
                .eq('id_candidato', idCandidato)
                .order('id_curriculo', { ascending: true });

            if (erroExistentes) {
                console.error('Erro ao buscar currículos existentes:', erroExistentes);
                return res.status(500).json({ erro: 'Erro ao validar currículos existentes.' });
            }

            const listaExistente = existentes || [];
            if (listaExistente.length >= LIMITE_CURRICULOS) {
                return res.status(400).json({
                    erro: `Você já cadastrou o limite máximo de ${LIMITE_CURRICULOS} currículos.`
                });
            }

            const titulo = String(
                req.body?.nome_curriculo || req.body?.titulo || ''
            ).trim();
            const tipo = String(req.body?.tipo || req.body?.area || 'Geral').trim();
            const resumoTexto = String(
                req.body?.resumo_profissional || req.body?.resumo || ''
            ).trim();
            const definirPadrao = Boolean(req.body?.padrao);

            if (!titulo) {
                return res.status(400).json({ erro: 'O título do currículo é obrigatório.' });
            }

            const arquivoPayload = interpretarArquivoPayload(req.body);
            let caminhoArquivo = String(req.body?.caminho_arquivo || '').trim();

            if (arquivoPayload) {
                const ext = path.extname(arquivoPayload.nomeOriginal || '').toLowerCase();
                if (!EXTENSOES_PERMITIDAS.has(ext)) {
                    return res.status(400).json({
                        erro: 'Formato inválido. Envie apenas arquivos PDF, DOC ou DOCX.'
                    });
                }

                if (arquivoPayload.buffer.length > TAMANHO_MAX_BYTES) {
                    return res.status(400).json({
                        erro: 'O arquivo excede o tamanho máximo de 5 MB.'
                    });
                }

                const nomeSeguro = `${idCandidato}_${Date.now()}${ext}`;
                try {
                    fs.mkdirSync(PASTA_UPLOADS, { recursive: true });
                    fs.writeFileSync(path.join(PASTA_UPLOADS, nomeSeguro), arquivoPayload.buffer);
                    caminhoArquivo = `uploads/curriculos/${nomeSeguro}`;
                } catch (errDisco) {
                    console.warn('Aviso ao gravar arquivo em disco; usando identificador de arquivo:', errDisco.message);
                    caminhoArquivo = `curriculos/${nomeSeguro}`;
                }
            }

            if (!caminhoArquivo) {
                return res.status(400).json({
                    erro: 'É obrigatório enviar um arquivo válido.'
                });
            }

            if (caminhoArquivo.length > 255) {
                return res.status(400).json({
                    erro: 'O caminho do arquivo excede o limite de 255 caracteres.'
                });
            }

            const tornarPadrao = definirPadrao || listaExistente.length === 0;

            if (tornarPadrao && listaExistente.length > 0) {
                for (const item of listaExistente) {
                    const metaAtual = extrairMetadadosResumo(item.resumo_profissional);
                    const resumoSemPadrao = comporResumoProfissional(
                        metaAtual.resumoLimpo,
                        metaAtual.tipo,
                        false
                    );

                    const { error: erroLimpar } = await db
                        .from('curriculo')
                        .update({ resumo_profissional: resumoSemPadrao })
                        .eq('id_curriculo', item.id_curriculo)
                        .eq('id_candidato', idCandidato);

                    if (erroLimpar) {
                        console.error('Erro ao atualizar currículo anterior:', erroLimpar);
                        return res.status(500).json({ erro: 'Erro ao atualizar currículo padrão anterior.' });
                    }
                }
            }

            const resumoFinal = comporResumoProfissional(resumoTexto, tipo, tornarPadrao);

            const { data: inserido, error: erroInsert } = await db
                .from('curriculo')
                .insert({
                    id_candidato: idCandidato,
                    nome_curriculo: titulo.slice(0, 150),
                    caminho_arquivo: caminhoArquivo,
                    resumo_profissional: resumoFinal
                })
                .select()
                .single();

            if (erroInsert) {
                console.error('Erro ao inserir currículo:', erroInsert);
                return res.status(500).json({
                    erro: erroInsert.message || 'Erro ao salvar currículo no banco de dados.'
                });
            }

            return res.status(201).json({
                curriculo: formatarCurriculo(inserido, tornarPadrao),
                mensagem: 'Currículo salvo com sucesso.'
            });
        } catch (err) {
            console.error('Erro interno em CurriculoController.criar:', err);
            return res.status(500).json({ erro: err.message || 'Erro interno no servidor.' });
        }
    },

    async definirPadrao(req, res) {
        try {
            const idCandidato = await resolverIdCandidato(req);
            if (!idCandidato) {
                return res.status(404).json({
                    erro: 'Perfil de candidato não encontrado para o usuário autenticado.'
                });
            }

            const idCurriculo = Number(req.params?.idCurriculo);
            if (!idCurriculo || Number.isNaN(idCurriculo)) {
                return res.status(400).json({ erro: 'ID de currículo inválido.' });
            }

            const db = obterDbClient();
            const { data: registros, error: erroBusca } = await db
                .from('curriculo')
                .select('*')
                .eq('id_candidato', idCandidato)
                .order('id_curriculo', { ascending: true });

            if (erroBusca) {
                console.error('Erro ao buscar currículos para definir padrão:', erroBusca);
                return res.status(500).json({ erro: 'Erro ao atualizar currículo padrão.' });
            }

            const lista = registros || [];
            const existeAlvo = lista.some((item) => Number(item.id_curriculo) === idCurriculo);
            if (!existeAlvo) {
                return res.status(404).json({ erro: 'Currículo não encontrado.' });
            }

            for (const item of lista) {
                const ehAlvo = Number(item.id_curriculo) === idCurriculo;
                const meta = extrairMetadadosResumo(item.resumo_profissional);
                const novoResumo = comporResumoProfissional(meta.resumoLimpo, meta.tipo, ehAlvo);

                const { error: erroUpdate } = await db
                    .from('curriculo')
                    .update({ resumo_profissional: novoResumo })
                    .eq('id_curriculo', item.id_curriculo)
                    .eq('id_candidato', idCandidato);

                if (erroUpdate) {
                    console.error('Erro ao atualizar currículo padrão:', erroUpdate);
                    return res.status(500).json({ erro: 'Erro ao definir currículo padrão.' });
                }
            }

            return res.status(200).json({
                id_curriculo: idCurriculo,
                mensagem: 'Currículo padrão atualizado com sucesso.'
            });
        } catch (err) {
            console.error('Erro interno em CurriculoController.definirPadrao:', err);
            return res.status(500).json({ erro: err.message || 'Erro interno no servidor.' });
        }
    },

    async remover(req, res) {
        try {
            const idCandidato = await resolverIdCandidato(req);
            if (!idCandidato) {
                return res.status(404).json({
                    erro: 'Perfil de candidato não encontrado para o usuário autenticado.'
                });
            }

            const idCurriculo = Number(req.params?.idCurriculo);
            if (!idCurriculo || Number.isNaN(idCurriculo)) {
                return res.status(400).json({ erro: 'ID de currículo inválido.' });
            }

            const db = obterDbClient();
            const { data: existente, error: erroBusca } = await db
                .from('curriculo')
                .select('*')
                .eq('id_curriculo', idCurriculo)
                .eq('id_candidato', idCandidato)
                .maybeSingle();

            if (erroBusca) {
                console.error('Erro ao buscar currículo para exclusão:', erroBusca);
                return res.status(500).json({ erro: 'Erro ao remover currículo.' });
            }

            if (!existente) {
                return res.status(404).json({ erro: 'Currículo não encontrado.' });
            }

            const eraPadrao = /\[PADRAO\]/i.test(String(existente.resumo_profissional || ''));

            const { error: erroDelete } = await db
                .from('curriculo')
                .delete()
                .eq('id_curriculo', idCurriculo)
                .eq('id_candidato', idCandidato);

            if (erroDelete) {
                console.error('Erro ao excluir currículo:', erroDelete);
                return res.status(500).json({ erro: 'Erro ao remover currículo.' });
            }

            if (existente.caminho_arquivo && String(existente.caminho_arquivo).startsWith('uploads/curriculos/')) {
                try {
                    const caminhoAbsoluto = path.resolve(
                        __dirname,
                        '../../',
                        String(existente.caminho_arquivo)
                    );
                    if (fs.existsSync(caminhoAbsoluto)) {
                        fs.unlinkSync(caminhoAbsoluto);
                    }
                } catch (errUnlink) {
                    console.warn('Aviso ao remover arquivo físico:', errUnlink.message);
                }
            }

            const { data: restantes } = await db
                .from('curriculo')
                .select('*')
                .eq('id_candidato', idCandidato)
                .order('id_curriculo', { ascending: true });

            if (eraPadrao && restantes && restantes.length > 0) {
                const primeiro = restantes[0];
                const meta = extrairMetadadosResumo(primeiro.resumo_profissional);
                const novoResumo = comporResumoProfissional(meta.resumoLimpo, meta.tipo, true);

                await db
                    .from('curriculo')
                    .update({ resumo_profissional: novoResumo })
                    .eq('id_curriculo', primeiro.id_curriculo)
                    .eq('id_candidato', idCandidato);
            }

            return res.status(200).json({
                id_curriculo: idCurriculo,
                mensagem: 'Currículo removido com sucesso.'
            });
        } catch (err) {
            console.error('Erro interno em CurriculoController.remover:', err);
            return res.status(500).json({ erro: err.message || 'Erro interno no servidor.' });
        }
    }
};

export default CurriculoController;