import { createClient } from "@supabase/supabase-js";
import { connAdmin } from "../config/database.js";

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_PUBLISHABLE_KEY
);

class AuthService {
    static async login(email, senha) {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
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
        const { email, senha, nome, cpf, telefone } = dados;

        const { data, error } = await supabase.auth.signUp({
            email,
            password: senha,
            options: {
                data: {
                    nome,
                    cpf,
                    telefone,
                    perfil: "candidato"
                }
            }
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

        const { data, error } = await supabase.auth.signUp({
            email,
            password: senha,
            options: {
                data: {
                    nomeEmpresa,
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