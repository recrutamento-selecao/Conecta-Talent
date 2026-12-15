import { supabaseAdmin } from '../config/supabase.js';
import VagaService from './vagaService.js';
import VagaModel from '../models/vagaModel.js';
import ProcessoModel from '../models/processoModel.js';
import PainelModel from '../models/painelModel.js';
import RecrutadorService from './recrutadorService.js';
import { permissoesUsuario } from './permissaoService.js';
export default class PainelService {
    static async dados(usuario,relatorio=false) {
        const ator=await VagaService.identificarAtor(usuario);
        const p=await permissoesUsuario(usuario);
        const vagas=relatorio || p.gerenciar_vagas ? await (ator.id_recrutador ? VagaModel.listarPorRecrutador(ator.id_recrutador) : VagaModel.listarPorEmpresa(ator.id_empresa)) : [];
        const candidaturas=relatorio || p.gerenciar_candidatos ? await ProcessoModel.listar(ator) : [];
        const recrutadores=ator.id_recrutador ? [] : await RecrutadorService.listar(ator.id_empresa);
        // Painel retorna apenas dados agregáveis, não contatos ou currículos de candidatos.
        return {vagas:vagas.map(({id_vaga,titulo_vaga,area,status_vaga,tipo_contrato,data_registro,data_abertura,data_encerramento,quantidade_vagas,id_recrutador,unidade})=>({id_vaga,titulo_vaga,area,status_vaga,tipo_contrato,data_registro,data_abertura,data_encerramento,quantidade_vagas,id_recrutador,unidade})), candidaturas:candidaturas.map(c=>({id_vaga:c.id_vaga,status_candidatura:c.status_candidatura,data_candidatura:c.data_candidatura,data_contratacao:c.data_contratacao,id_etapa:c.id_etapa,etapa:c.vaga?.etapa_processo?.find(e=>e.id_etapa===c.id_etapa)?.nome_etapa,entrevista:(p.agenda&&p.gerenciar_candidatos)?(c.entrevista||[]).map(e=>({inicio:e.inicio,status:e.status,candidato:c.candidato?.nome})):[]})),recrutadores:recrutadores.map(({id_recrutador,nome,email,cargo,ativo,dataCadastro,ultimoAcesso})=>({id_recrutador,nome,email,cargo,ativo,dataCadastro,ultimoAcesso})),permissoes:p};
    }
    static async talentos(usuario) {
        const ator=await VagaService.identificarAtor(usuario);
        const rows=await ProcessoModel.listar({id_empresa:ator.id_empresa,id_recrutador:null});
        const favoritos=new Set((await PainelModel.favoritos(ator.id_recrutador)).map(f=>f.id_candidato));
        const mapa=new Map();
        for(const c of rows) if(c.candidato && !mapa.has(c.id_candidato)) {
            const {id_usuario,...perfil}=c.candidato;
            mapa.set(c.id_candidato,{...perfil,curriculo:c.curriculo,vaga:{titulo_vaga:c.vaga?.titulo_vaga,area:c.vaga?.area,modalidade:c.vaga?.modalidade},favorito:favoritos.has(c.id_candidato)});
        }
        return Promise.all([...mapa.values()].map(async perfil => {
            const id = rows.find(c => c.id_candidato === perfil.id_candidato)?.candidato?.id_usuario;
            const {data} = id ? await supabaseAdmin.auth.admin.getUserById(id).catch(() => ({})) : {};
            return {...perfil, email: data?.user?.email || ''};
        }));
    }
    static async favoritar(usuario,id,ativo) {
        const ator=await VagaService.identificarAtor(usuario);
        if (!Number.isInteger(Number(id)) || Number(id)<1 || typeof ativo!=='boolean') throw Object.assign(new Error('Dados inválidos.'),{status:400});
        if (!(await this.talentos(usuario)).some(c=>c.id_candidato===Number(id))) throw Object.assign(new Error('Candidato fora do banco de talentos da empresa.'),{status:404});
        await PainelModel.favoritar(ator.id_recrutador,Number(id),ativo);
        return {favorito:ativo};
    }
}
