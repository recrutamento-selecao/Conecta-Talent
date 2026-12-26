import { supabaseAdmin } from '../config/supabase.js';
import CandidatoModel from '../models/candidatoModel.js';
import EnderecoModel from '../models/enderecoModel.js';
import TelefoneModel from '../models/telefoneModel.js';

function limparDigitos(valor) {
    return String(valor || '').replace(/\D/g, '');
}

function quebrarTelefone(valor, tipo) {
    const digitos = limparDigitos(valor);
    if (digitos.length < 10) return null;
    const semDdi = digitos.length > 11 && digitos.startsWith('55') ? digitos.slice(2) : digitos;
    if (semDdi.length < 10) return null;
    return {
        ddi: '55',
        ddd: semDdi.slice(0, 2),
        numero: semDdi.slice(2, 11),
        tipo_telefone: tipo // ex.: 'Celular' ou 'Residencial'
    };
}

function paraDataIso(valor) {
    if (!valor) return null;
    const s = String(valor).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (m) return `${m[3]}-${m[2]}-${m[1]}`;
    return null;
}

class CandidatoService {
    static async obterPerfil(clienteAutenticado, usuario) {
        const email = usuario?.email || '';
        const candidatoBase = await CandidatoModel.buscarPorIdUsuario(usuario.id);

        if (!candidatoBase) {
            return { perfil: null, email, endereco: null };
        }

        const idCandidato = candidatoBase.id_candidato;

        const [
            endereco,
            telefones,
            formacoes,
            experiencias,
            certificados,
            idiomas,
            habilidades,
            diversidade
        ] = await Promise.all([
            candidatoBase.id_endereco ? EnderecoModel.buscarPorId(candidatoBase.id_endereco) : null,
            TelefoneModel.listar(usuario.id).catch(() => []),
            supabaseAdmin.from('formacao').select('*').eq('id_candidato', idCandidato),
            supabaseAdmin.from('experiencia_profissional').select('*').eq('id_candidato', idCandidato),
            supabaseAdmin.from('certificado').select('*').eq('id_candidato', idCandidato),
            supabaseAdmin.from('idioma').select('*').eq('id_candidato', idCandidato),
            supabaseAdmin.from('habilidade').select('*').eq('id_candidato', idCandidato),
            supabaseAdmin.from('diversidade').select('*').eq('id_candidato', idCandidato).maybeSingle()
        ]);

        return {
            perfil: {
                ...candidatoBase,
                email,
                endereco: endereco || null,
                telefones: telefones || [],
                formacoes: formacoes.data || [],
                experiencias: experiencias.data || [],
                certificados: certificados.data || [],
                idiomas: idiomas.data || [],
                habilidades: habilidades.data || [],
                diversidade: diversidade.data || null
            },
            email,
            endereco: endereco || null
        };
    }

