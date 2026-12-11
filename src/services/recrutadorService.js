import { connAdmin } from "../config/database.js";
import EmpresaModel from "../models/empresaModel.js";
import UsuarioModel from "../models/usuarioModel.js";
import RecrutadorModel from "../models/recrutadorModel.js";

class RecrutadorService {
    static async cadastrar(idUsuarioEmpresa, dados) {
        const { nome, email, senha, cargo, status, permissoes } = dados;

        const empresa = await EmpresaModel.buscarPorUsuarioPerfilEmpresa(idUsuarioEmpresa);
        if (!empresa || !empresa.id_empresa) {
            throw new Error("Empresa não encontrada para o usuário autenticado. Complete o cadastro da empresa primeiro.");
        }

        const nomeLimpo = nome.trim();
        const emailLimpo = email.trim().toLowerCase();
        const cargoLimpo = cargo.trim();

        const { data: authData, error: authError } = await connAdmin.auth.admin.createUser({
            email: emailLimpo,
            password: senha,
            email_confirm: true,
            user_metadata: {
                display_name: nomeLimpo,
                full_name: nomeLimpo,
                name: nomeLimpo,
                perfil: "recrutador",
                cargo: cargoLimpo,
                status: status || "Ativo",
                id_empresa: empresa.id_empresa,
                permissoes: permissoes || {}
            }
        });

        if (authError) {
            throw new Error(authError.message);
        }

        const idUsuarioRecrutador = authData?.user?.id;
        if (!idUsuarioRecrutador) {
            throw new Error("Não foi possível obter o ID do recrutador no Supabase Auth.");
        }

        let usuarioCriado = null;

        try {
            usuarioCriado = await UsuarioModel.criar(idUsuarioRecrutador, "Recrutador");

            const recrutadorCriado = await RecrutadorModel.criar({
                cargo: cargoLimpo,
                id_usuario: idUsuarioRecrutador,
                id_empresa: empresa.id_empresa
            });

            return {
                user: authData.user,
                usuario: usuarioCriado,
                recrutador: recrutadorCriado
            };
        } catch (err) {
            if (usuarioCriado) {
                await UsuarioModel.excluir(idUsuarioRecrutador).catch(() => {});
            }
            await connAdmin.auth.admin.deleteUser(idUsuarioRecrutador).catch(() => {});
            throw new Error(`Erro ao cadastrar recrutador: ${err.message}`);
        }
    }

    static async listarDaEmpresa(idUsuarioEmpresa) {
        const empresa = await EmpresaModel.buscarPorUsuarioPerfilEmpresa(idUsuarioEmpresa);
        if (!empresa || !empresa.id_empresa) {
            throw new Error("Empresa não encontrada para o usuário autenticado.");
        }

        return await RecrutadorModel.listarPorEmpresa(empresa.id_empresa);
    }
}

export default RecrutadorService;