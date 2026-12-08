import { createClient } from "@supabase/supabase-js";
import { connAdmin } from "../config/database.js";
import UsuarioModel from "../models/usuarioModel.js";
import CandidatoModel from "../models/candidatoModel.js";
import EnderecoModel from "../models/enderecoModel.js";

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_KEY
);

function formatarCPF(cpf) {
    const digitos = String(cpf || "").replace(/\D/g, "");
    if (digitos.length === 11) {
        return digitos.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
    }
    return String(cpf || "").trim().slice(0, 14);
}

function formatarCEP(cep) {
    const digitos = String(cep || "").replace(/\D/g, "");
    if (digitos.length === 8) {
        return digitos.replace(/(\d{5})(\d{3})/, "$1-$2");
    }
    return String(cep || "").trim().slice(0, 9);
}

class AuthService {
    static async login(email, senha) {
        const { data, error } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password: senha
        });

        if (error) {
            throw new Error(error.message);
        }

        return {
            token: data.session?.access_token || null,
            session: data.session,
            user: data.user
        };
    }

    static async loginOAuth(provider, redirectTo) {
        const { data, error } = await supabase.auth.signInWithOAuth({
            provider,
            options: {
                redirectTo,
                scopes: provider === "azure" ? "email profile openid" : undefined
            }
        });

        if (error) {
            throw new Error(error.message);
        }

        return {
            url: data.url
        };
    }

    static async cadastrarCandidato(dados) {
        const {
            nome,
            email,
            senha,
            cpf,
            telefone,
            data_nascimento,
            linkedin,
            url_portfolio,
            endereco
        } = dados;

        const nomeExibicao = String(nome || "").trim();

        const { data, error } = await supabase.auth.signUp({
            email: email.trim(),
            password: senha,
            options: {
                data: {
                    name: nomeExibicao,
                    full_name: nomeExibicao,
                    display_name: nomeExibicao,
                    nome: nomeExibicao,
                    perfil: "candidato"
                }
            }
        });

        if (error) {
            throw new Error(error.message);
        }

        const idUsuario = data?.user?.id;
        if (!idUsuario) {
            throw new Error("Não foi possível obter o ID do usuário no Supabase Auth.");
        }

        let usuarioCriado = null;
        let enderecoCriado = null;

        try {
            if (nomeExibicao) {
                await connAdmin.auth.admin.updateUserById(idUsuario, {
                    user_metadata: {
                        name: nomeExibicao,
                        full_name: nomeExibicao,
                        display_name: nomeExibicao,
                        nome: nomeExibicao,
                        perfil: "candidato"
                    }
                });
            }

            usuarioCriado = await UsuarioModel.criar(idUsuario, "Candidato");

            enderecoCriado = await EnderecoModel.criar({
                logradouro: endereco.logradouro.trim().slice(0, 150),
                numero: endereco.numero.trim().slice(0, 10),
                complemento: endereco.complemento?.trim()?.slice(0, 100) || null,
                bairro: endereco.bairro.trim().slice(0, 100),
                cidade: endereco.cidade.trim().slice(0, 100),
                estado: endereco.estado.trim().toUpperCase().slice(0, 2),
                cep: formatarCEP(endereco.cep)
            });

            const candidatoCriado = await CandidatoModel.criar({
                id_usuario: idUsuario,
                id_endereco: enderecoCriado.id_endereco,
                nome: nomeExibicao.slice(0, 150),
                cpf: formatarCPF(cpf),
                telefone: telefone.trim().slice(0, 20),
                data_nascimento,
                linkedin: linkedin?.trim()?.slice(0, 255) || null,
                url_portfolio: url_portfolio?.trim()?.slice(0, 255) || null
            });

            return {
                token: data.session?.access_token || null,
                session: data.session,
                user: data.user,
                usuario: usuarioCriado,
                candidato: candidatoCriado,
                endereco: enderecoCriado
            };
        } catch (err) {
            if (enderecoCriado?.id_endereco) {
                await EnderecoModel.excluir(enderecoCriado.id_endereco).catch(() => {});
            }
            if (usuarioCriado) {
                await UsuarioModel.excluir(idUsuario).catch(() => {});
            }
            await connAdmin.auth.admin.deleteUser(idUsuario).catch(() => {});
            throw new Error(`Erro ao salvar perfil do candidato: ${err.message}`);
        }
    }

    static async cadastrarEmpresa(dados) {
        const {
            email,
            senha,
            nomeEmpresa,
            cnpj,
            telefone,
            nomeFantasia,
            porte,
            tipo,
            endereco,
            cep,
            estado,
            cidade
        } = dados;

        const nomeExibicao = String(nomeEmpresa || "").trim();
        console.log("[cadastrarEmpresa] nomeEmpresa recebido:", nomeExibicao);

        const { data, error } = await supabase.auth.signUp({
            email: email.trim(),
            password: senha,
            options: {
                data: {
                    name: nomeExibicao,
                    full_name: nomeExibicao,
                    display_name: nomeExibicao,
                    nomeEmpresa: nomeExibicao,
                    cnpj,
                    telefone,
                    nomeFantasia,
                    porte,
                    tipo,
                    endereco,
                    cep,
                    estado,
                    cidade,
                    perfil: "empresa"
                }
            }
        });

        if (error) {
            throw new Error(error.message);
        }

        if (data?.user?.id) {
            if (nomeExibicao) {
                const { error: updateError } = await connAdmin.auth.admin.updateUserById(
                    data.user.id,
                    {
                        user_metadata: {
                            name: nomeExibicao,
                            full_name: nomeExibicao,
                            display_name: nomeExibicao,
                            nomeEmpresa: nomeExibicao,
                            cnpj,
                            telefone,
                            nomeFantasia,
                            porte,
                            tipo,
                            endereco,
                            cep,
                            estado,
                            cidade,
                            perfil: "empresa"
                        }
                    }
                );

                if (updateError) {
                    console.error("[cadastrarEmpresa] Erro no updateUserById:", updateError.message);
                }
            }

            await connAdmin.from("usuario").upsert({
                id_usuario: data.user.id,
                perfil_usuario: "Empresa"
            });
        }

        return {
            token: data.session?.access_token || null,
            session: data.session,
            user: data.user
        };
    }

    static async atualizarDadosEmpresa(usuario, dadosComplementares) {
        const { data, error } = await supabase.auth.updateUser({
            data: {
                ...usuario.user_metadata,
                ...dadosComplementares,
                perfil: "empresa"
            }
        });

        if (error) {
            throw new Error(error.message);
        }

        return {
            user: data.user
        };
    }

    static async buscarPorIdUsuario(idUsuario) {
        const { data, error } = await connAdmin
            .from("usuario")
            .select("*")
            .eq("id_usuario", idUsuario)
            .maybeSingle();

        if (error) {
            throw error;
        }

        return data;
    }
}

export default AuthService;