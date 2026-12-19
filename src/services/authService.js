import { confirmarEAtualizarSenha } from "./senhaService.js";
import EmpresaService from "./empresaService.js";
import TelefoneModel from "../models/telefoneModel.js";
import { separarTelefone as validarTelefoneCadastro } from "../validators/telefoneValidator.js";
import { validarCNPJ, normalizarCNPJ, mascararCNPJ } from "../view/utils/cnpj.js";
import { supabase, supabaseAdmin, criarClientePublico } from "../config/supabase.js";
import UsuarioModel from "../models/usuarioModel.js";
import CandidatoModel from "../models/candidatoModel.js";
import EnderecoModel from "../models/enderecoModel.js";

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

/*function separarTelefone(dados) {
    if (dados && typeof dados.telefone === "object" && dados.telefone !== null) {
        return {
            ddi: String(dados.telefone.ddi || "55").replace(/\D/g, "").slice(0, 5) || "55",
            ddd: String(dados.telefone.ddd || "").replace(/\D/g, "").slice(0, 5),
            numero: String(dados.telefone.numero || "").replace(/\D/g, "").slice(0, 20),
            tipo_telefone: String(dados.telefone.tipo_telefone || dados.tipo_telefone || "Celular").trim().slice(0, 30)
        };
    }

    const ddiInformado = String(dados?.ddi || "").replace(/\D/g, "").slice(0, 5);
    const dddInformado = String(dados?.ddd || "").replace(/\D/g, "").slice(0, 5);
    const numeroInformado = String(dados?.numero || "").replace(/\D/g, "").slice(0, 20);

    if (dddInformado && numeroInformado) {
        return {
            ddi: ddiInformado || "55",
            ddd: dddInformado,
            numero: numeroInformado,
            tipo_telefone: String(dados?.tipo_telefone || "Celular").trim().slice(0, 30)
        };
    }

    let digitos = String(dados?.telefone || "").replace(/\D/g, "");
    let ddi = ddiInformado || "55";

    if (!ddiInformado && digitos.length > 11 && digitos.startsWith("55")) {
        ddi = "55";
        digitos = digitos.slice(2);
    }

    const ddd = dddInformado || digitos.slice(0, 2);
    const numero = numeroInformado || digitos.slice(ddd.length);

    return {
        ddi,
        ddd,
        numero,
        tipo_telefone: String(dados?.tipo_telefone || "Celular").trim().slice(0, 30)
    };
}*/

