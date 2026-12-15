import { supabase, supabaseAdmin } from "../config/supabase.js";
import UsuarioModel from "../models/usuarioModel.js";
import CandidatoModel from "../models/candidatoModel.js";
import EnderecoModel from "../models/enderecoModel.js";
import UnidadeModel from "../models/unidadeModel.js";

async function limparSeguro(acao) {
    try {
        await acao();
    } catch {
        // Ignora falhas durante o rollback
    }
}

function formatarCPF(cpf) {
    const digitos = String(cpf || "").replace(/\D/g, "");
    if (digitos.length === 11) {
        return digitos.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
    }
    return String(cpf || "").trim().slice(0, 14);
}

function formatarCNPJ(cnpj) {
    const digitos = String(cnpj || "").replace(/\D/g, "");
    if (digitos.length === 14) {
        return digitos.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
    }
    return String(cnpj || "").trim().slice(0, 18);
}

function formatarCEP(cep) {
    const digitos = String(cep || "").replace(/\D/g, "");
    if (digitos.length === 8) {
        return digitos.replace(/(\d{5})(\d{3})/, "$1-$2");
    }
    return String(cep || "").trim().slice(0, 9);
}

function separarTelefone(dados) {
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
}

class AuthService {
    static async login(email, senha) {
        const { data, error } = await supabase.auth.signInWithPassword({
            email: String(email || "").trim(),
            password: senha
        });

        if (error) {
            throw new Error(error.message);
        }

        let usuarioAuth = data.user;
        if (usuarioAuth?.id) {
            const { data: adminUserData } = await supabaseAdmin.auth.admin.getUserById(usuarioAuth.id);
            if (adminUserData?.user) {
                usuarioAuth = adminUserData.user;
            }
        }

        const dadosUsuarioBanco = usuarioAuth?.id
            ? await UsuarioModel.buscarPorId(usuarioAuth.id)
            : null;

        const perfilFinal =
            dadosUsuarioBanco?.perfil_usuario ||
            usuarioAuth?.user_metadata?.perfil ||
            "candidato";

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

    static async sincronizarPerfilOAuth({ id_usuario, perfil_usuario, userMetadata = {} }) {
        if (!id_usuario) {
            throw new Error("ID do usuário OAuth não informado.");
        }

        const db = supabaseAdmin || supabase;
        const perfilBruto = String(perfil_usuario || "candidato").trim().toLowerCase();
        const perfilBanco = perfilBruto === "empresa" ? "Empresa" : "Candidato";
        const perfilFront = perfilBanco.toLowerCase();

        let usuarioBanco = await UsuarioModel.buscarPorId(id_usuario);

        if (!usuarioBanco) {
            usuarioBanco = await UsuarioModel.criar(id_usuario, perfilBanco);
        } else if (
            perfil_usuario &&
            String(usuarioBanco.perfil_usuario || "").toLowerCase() !== perfilFront
        ) {
            usuarioBanco = await UsuarioModel.atualizarPerfil(id_usuario, perfilBanco);
        }

        if (supabaseAdmin?.auth?.admin) {
            await limparSeguro(() =>
                supabaseAdmin.auth.admin.updateUserById(id_usuario, {
                    user_metadata: {
                        ...userMetadata,
                        perfil: perfilFront
                    }
                })
            );
        }

        let cadastroCompleto = false;

        if (perfilFront === "empresa") {
            const { data: empresaExistente, error: erroEmpresa } = await db
                .from("empresa")
                .select("id_empresa")
                .eq("id_usuario", id_usuario)
                .maybeSingle();

            if (!erroEmpresa) {
                cadastroCompleto = Boolean(empresaExistente?.id_empresa);
            }
        } else {
            const { data: candidatoExistente, error: erroCandidato } = await db
                .from("candidato")
                .select("id_usuario")
                .eq("id_usuario", id_usuario)
                .maybeSingle();

            if (!erroCandidato) {
                cadastroCompleto = Boolean(candidatoExistente?.id_usuario);
            }
        }

        const rotaDestino = cadastroCompleto
            ? (perfilFront === "empresa" ? "#dashboard-empresa" : "#dashboard-candidato")
            : (perfilFront === "empresa" ? "#cadastro-empresa" : "#cadastro-candidato");

        return {
            usuario: usuarioBanco,
            perfil_usuario: perfilFront,
            cadastro_completo: cadastroCompleto,
            rota_destino: rotaDestino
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
        const telefonePartes = separarTelefone(dados);

        if (!telefonePartes.ddd || !telefonePartes.numero) {
            throw new Error("DDD e número de telefone são obrigatórios.");
        }

        const { data, error } = await supabase.auth.signUp({
            email: String(email || "").trim(),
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
        let telefoneCriado = null;
        let vinculoTelefoneCriado = false;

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

            const { data: telData, error: telError } = await supabaseAdmin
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
            vinculoTelefoneCriado = true;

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
                telefone: telefoneCriado
            };
        } catch (err) {
            await limparSeguro(async () => {
                if (vinculoTelefoneCriado && telefoneCriado?.id_telefone) {
                    await supabaseAdmin
                        .from("usuario_telefone")
                        .delete()
                        .eq("id_usuario", idUsuario)
                        .eq("id_telefone", telefoneCriado.id_telefone);
                }
                if (telefoneCriado?.id_telefone) {
                    await supabaseAdmin
                        .from("telefone")
                        .delete()
                        .eq("id_telefone", telefoneCriado.id_telefone);
                }
                if (enderecoCriado?.id_endereco) {
                    await EnderecoModel.excluir(enderecoCriado.id_endereco);
                }
                if (usuarioCriado) {
                    await UsuarioModel.excluir(idUsuario);
                }
                await supabaseAdmin.auth.admin.deleteUser(idUsuario);
            });
            throw new Error(`Erro ao salvar perfil do candidato: ${err.message}`);
        }
    }

    static async completarPerfilCandidato(idUsuario, dados) {
        if (!idUsuario) {
            throw new Error("Usuário não autenticado.");
        }

        const {
            nome,
            email,
            cpf,
            data_nascimento,
            linkedin,
            url_portfolio,
            endereco
        } = dados;

        const nomeExibicao = String(nome || "").trim();
        const cpfFormatado = formatarCPF(cpf);
        const telefonePartes = separarTelefone({
            ...dados,
            tipo_telefone: dados?.tipo_telefone || "Celular"
        });

        if (!telefonePartes.ddd || !telefonePartes.numero) {
            throw new Error("DDD e número de telefone são obrigatórios.");
        }

        const { data: cpfEmUso } = await supabaseAdmin
            .from("candidato")
            .select("id_usuario")
            .eq("cpf", cpfFormatado)
            .neq("id_usuario", idUsuario)
            .maybeSingle();

        if (cpfEmUso) {
            throw new Error("Este CPF já está cadastrado em outra conta de candidato.");
        }

        const { data: candidatoExistente } = await supabaseAdmin
            .from("candidato")
            .select("*")
            .eq("id_usuario", idUsuario)
            .maybeSingle();

        let enderecoCriado = null;
        let telefoneCriado = null;
        let vinculoTelefoneCriado = false;

        try {
            let usuarioBanco = await UsuarioModel.buscarPorId(idUsuario);
            if (!usuarioBanco) {
                usuarioBanco = await UsuarioModel.criar(idUsuario, "Candidato");
            } else if (String(usuarioBanco.perfil_usuario || "").toLowerCase() !== "candidato") {
                usuarioBanco = await UsuarioModel.atualizarPerfil(idUsuario, "Candidato");
            }

            if (nomeExibicao && supabaseAdmin?.auth?.admin) {
                const { data: userAtual } = await supabaseAdmin.auth.admin.getUserById(idUsuario);
                await supabaseAdmin.auth.admin.updateUserById(idUsuario, {
                    user_metadata: {
                        ...(userAtual?.user?.user_metadata || {}),
                        name: nomeExibicao,
                        full_name: nomeExibicao,
                        display_name: nomeExibicao,
                        nome: nomeExibicao,
                        perfil: "candidato"
                    }
                });
            }

            const payloadEndereco = {
                logradouro: endereco.logradouro.trim().slice(0, 150),
                numero: endereco.numero.trim().slice(0, 10),
                complemento: endereco.complemento?.trim()?.slice(0, 100) || null,
                bairro: endereco.bairro.trim().slice(0, 100),
                cidade: endereco.cidade.trim().slice(0, 100),
                estado: endereco.estado.trim().toUpperCase().slice(0, 2),
                cep: formatarCEP(endereco.cep)
            };

            let idEnderecoFinal;
            if (candidatoExistente?.id_endereco) {
                const { error: erroEnd } = await supabaseAdmin
                    .from("endereco")
                    .update(payloadEndereco)
                    .eq("id_endereco", candidatoExistente.id_endereco);

                if (erroEnd) throw erroEnd;
                idEnderecoFinal = candidatoExistente.id_endereco;
            } else {
                enderecoCriado = await EnderecoModel.criar(payloadEndereco);
                idEnderecoFinal = enderecoCriado.id_endereco;
            }

            const { data: telExistente } = await supabaseAdmin
                .from("usuario_telefone")
                .select("id_telefone")
                .eq("id_usuario", idUsuario)
                .limit(1);

            if (!telExistente || telExistente.length === 0) {
                const { data: telData, error: telError } = await supabaseAdmin
                    .from("telefone")
                    .insert({
                        ddi: telefonePartes.ddi,
                        ddd: telefonePartes.ddd,
                        numero: telefonePartes.numero
                    })
                    .select()
                    .single();

                if (telError) throw telError;
                telefoneCriado = telData;

                const { error: vincError } = await supabaseAdmin
                    .from("usuario_telefone")
                    .insert({
                        id_usuario: idUsuario,
                        id_telefone: telefoneCriado.id_telefone,
                        tipo_telefone: telefonePartes.tipo_telefone
                    });

                if (vincError) throw vincError;
                vinculoTelefoneCriado = true;
            }

            let candidatoFinal;
            if (candidatoExistente) {
                const { data: atualizado, error: erroUpdate } = await supabaseAdmin
                    .from("candidato")
                    .update({
                        id_endereco: idEnderecoFinal,
                        nome: nomeExibicao.slice(0, 150),
                        cpf: cpfFormatado,
                        data_nascimento,
                        linkedin: linkedin?.trim()?.slice(0, 255) || null,
                        url_portfolio: url_portfolio?.trim()?.slice(0, 255) || null
                    })
                    .eq("id_usuario", idUsuario)
                    .select()
                    .single();

                if (erroUpdate) throw erroUpdate;
                candidatoFinal = atualizado;
            } else {
                candidatoFinal = await CandidatoModel.criar({
                    id_usuario: idUsuario,
                    id_endereco: idEnderecoFinal,
                    nome: nomeExibicao.slice(0, 150),
                    cpf: cpfFormatado,
                    data_nascimento,
                    linkedin: linkedin?.trim()?.slice(0, 255) || null,
                    url_portfolio: url_portfolio?.trim()?.slice(0, 255) || null
                });
            }

            return {
                user: {
                    id: idUsuario,
                    email,
                    perfil: "candidato",
                    perfil_usuario: "Candidato"
                },
                usuario: usuarioBanco,
                candidato: candidatoFinal,
                endereco: enderecoCriado || { id_endereco: idEnderecoFinal },
                telefone: telefoneCriado
            };
        } catch (err) {
            await limparSeguro(async () => {
                if (vinculoTelefoneCriado && telefoneCriado?.id_telefone) {
                    await supabaseAdmin
                        .from("usuario_telefone")
                        .delete()
                        .eq("id_usuario", idUsuario)
                        .eq("id_telefone", telefoneCriado.id_telefone);
                }
                if (telefoneCriado?.id_telefone) {
                    await supabaseAdmin
                        .from("telefone")
                        .delete()
                        .eq("id_telefone", telefoneCriado.id_telefone);
                }
                if (enderecoCriado?.id_endereco) {
                    await EnderecoModel.excluir(enderecoCriado.id_endereco);
                }
            });
            throw new Error(`Erro ao completar perfil do candidato: ${err.message}`);
        }
    }

    static async completarPerfilEmpresa(idUsuario, dados) {
        if (!idUsuario) {
            throw new Error("Usuário não autenticado.");
        }

        const razaoSocial = String(dados?.razao_social || dados?.nomeEmpresa || "").trim();
        const nomeFantasia = String(dados?.nome_fantasia || dados?.nomeFantasia || razaoSocial).trim();
        const cnpjFormatado = formatarCNPJ(dados?.cnpj);
        const tipoEmpresa = String(dados?.tipo_empresa || dados?.tipo || "Privada").trim();
        const porteEmpresa = String(dados?.porte || "").trim();
        const enderecoDados = dados?.endereco || dados || {};
        const telefonePartes = separarTelefone({
            ...dados,
            tipo_telefone: dados?.tipo_telefone || "Comercial"
        });

        if (!razaoSocial) {
            throw new Error("Nome / razão social da empresa é obrigatório.");
        }
        if (!telefonePartes.ddd || !telefonePartes.numero) {
            throw new Error("DDD e número de telefone são obrigatórios.");
        }

        let enderecoCriado = null;
        let telefoneCriado = null;
        let vinculoTelefoneCriado = false;
        let empresaCriada = null;

        try {
            let usuarioBanco = await UsuarioModel.buscarPorId(idUsuario);
            if (!usuarioBanco) {
                usuarioBanco = await UsuarioModel.criar(idUsuario, "Empresa");
            } else if (String(usuarioBanco.perfil_usuario || "").toLowerCase() !== "empresa") {
                usuarioBanco = await UsuarioModel.atualizarPerfil(idUsuario, "Empresa");
            }

            if (supabaseAdmin?.auth?.admin) {
                const { data: userAtual } = await supabaseAdmin.auth.admin.getUserById(idUsuario);
                await supabaseAdmin.auth.admin.updateUserById(idUsuario, {
                    user_metadata: {
                        ...(userAtual?.user?.user_metadata || {}),
                        name: razaoSocial,
                        full_name: razaoSocial,
                        display_name: nomeFantasia || razaoSocial,
                        nomeEmpresa: razaoSocial,
                        nomeFantasia,
                        cnpj: cnpjFormatado,
                        porte: porteEmpresa,
                        tipo: tipoEmpresa,
                        perfil: "empresa"
                    }
                });
            }

            const { data: telData, error: telError } = await supabaseAdmin
                .from("telefone")
                .insert({
                    ddi: telefonePartes.ddi,
                    ddd: telefonePartes.ddd,
                    numero: telefonePartes.numero
                })
                .select()
                .single();

            if (telError) throw telError;
            telefoneCriado = telData;

            const { error: vincError } = await supabaseAdmin
                .from("usuario_telefone")
                .insert({
                    id_usuario: idUsuario,
                    id_telefone: telefoneCriado.id_telefone,
                    tipo_telefone: telefonePartes.tipo_telefone
                });

            if (vincError) throw vincError;
            vinculoTelefoneCriado = true;

            enderecoCriado = await EnderecoModel.criar({
                logradouro: String(enderecoDados.logradouro || enderecoDados.endereco || "").trim().slice(0, 150),
                numero: String(enderecoDados.numero || "").trim().slice(0, 10),
                complemento: enderecoDados.complemento ? String(enderecoDados.complemento).trim().slice(0, 100) : null,
                bairro: String(enderecoDados.bairro || "").trim().slice(0, 100),
                cidade: String(enderecoDados.cidade || "").trim().slice(0, 100),
                estado: String(enderecoDados.estado || "").trim().toUpperCase().slice(0, 2),
                cep: formatarCEP(enderecoDados.cep)
            });

            const { data: empresaSalva, error: empError } = await supabaseAdmin
                .from("empresa")
                .upsert(
                    {
                        id_usuario: idUsuario,
                        id_endereco: enderecoCriado.id_endereco,
                        razao_social: razaoSocial.slice(0, 150),
                        nome_fantasia: nomeFantasia.slice(0, 150),
                        cnpj: cnpjFormatado,
                        tipo_empresa: tipoEmpresa.slice(0, 50),
                        porte: porteEmpresa.slice(0, 50)
                    },
                    { onConflict: "id_usuario" }
                )
                .select()
                .single();

            if (empError) throw empError;
            empresaCriada = empresaSalva;

            if (dados?.unidade && empresaCriada?.id_empresa && UnidadeModel?.criar) {
                const unidadeDados = dados.unidade;
                const unidadeEndereco = unidadeDados.endereco || enderecoDados;
                const enderecoUnidade = await EnderecoModel.criar({
                    logradouro: String(unidadeEndereco.logradouro || unidadeEndereco.endereco || "").trim().slice(0, 150),
                    numero: String(unidadeEndereco.numero || "").trim().slice(0, 10),
                    complemento: unidadeEndereco.complemento ? String(unidadeEndereco.complemento).trim().slice(0, 100) : null,
                    bairro: String(unidadeEndereco.bairro || "").trim().slice(0, 100),
                    cidade: String(unidadeEndereco.cidade || "").trim().slice(0, 100),
                    estado: String(unidadeEndereco.estado || "").trim().toUpperCase().slice(0, 2),
                    cep: formatarCEP(unidadeEndereco.cep)
                });

                await UnidadeModel.criar(empresaCriada.id_empresa, enderecoUnidade.id_endereco, {
                    nome_fantasia: String(unidadeDados.nome_fantasia || nomeFantasia).trim().slice(0, 150),
                    cnpj: formatarCNPJ(unidadeDados.cnpj || cnpjFormatado).replace(/\D/g, ""),
                    tipo_estabelecimento: String(unidadeDados.tipo_unidade || unidadeDados.tipo_estabelecimento || "Matriz").trim().slice(0, 30)
                });
            }

            return {
                user: {
                    id: idUsuario,
                    perfil: "empresa",
                    perfil_usuario: "Empresa"
                },
                usuario: usuarioBanco,
                empresa: empresaCriada,
                endereco: enderecoCriado,
                telefone: telefoneCriado
            };
        } catch (err) {
            await limparSeguro(async () => {
                if (empresaCriada?.id_empresa) {
                    await supabaseAdmin
                        .from("empresa")
                        .delete()
                        .eq("id_empresa", empresaCriada.id_empresa);
                }
                if (vinculoTelefoneCriado && telefoneCriado?.id_telefone) {
                    await supabaseAdmin
                        .from("usuario_telefone")
                        .delete()
                        .eq("id_usuario", idUsuario)
                        .eq("id_telefone", telefoneCriado.id_telefone);
                }
                if (telefoneCriado?.id_telefone) {
                    await supabaseAdmin
                        .from("telefone")
                        .delete()
                        .eq("id_telefone", telefoneCriado.id_telefone);
                }
                if (enderecoCriado?.id_endereco) {
                    await EnderecoModel.excluir(enderecoCriado.id_endereco);
                }
            });
            throw new Error(`Erro ao completar perfil da empresa: ${err.message}`);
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

        const { data, error } = await supabase.auth.signUp({
            email: String(email || "").trim(),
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

            await supabaseAdmin.from("usuario").upsert({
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

    static async alterarSenhaLogado(idUsuario, novaSenha) {
        if (!idUsuario) {
            throw new Error("Usuário não autenticado.");
        }

        if (!novaSenha || novaSenha.length < 8) {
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

        if (!supabaseAdmin) {
            throw new Error("Configuração administrativa do Supabase indisponível no servidor.");
        }

        const { error } = await supabaseAdmin.auth.admin.updateUserById(idUsuario, {
            password: novaSenha
        });

        if (error) {
            throw new Error(error.message || "Erro ao atualizar a senha no Supabase.");
        }

        return {
            mensagem: "Senha atualizada com sucesso!"
        };
    }

    static async buscarPorIdUsuario(idUsuario) {
        return UsuarioModel.buscarPorId(idUsuario);
    }
}

export default AuthService;