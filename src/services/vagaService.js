import VagaModel from '../models/vagaModel.js';
import RecrutadorModel from '../models/recrutadorModel.js';
import EmpresaModel from '../models/empresaModel.js';
import UnidadeModel from '../models/unidadeModel.js';

function erroHttp(status, mensagem) {
    const erro = new Error(mensagem);
    erro.status = status;
    return erro;
}

function inteiroPositivo(valor) {
    return Number.isInteger(Number(valor)) && Number(valor) > 0;
}

function dataValida(valor) {
    if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
    const data = new Date(valor + 'T00:00:00Z');
    return Number.isFinite(data.getTime()) && data.toISOString().slice(0, 10) === valor;
}

class VagaService {
    static async identificarRecrutador(idUsuario) {
        const recrutador = await RecrutadorModel.buscarPorUsuario(idUsuario);
        if (!recrutador) throw erroHttp(403, 'Recrutador não vinculado.');
        return recrutador;
    }

    static async validar(dados, recrutador) {
        const campos = ['titulo_vaga', 'descricao', 'tipo_contrato', 'modalidade', 'carga_horaria',
            'requisito', 'data_abertura', 'data_encerramento', 'quantidade_vagas', 'remuneracao',
            'status_vaga', 'id_unidade', 'area', 'localizacao', 'responsabilidades', 'diferenciais'];
        const vaga = Object.fromEntries(campos.filter(campo => dados[campo] !== undefined)
            .map(campo => [campo, dados[campo]]));
        for (const campo of ['titulo_vaga', 'descricao', 'tipo_contrato', 'requisito']) {
            if (typeof vaga[campo] !== 'string' || !vaga[campo].trim()) {
                throw erroHttp(400, 'Preencha os dados obrigatórios da vaga.');
            }
            vaga[campo] = vaga[campo].trim();
        }
        if (vaga.titulo_vaga.length > 150 || vaga.tipo_contrato.length > 50) {
            throw erroHttp(400, 'Título ou tipo de contrato excede o tamanho permitido.');
        }
        if (vaga.modalidade === 'Híbrido') vaga.modalidade = 'Hibrido';
        if (!['Presencial', 'Hibrido', 'Remoto', 'Trabalho externo'].includes(vaga.modalidade)) {
            throw erroHttp(400, 'Modalidade inválida.');
        }
        if (!dataValida(vaga.data_abertura) || !dataValida(vaga.data_encerramento)
            || vaga.data_encerramento <= vaga.data_abertura) {
            throw erroHttp(400, 'Datas de abertura e encerramento inválidas.');
        }
        for (const campo of ['quantidade_vagas', 'id_unidade', 'carga_horaria']) {
            if (!inteiroPositivo(vaga[campo])) throw erroHttp(400, 'Informe quantidade, unidade e carga horária válidas.');
            vaga[campo] = Number(vaga[campo]);
        }
        if (vaga.remuneracao === null || vaga.remuneracao === '' || vaga.remuneracao === undefined
            || !Number.isFinite(Number(vaga.remuneracao)) || Number(vaga.remuneracao) < 0) {
            throw erroHttp(400, 'Remuneração inválida.');
        }
        vaga.remuneracao = Number(vaga.remuneracao);
        const statusLegados = { Aberta: 'Ativa', Encerrada: 'Concluída' };
        vaga.status_vaga = statusLegados[vaga.status_vaga] || vaga.status_vaga;
        if (!['Ativa', 'Agendada', 'Pausada', 'Concluída', 'Rascunho'].includes(vaga.status_vaga)) {
            throw erroHttp(400, 'Status da vaga inválido.');
        }
        const unidade = await UnidadeModel.buscarPorId(vaga.id_unidade);
        if (!unidade || Number(unidade.id_empresa) !== Number(recrutador.id_empresa)) {
            throw erroHttp(403, 'A unidade não pertence à empresa do recrutador.');
        }
        return vaga;
    }

    static async listarPublicas() {
        const hoje = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo',
            year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
        return VagaModel.listarPublicas(hoje);
    }

    static async listarEmpresa(idUsuario) {
        const empresa = await EmpresaModel.buscarPorUsuarioPerfilEmpresa(idUsuario);
        if (!empresa) throw erroHttp(403, 'Empresa não identificada.');
        return VagaModel.listarPorEmpresa(empresa.id_empresa);
    }

    static async listarMinhas(recrutador) {
        return VagaModel.listarPorRecrutador(recrutador.id_recrutador);
    }