class AuthService {
    static async login(email, senha) {
        const { data, error } = await criarClientePublico().auth.signInWithPassword({
            email: String(email || "").trim(),
            password: senha
        });

        if (error) {
            throw new Error(error.message);
        }

        const usuarioAuth = data.user;

        const dadosUsuarioBanco = usuarioAuth?.id
            ? await UsuarioModel.buscarPorId(usuarioAuth.id)
            : null;

        if (!dadosUsuarioBanco || dadosUsuarioBanco.ativo !== true) {
            throw new Error("Perfil inexistente ou inativo.");
        }
        const perfilFinal = dadosUsuarioBanco.perfil_usuario;

        const usuarioCompleto = {
            ...usuarioAuth,
            perfil: perfilFinal,
            perfil_usuario: perfilFinal
        };

        return {
            token: data.session?.access_token || null,
            session: data.session,
            user: usuarioCompleto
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
            data_nascimento,
            linkedin,
            url_portfolio,
            endereco
        } = dados;

        const nomeExibicao = String(nome || "").trim();
        const telefoneValidado = validarTelefoneCadastro(dados.telefone, dados.tipo_telefone);
        /*const telefonePartes = separarTelefone(dados);

        if (!telefonePartes.ddd || !telefonePartes.numero) {
            throw new Error("DDD e número de telefone são obrigatórios.");
        }*/

        const { data, error } = await criarClientePublico().auth.signUp({
            email: String(email || "").trim(),
            password: senha,
            options: {
                emailRedirectTo: (process.env.APP_URL || `http://localhost:${process.env.PORT||3000}`).replace(/\/$/,'')+'/cadastro-confirmado',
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

        if (Array.isArray(data?.user?.identities) && !data.user.identities.length) throw new Error("Não foi possível cadastrar esta conta.");
        const idUsuario = data?.user?.id;
        if (!idUsuario) {
            throw new Error("Não foi possível obter o ID do usuário no Supabase Auth.");
        }

        let usuarioCriado = null;
        let enderecoCriado = null;
        //let telefoneCriado = null;
        //let vinculoTelefoneCriado = false;

        try {
            if (nomeExibicao) {
                await supabaseAdmin.auth.admin.updateUserById(idUsuario, {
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
            await TelefoneModel.substituir(idUsuario, [telefoneValidado]);

            /*const { data: telData, error: telError } = await supabaseAdmin
                .from("telefone")
                .insert({
                    ddi: telefonePartes.ddi,
                    ddd: telefonePartes.ddd,
                    numero: telefonePartes.numero
                })
                .select()
                .single();

            if (telError) {
                throw telError;
            }
            telefoneCriado = telData;

            const { error: vincError } = await supabaseAdmin
                .from("usuario_telefone")
                .insert({
                    id_usuario: idUsuario,
                    id_telefone: telefoneCriado.id_telefone,
                    tipo_telefone: telefonePartes.tipo_telefone
                });

            if (vincError) {
                throw vincError;
            }
            vinculoTelefoneCriado = true;*/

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
                telefone: telefoneValidado.ddd + telefoneValidado.numero,
                data_nascimento,
                linkedin: linkedin?.trim()?.slice(0, 255) || null,
                url_portfolio: url_portfolio?.trim()?.slice(0, 255) || null
            });

            return {
                token: data.session?.access_token || null,
                session: data.session,
                user: {
                    ...data.user,
                    perfil: "candidato",
                    perfil_usuario: "Candidato"
                },
                usuario: usuarioCriado,
                candidato: candidatoCriado,
                endereco: enderecoCriado,
                //telefone: telefoneCriado
            };
        } catch (err) {
            /*if (vinculoTelefoneCriado && telefoneCriado?.id_telefone) {
                await supabaseAdmin
                    .from("usuario_telefone")
                    .delete()
                    .eq("id_usuario", idUsuario)
                    .eq("id_telefone", telefoneCriado.id_telefone)
                    .catch(() => {});
            }
            if (telefoneCriado?.id_telefone) {
                await supabaseAdmin
                    .from("telefone")
                    .delete()
                    .eq("id_telefone", telefoneCriado.id_telefone)
                    .catch(() => {});
            }*/
            if (enderecoCriado?.id_endereco) {
                await EnderecoModel.excluir(enderecoCriado.id_endereco).catch(() => {});
            }
            if (usuarioCriado) {
                await TelefoneModel.substituir(idUsuario, []).catch(() => {});
                await UsuarioModel.excluir(idUsuario).catch(() => {});
            }
            await supabaseAdmin.auth.admin.deleteUser(idUsuario).catch(() => {});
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
        if (!validarCNPJ(cnpj)) throw new Error('Informe um CNPJ válido.');
        validarTelefoneCadastro(dados.telefone, 'Comercial');

        const { data, error } = await criarClientePublico().auth.signUp({
            email: String(email || "").trim(),
            password: senha,
            options: {
                emailRedirectTo: (process.env.APP_URL || `http://localhost:${process.env.PORT||3000}`).replace(/\/$/,'')+'/cadastro-confirmado',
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

        if (Array.isArray(data?.user?.identities) && !data.user.identities.length) throw new Error("Não foi possível cadastrar esta conta.");
        if (data?.user?.id) {
            if (nomeExibicao) {
                const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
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

            try {
                await UsuarioModel.criar(data.user.id, "Empresa");
                await EmpresaService.completarPerfil(data.user.id, {
                razao_social: nomeEmpresa, nome_fantasia: nomeFantasia, cnpj,
                tipo_empresa: tipo, porte, telefone,
                endereco: { logradouro: endereco, numero: dados.numero, complemento: dados.complemento,
                    bairro: dados.bairro, cidade, estado, cep }
                });
            } catch (erro) {
                // Só remove a conta se a transação empresarial não tiver sido confirmada.
                const { data: empresaSalva, error: erroConsulta } = await supabaseAdmin.from('empresa').select('id_empresa').eq('id_usuario', data.user.id).maybeSingle();
                if (!erroConsulta && !empresaSalva) {
                    await UsuarioModel.excluir(data.user.id).catch(() => {});
                    await supabaseAdmin.auth.admin.deleteUser(data.user.id).catch(() => {});
                }
                throw erro;
            }
        }

        return {
            token: data.session?.access_token || null,
            session: data.session,
            user: data.user
        };
    }

    static async atualizarDadosEmpresa(usuario, dadosComplementares) {
        return EmpresaService.salvarDadosEmpresa(usuario, dadosComplementares);
    }

    static async alterarSenhaLogado(usuario, senhaAtual, novaSenha) {
        const idUsuario = usuario?.id;
        if (!idUsuario) {
            throw new Error("Usuário não autenticado.");
        }

        if (typeof novaSenha !== "string" || novaSenha.length < 8) {
            throw new Error("A nova senha deve ter pelo menos 8 caracteres.");
        }

        const requisitos =
            /[A-Z]/.test(novaSenha) &&
            /[a-z]/.test(novaSenha) &&
            /\d/.test(novaSenha) &&
            /[@#$%]/.test(novaSenha);

        if (!requisitos) {
            throw new Error(
                "A nova senha deve conter letra maiúscula, minúscula, número e caractere especial (@, #, $, %)."
            );
        }

        if (!usuario.email || typeof senhaAtual !== "string" || !senhaAtual) {
            throw new Error("Informe a senha atual. Se não possuir uma senha, use a recuperação de acesso.");
        }
        if (senhaAtual === novaSenha) throw new Error("A nova senha deve ser diferente da senha atual.");

        await confirmarEAtualizarSenha({ usuario, senhaAtual, novaSenha, criarCliente: criarClientePublico, admin: supabaseAdmin });
        
        return {
            mensagem: "Senha atualizada com sucesso! Entre novamente com a nova senha.",
            novoLogin: true
        };
    }

    static async buscarPorIdUsuario(idUsuario) {
        return UsuarioModel.buscarPorId(idUsuario);
    }
}

export default AuthService;