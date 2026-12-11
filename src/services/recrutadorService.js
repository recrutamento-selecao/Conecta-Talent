import crypto from "crypto";
import { supabase, supabaseAdmin } from "../config/supabase.js";
import EmpresaModel from "../models/empresaModel.js";
import UsuarioModel from "../models/usuarioModel.js";
import RecrutadorModel from "../models/recrutadorModel.js";

function gerarSenhaTemporaria() {
    const base = crypto.randomBytes(8).toString("base64url");
    return `Rec@${base}1aA`;
}

function formatarDataHoraBR(isoString) {
    if (!isoString) return "—";
    const data = new Date(isoString);
    if (Number.isNaN(data.getTime())) return "—";

    const dia = String(data.getDate()).padStart(2, "0");
    const mes = String(data.getMonth() + 1).padStart(2, "0");
    const ano = data.getFullYear();
    const hora = String(data.getHours()).padStart(2, "0");
    const min = String(data.getMinutes()).padStart(2, "0");

    return `${dia}/${mes}/${ano} às ${hora}:${min}`;
}

function formatarDataBR(isoString) {
    if (!isoString) return "—";
    const data = new Date(isoString);
    if (Number.isNaN(data.getTime())) return "—";

    const dia = String(data.getDate()).padStart(2, "0");
    const mes = String(data.getMonth() + 1).padStart(2, "0");
    const ano = data.getFullYear();

    return `${dia}/${mes}/${ano}`;
}

