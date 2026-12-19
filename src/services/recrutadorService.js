import {validarPermissoes} from './permissaoService.js';
import PainelModel from '../models/painelModel.js';
import TelefoneModel from "../models/telefoneModel.js";
import { separarTelefone } from "../validators/telefoneValidator.js";
import { supabase, supabaseAdmin } from '../config/supabase.js';
import RecrutadorModel from '../models/recrutadorModel.js';
import UsuarioModel from '../models/usuarioModel.js';

function erroHttp(status, mensagem) {
    const erro = new Error(mensagem);
    erro.status = status;
    return erro;
}

class RecrutadorService {
    static async listar(idEmpresa) {
        const registros = await RecrutadorModel.listarPorEmpresa(idEmpresa);
        return Promise.all(registros.map(async registro => {
            const { data, error } = await supabaseAdmin.auth.admin.getUserById(registro.id_usuario);
            if (error) throw error;
            const usuario = data.user;
            return {
                ...registro,
                nome: usuario?.user_metadata?.nome || usuario?.user_metadata?.display_name || '',
                email: usuario?.email || '',
                telefone: (await TelefoneModel.listar(registro.id_usuario)).map(v => v.telefone ? `+${v.telefone.ddi} (${v.telefone.ddd}) ${String(v.telefone.numero).replace(/(\d{4})$/,'-$1')}` : '').filter(Boolean).join(', '),
                ativo: registro.usuario?.ativo === true,
                ultimoAcesso: usuario?.last_sign_in_at || null,
                dataCadastro: registro.usuario?.data_registro || null
            };
        }));
    }

    static async criar(idEmpresa, dados) {
        const permissoes = dados.permissoes === undefined ? null : validarPermissoes(dados.permissoes);
        const nome = String(dados?.nome || '').trim();
        const email = String(dados?.email || '').trim().toLowerCase();
        const cargo = String(dados?.cargo || '').trim();
        if (!nome || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !cargo || cargo.length > 100) {
            throw erroHttp(400, 'Informe nome, e-mail e cargo válidos.');
        }
        const telefone = dados.telefone ? separarTelefone(dados.telefone) : null;
        const { data, error } = await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
            redirectTo: `${(process.env.APP_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/$/, '')}/recrutador-acesso`,
            data: { nome, display_name: nome, perfil: 'recrutador' }
        });
        if (error || !data?.user?.id) throw erroHttp(400, 'Não foi possível convidar o recrutador.');
        const idUsuario = data.user.id;
        let perfilCriado = false;
        try {
            await UsuarioModel.criar(idUsuario, 'Recrutador');
            perfilCriado = true;
            if (telefone) await TelefoneModel.substituir(idUsuario, [telefone]);
            if (dados.status === 'Inativo') await UsuarioModel.desativarRecrutador(idUsuario);
            return await RecrutadorModel.criar({ cargo, id_usuario: idUsuario, id_empresa: idEmpresa, ...(permissoes ? {permissoes} : {}) });
        } catch (erro) {
            // O convite já pode ter sido enviado. Remover apenas a conta recém-criada.
            if (perfilCriado) { await TelefoneModel.substituir(idUsuario, []).catch(() => {}); await UsuarioModel.excluir(idUsuario).catch(() => {}); }
            await supabaseAdmin.auth.admin.deleteUser(idUsuario).catch(() => {});
            throw erroHttp(400, 'Não foi possível vincular o recrutador à empresa.');
        }
    }

    static async atualizar(idEmpresa, idRecrutador, dados) {
        const anterior = await RecrutadorModel.buscarPorEmpresa(idRecrutador, idEmpresa);
        if (!anterior) throw erroHttp(404, 'Recrutador não encontrado.');
        const permissoes = dados.permissoes === undefined ? null : validarPermissoes(dados.permissoes);
        const cargo = dados.cargo === undefined ? anterior.cargo : String(dados.cargo).trim();
        if (!cargo || cargo.length > 100) throw erroHttp(400, 'Informe um cargo válido.');
        if (dados.ativo !== undefined && typeof dados.ativo !== 'boolean') throw erroHttp(400, 'Status inválido.');
        const alteracoes = {};
        if (dados.nome !== undefined) {
            const nome = String(dados.nome).trim();
            if (!nome || nome.length > 150) throw erroHttp(400, 'Nome inválido.');
            alteracoes.user_metadata = { nome, display_name: nome };
        }
        if (dados.email !== undefined) {
            const email = String(dados.email).trim().toLowerCase();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw erroHttp(400, 'E-mail inválido.');
            alteracoes.email = email;
        }
        const telefone = dados.telefone === undefined ? null : dados.telefone ? [separarTelefone(dados.telefone)] : [];
        if (Object.keys(alteracoes).length) {
            const { error } = await supabaseAdmin.auth.admin.updateUserById(anterior.id_usuario, alteracoes);
            if (error) throw erroHttp(400, 'Não foi possível atualizar o usuário.');
        }
        if (telefone !== null) await TelefoneModel.substituir(anterior.id_usuario, telefone);
        if (dados.ativo !== undefined) await UsuarioModel.definirAtivoRecrutador(anterior.id_usuario, dados.ativo);
        await RecrutadorModel.atualizarCargo(idRecrutador, idEmpresa, cargo);
        if (permissoes) return PainelModel.salvarPermissoes(idRecrutador,idEmpresa,permissoes);
        return RecrutadorModel.buscarPorEmpresa(idRecrutador,idEmpresa);
    }

    static async reenviarAcesso(idEmpresa, idRecrutador) {
        const registro = await RecrutadorModel.buscarPorEmpresa(idRecrutador, idEmpresa);
        if (!registro) throw erroHttp(404, 'Recrutador não encontrado.');
        if (!registro.usuario?.ativo) throw erroHttp(400, 'Reative o recrutador antes de enviar o link.');
        const { data, error } = await supabaseAdmin.auth.admin.getUserById(registro.id_usuario);
        if (error || !data?.user?.email) throw erroHttp(400, 'Conta não localizada.');
        const redirectTo = `${(process.env.APP_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/$/, '')}/recrutador-acesso`;
        const resposta = await supabase.auth.resetPasswordForEmail(data.user.email, { redirectTo });
        if (resposta.error) throw erroHttp(400, 'Não foi possível enviar o link. Tente novamente mais tarde.');
    }

    static async desativar(idEmpresa, idRecrutador) {
        const registro = await RecrutadorModel.buscarPorEmpresa(idRecrutador, idEmpresa);
        if (!registro) throw erroHttp(404, 'Recrutador não encontrado.');
        return UsuarioModel.desativarRecrutador(registro.id_usuario);
    }
}

export default RecrutadorService;