    static async salvarPerfil(clienteAutenticado, usuario, payload) {
        const idUsuario = usuario.id;
        const dp = payload?.dadosPessoais || {};
        const end = payload?.endereco || dp;

        const candidatoAtual = await CandidatoModel.buscarPorIdUsuario(idUsuario);
        if (!candidatoAtual) {
            throw new Error('Candidato não encontrado para este usuário.');
        }

        // 1. Endereço
        let idEndereco = candidatoAtual.id_endereco;
        const temEndereco = end.cep && end.logradouro && end.cidade && end.estado;
        if (temEndereco) {
            const dadosEndereco = {
                cep: limparDigitos(end.cep),
                logradouro: end.logradouro,
                numero: end.numero || 'S/N',
                complemento: end.complemento || null,
                bairro: end.bairro || '',
                cidade: end.cidade,
                estado: end.estado
            };
            if (idEndereco) {
                await EnderecoModel.atualizar(idEndereco, dadosEndereco);
            } else {
                const novoEnd = await EnderecoModel.criar(dadosEndereco);
                idEndereco = novoEnd.id_endereco;
            }
        }

        // 2. Candidato (dados pessoais + novas colunas)
        const camposCandidato = {
            id_endereco: idEndereco,
            nome: dp.nome || candidatoAtual.nome,
            cpf: dp.cpf ? dp.cpf : candidatoAtual.cpf,
            data_nascimento: paraDataIso(dp.nascimentoIso || dp.nascimento) || candidatoAtual.data_nascimento,
            genero: dp.genero || null,
            estado_civil: dp.estadoCivil || dp.estado_civil || null,
            rg: dp.rg || null,
            foto_url: dp.fotoUrl || dp.foto_url || null,
            linkedin: dp.linkedin || null,
            url_portfolio: dp.portfolio || dp.url_portfolio || null
        };

        const { data: candidatoAtualizado, error: errCand } = await supabaseAdmin
            .from('candidato')
            .update(camposCandidato)
            .eq('id_usuario', idUsuario)
            .select()
            .single();

        if (errCand) throw errCand;

        const idCandidato = candidatoAtualizado.id_candidato;

        // 3. Telefones (usando usuario_telefone via TelefoneModel)
        const telefonesParaSalvar = [
            quebrarTelefone(dp.celular, 'Celular'),
            quebrarTelefone(dp.telefone, 'Fixo')
        ].filter(Boolean);

        if (telefonesParaSalvar.length > 0) {
            await TelefoneModel.substituir(idUsuario, telefonesParaSalvar);
        }

        // 4. Formações (substitui todas do candidato)
        await supabaseAdmin.from('formacao').delete().eq('id_candidato', idCandidato);
        const formacoes = (payload?.formacoes || [])
            .filter(f => f.curso && f.instituicao)
            .map(f => ({
                id_candidato: idCandidato,
                curso: f.curso,
                nivel: f.nivel || 'Graduação',
                instituicao: f.instituicao,
                status_formacao: ['Em andamento', 'Concluído', 'Trancado'].includes(f.status_formacao || f.status)
                    ? (f.status_formacao || f.status)
                    : 'Em andamento',
                data_inicio: paraDataIso(f.data_inicio || f.inicio),
                data_fim: paraDataIso(f.data_fim || f.fim),
                descricao_formacao: f.descricao_formacao || f.descricao || ''
            }))
            .filter(f => f.data_inicio);

        if (formacoes.length > 0) {
            const { error } = await supabaseAdmin.from('formacao').insert(formacoes);
            if (error) throw error;
        }

        // 5. Experiências profissionais
        await supabaseAdmin.from('experiencia_profissional').delete().eq('id_candidato', idCandidato);
        const experiencias = (payload?.experiencias || [])
            .filter(e => e.cargo && e.empresa)
            .map(e => ({
                id_candidato: idCandidato,
                cargo: e.cargo,
                empresa: e.empresa,
                data_inicio: paraDataIso(e.data_inicio || e.inicio),
                data_fim: e.emprego_atual || e.atual ? null : paraDataIso(e.data_fim || e.fim),
                emprego_atual: Boolean(e.emprego_atual || e.atual),
                descricao_experiencia: e.descricao_experiencia || e.descricao || null
            }))
            .filter(e => e.data_inicio);

        if (experiencias.length > 0) {
            const { error } = await supabaseAdmin.from('experiencia_profissional').insert(experiencias);
            if (error) throw error;
        }

        // 6. Cursos / Certificados
        await supabaseAdmin.from('certificado').delete().eq('id_candidato', idCandidato);
        const certificados = (payload?.cursos || payload?.certificados || [])
            .filter(c => (c.nome_certificado || c.nome) && c.instituicao)
            .map(c => ({
                id_candidato: idCandidato,
                nome_certificado: c.nome_certificado || c.nome,
                instituicao: c.instituicao,
                tipo: c.tipo || null,
                data_inicio: paraDataIso(c.data_inicio || c.inicio),
                data_fim: paraDataIso(c.data_fim || c.fim),
                data_emissao: paraDataIso(c.data_emissao) || paraDataIso(c.data_fim || c.fim) || paraDataIso(c.data_inicio || c.inicio),
                codigo_validacao: c.codigo_validacao || null,
                url_validacao: c.url_validacao || null
            }));

        if (certificados.length > 0) {
            const { error } = await supabaseAdmin.from('certificado').insert(certificados);
            if (error) throw error;
        }

        // 7. Idiomas
        await supabaseAdmin.from('idioma').delete().eq('id_candidato', idCandidato);
        const idiomas = (payload?.idiomas || [])
            .filter(i => i.nome && i.proficiencia)
            .map(i => ({
                id_candidato: idCandidato,
                nome: i.nome,
                proficiencia: i.proficiencia
            }));

        if (idiomas.length > 0) {
            const { error } = await supabaseAdmin.from('idioma').insert(idiomas);
            if (error) throw error;
        }

        // 8. Habilidades (sem nível)
        await supabaseAdmin.from('habilidade').delete().eq('id_candidato', idCandidato);
        const habilidades = (payload?.habilidades || [])
            .map(h => (typeof h === 'string' ? h : (h.nome_habilidade || h.nome || '')))
            .map(nome => nome.trim())
            .filter(Boolean)
            .map(nome_habilidade => ({
                id_candidato: idCandidato,
                nome_habilidade
            }));

        if (habilidades.length > 0) {
            const { error } = await supabaseAdmin.from('habilidade').insert(habilidades);
            if (error) throw error;
        }

        // 9. Diversidade (upsert 1:1 por id_candidato)
        const div = payload?.diversidade;
        if (div && Object.keys(div).length > 0) {
            const { error } = await supabaseAdmin
                .from('diversidade')
                .upsert({
                    id_candidato: idCandidato,
                    raca_cor: div.raca_cor || div.racaCor || null,
                    identidade_genero: div.identidade_genero || div.identidadeGenero || null,
                    pcd: div.pcd || null,
                    faixa_etaria: div.faixa_etaria || div.faixaEtaria || null,
                    orientacao_sexual: div.orientacao_sexual || div.orientacaoSexual || null,
                    pronomes: div.pronomes || null,
                    acessibilidade: div.acessibilidade || null
                }, { onConflict: 'id_candidato' });
            if (error) throw error;
        }

        return this.obterPerfil(clienteAutenticado, usuario);
    }
}

export default CandidatoService;