function gerarIniciais(nome) {
    const partes = String(nome || "")
        .trim()
        .split(/\s+/)
        .filter(Boolean);

    if (partes.length === 0) return "RC";
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

class RecrutadorService {
    static async cadastrar(idUsuarioEmpresa, dados) {
        const { nome, email, senha, cargo, status, permissoes } = dados;

        const empresa = await EmpresaModel.buscarPorUsuarioPerfilEmpresa(idUsuarioEmpresa);
        if (!empresa || !empresa.id_empresa) {
            throw new Error(
                "Empresa não encontrada para o usuário autenticado. Complete o cadastro da empresa primeiro."
            );
        }

        const nomeLimpo = String(nome || "").trim();
        const emailLimpo = String(email || "").trim().toLowerCase();
        const cargoLimpo = String(cargo || "").trim().slice(0, 100);
        const statusLimpo = status === "Inativo" ? "Inativo" : "Ativo";
        const ativo = statusLimpo === "Ativo";
        const senhaFinal =
            senha && String(senha).trim().length >= 6
                ? String(senha).trim()
                : gerarSenhaTemporaria();

        const permissoesNormalizadas = {
            gerenciar_vagas: Boolean(permissoes?.gerenciar_vagas),
            gerenciar_candidatos: Boolean(permissoes?.gerenciar_candidatos),
            processos_seletivos: Boolean(permissoes?.processos_seletivos),
            agenda: Boolean(permissoes?.agenda),
            relatorios: Boolean(permissoes?.relatorios),
            banco_talentos: Boolean(permissoes?.banco_talentos)
        };

        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
            email: emailLimpo,
            password: senhaFinal,
            email_confirm: true,
            user_metadata: {
                display_name: nomeLimpo,
                full_name: nomeLimpo,
                name: nomeLimpo,
                perfil: "recrutador",
                perfil_usuario: "Recrutador",
                tipo_conta: "recrutador",
                cargo: cargoLimpo,
                status: statusLimpo,
                id_empresa: empresa.id_empresa,
                permissoes: permissoesNormalizadas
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

            if (!ativo) {
                await supabaseAdmin
                    .from("usuario")
                    .update({ ativo: false })
                    .eq("id_usuario", idUsuarioRecrutador);
            }

            const recrutadorCriado = await RecrutadorModel.criar({
                cargo: cargoLimpo,
                id_usuario: idUsuarioRecrutador,
                id_empresa: empresa.id_empresa
            });

            await supabase.auth.resetPasswordForEmail(emailLimpo).catch(() => {});

            return {
                user: authData.user,
                usuario: {
                    ...(usuarioCriado || {}),
                    id_usuario: idUsuarioRecrutador,
                    perfil_usuario: "Recrutador",
                    ativo
                },
                recrutador: {
                    ...recrutadorCriado,
                    perfil: "recrutador",
                    perfil_usuario: "Recrutador",
                    nome: nomeLimpo,
                    email: emailLimpo,
                    status: statusLimpo,
                    permissoes: permissoesNormalizadas
                }
            };
        } catch (err) {
            await RecrutadorModel.excluir(idUsuarioRecrutador).catch(() => {});
            if (usuarioCriado) {
                await UsuarioModel.excluir(idUsuarioRecrutador).catch(() => {});
            }
            await supabaseAdmin.auth.admin.deleteUser(idUsuarioRecrutador).catch(() => {});
            throw new Error(`Erro ao cadastrar recrutador: ${err.message}`);
        }
    }

    static async listarDaEmpresa(idUsuarioEmpresa) {
        const empresa = await EmpresaModel.buscarPorUsuarioPerfilEmpresa(idUsuarioEmpresa);
        if (!empresa || !empresa.id_empresa) {
            throw new Error("Empresa não encontrada para o usuário autenticado.");
        }

        const registros = await RecrutadorModel.listarPorEmpresa(empresa.id_empresa);
        const nomeEmpresa = empresa.razao_social || "Empresa";

        const recrutadoresDetalhados = await Promise.all(
            registros.map(async (item) => {
                let authUser = null;
                if (item.id_usuario && supabaseAdmin) {
                    const { data } = await supabaseAdmin.auth.admin.getUserById(item.id_usuario);
                    authUser = data?.user || null;
                }

                const meta = authUser?.user_metadata || {};
                const nome =
                    meta.full_name ||
                    meta.display_name ||
                    meta.name ||
                    authUser?.email?.split("@")[0] ||
                    "Recrutador";

                const email = authUser?.email || "—";
                const ativoBanco = item.usuario?.ativo;
                const status =
                    ativoBanco === false || meta.status === "Inativo" ? "Inativo" : "Ativo";

                return {
                    id: item.id_recrutador,
                    id_recrutador: item.id_recrutador,
                    id_usuario: item.id_usuario,
                    id_empresa: item.id_empresa,
                    nome,
                    iniciais: gerarIniciais(nome),
                    cargo: item.cargo || meta.cargo || "Recrutador(a)",
                    email,
                    empresa: nomeEmpresa,
                    status,
                    ultimoAcesso: formatarDataHoraBR(authUser?.last_sign_in_at),
                    telefone: meta.telefone || "Não informado",
                    dataCadastro: formatarDataBR(
                        item.usuario?.data_registro || authUser?.created_at
                    ),
                    permissoes: {
                        gerenciar_vagas: Boolean(meta.permissoes?.gerenciar_vagas),
                        gerenciar_candidatos: Boolean(meta.permissoes?.gerenciar_candidatos),
                        processos_seletivos: Boolean(meta.permissoes?.processos_seletivos),
                        agenda: Boolean(meta.permissoes?.agenda),
                        relatorios: Boolean(meta.permissoes?.relatorios),
                        banco_talentos: Boolean(meta.permissoes?.banco_talentos)
                    }
                };
            })
        );

        return recrutadoresDetalhados;
    }

    static async excluirDaEmpresa(idUsuarioEmpresa, idUsuarioRecrutador) {
        const empresa = await EmpresaModel.buscarPorUsuarioPerfilEmpresa(idUsuarioEmpresa);
        if (!empresa || !empresa.id_empresa) {
            throw new Error("Empresa não encontrada para o usuário autenticado.");
        }

        const vinculo = await RecrutadorModel.buscarPorUsuarioEEmpresa(
            idUsuarioRecrutador,
            empresa.id_empresa
        );

        if (!vinculo) {
            throw new Error("Recrutador não encontrado ou não pertence à sua empresa.");
        }

        await RecrutadorModel.excluir(idUsuarioRecrutador);
        await UsuarioModel.excluir(idUsuarioRecrutador).catch(() => {});
        await supabaseAdmin.auth.admin.deleteUser(idUsuarioRecrutador).catch(() => {});

        return { mensagem: "Recrutador excluído com sucesso!" };
    }
}

export default RecrutadorService;