    static async listarUnidades(recrutador) {
        const unidades = await UnidadeModel.listarComEndereco(recrutador.id_empresa);
        return unidades.map(({ id_unidade, nome_fantasia, tipo_estabelecimento, endereco }) => ({ id_unidade, nome_fantasia, tipo_estabelecimento, endereco: { cidade: endereco?.cidade, estado: endereco?.estado } }));
    }

    static validarEtapas(etapas) {
        if (!Array.isArray(etapas) || etapas.length > 50) throw erroHttp(400, 'Etapas inválidas.');
        return etapas.map(e => {
            if (typeof e?.nome !== 'string' || !e.nome.trim() || e.nome.length > 100) throw erroHttp(400, 'Nome da etapa inválido.');
            const perguntas = e.perguntas || [];
            if (!Array.isArray(perguntas) || perguntas.length > 100) throw erroHttp(400, 'Perguntas inválidas.');
            return { nome: e.nome.trim(), perguntas: perguntas.map(p => {
                if (typeof p?.enunciado !== 'string' || !p.enunciado.trim() || p.enunciado.length > 4000) throw erroHttp(400, 'Preencha o enunciado das perguntas.');
                const alternativas = Array.isArray(p.alternativas) ? p.alternativas.map(a => String(a).trim()).filter(Boolean) : [];
                if (p.tipo !== 'dissertativa' && alternativas.length < 2) throw erroHttp(400, 'Informe pelo menos duas alternativas.');
                return { enunciado: p.enunciado.trim(), tipo: p.tipo || 'dissertativa', obrigatoria: Boolean(p.obrigatoria), alternativas };
            }) };
        });
    }
    static async identificarAtor(usuario) {
        if (usuario.perfil_usuario === 'Recrutador') return this.identificarRecrutador(usuario.id);
        const empresa = await EmpresaModel.buscarPorUsuarioPerfilEmpresa(usuario.id);
        if (!empresa) throw erroHttp(403, 'Empresa não identificada.');
        return { id_empresa: empresa.id_empresa, id_recrutador: null };
    }
    static async buscar(ator, idVaga) {
        if (!inteiroPositivo(idVaga)) throw erroHttp(400, 'ID da vaga inválido.');
        const vaga = await VagaModel.buscarPorEmpresa(idVaga, ator.id_empresa);
        if (!vaga || (ator.id_recrutador != null && vaga.id_recrutador !== ator.id_recrutador)) throw erroHttp(404, 'Vaga não encontrada.');
        return vaga;
    }
    static async criar(ator, dados) {
        if (!ator.id_recrutador) throw erroHttp(403, 'A criação é exclusiva do recrutador.');
        if (dados.data_abertura < new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date())) throw erroHttp(400, 'A abertura deve ser a partir de hoje.');
        return VagaModel.salvarTransacao(null, ator, await this.validar(dados, ator), this.validarEtapas(dados.etapas || []));
    }
    static async duplicar(ator, idVaga) {
        const anterior = await this.buscar(ator, idVaga);
        const dono = { id_empresa: ator.id_empresa, id_recrutador: anterior.id_recrutador };
        const etapas = (anterior.etapa_processo || []).sort((a, b) => a.ordem_etapa - b.ordem_etapa).map(e => ({ nome: e.nome_etapa, perguntas: e.perguntas || [] }));
        const dados = { ...anterior, titulo_vaga: anterior.titulo_vaga.slice(0, 140) + ' (Cópia)', status_vaga: 'Rascunho' };
        return VagaModel.salvarTransacao(null, dono, await this.validar(dados, dono), this.validarEtapas(etapas));
    }
    static async atualizar(ator, idVaga, dados) {
        const anterior = await this.buscar(ator, idVaga);
        const vaga = await this.validar({ ...anterior, ...dados }, ator);
        if (vaga.data_abertura !== anterior.data_abertura && vaga.data_abertura < new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date())) throw erroHttp(400, 'A abertura deve ser a partir de hoje.');
        let etapas = dados.etapas === undefined ? null : this.validarEtapas(dados.etapas);
        if (etapas !== null) {
            const existentes = this.validarEtapas([...(anterior.etapa_processo || [])].sort((a, b) => a.ordem_etapa - b.ordem_etapa).map(e => ({ nome: e.nome_etapa, perguntas: e.perguntas || [] })));
            if (JSON.stringify(etapas) === JSON.stringify(existentes)) etapas = null;
        }
        return VagaModel.salvarTransacao(Number(idVaga), ator, vaga, etapas);
    }
    static async excluir(ator, idVaga) {
        await this.buscar(ator, idVaga);
        if (!await VagaModel.excluirTransacao(Number(idVaga), ator)) throw erroHttp(404, 'Vaga não encontrada.');
    }
}
export default VagaService;