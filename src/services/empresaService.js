import { supabaseAdmin } from "../config/supabase.js";
import EmpresaModel from "../models/empresaModel.js";
import UnidadeModel from "../models/unidadeModel.js";
import EnderecoModel from "../models/enderecoModel.js";
import UsuarioModel from "../models/usuarioModel.js";

function limparDigitos(valor = "", limite) {
    const digitos = String(valor || "").replace(/\D/g, "");
    return typeof limite === "number" ? digitos.slice(0, limite) : digitos;
}

function normalizarTexto(valor, limite) {
    if (valor === undefined || valor === null) return "";
    const limpo = String(valor).trim();
    return typeof limite === "number" ? limpo.slice(0, limite) : limpo;
}

function extrairTelefonesDeMetadata(metadata = {}) {
    if (Array.isArray(metadata.telefones) && metadata.telefones.length > 0) {
        return metadata.telefones.map((tel, idx) => ({
            id: tel.id || `meta-${idx + 1}`,
            ddi: limparDigitos(tel.ddi || "55", 3) || "55",
            ddd: limparDigitos(tel.ddd || "", 2),
            numero: limparDigitos(tel.numero || "", 9),
            tipoTelefone: normalizarTexto(tel.tipoTelefone || tel.tipo_telefone || "Comercial", 30) || "Comercial"
        }));
    }

    const digitos = limparDigitos(metadata.telefone || "");
    if (!digitos) {
        return [{ id: "tel-1", ddi: "55", ddd: "", numero: "", tipoTelefone: "Comercial" }];
    }

    const semDdi = digitos.length > 11 && digitos.startsWith("55") ? digitos.slice(2) : digitos;
    return [
        {
            id: "meta-1",
            ddi: "55",
            ddd: semDdi.slice(0, 2),
            numero: semDdi.slice(2, 11),
            tipoTelefone: "Comercial"
        }
    ];
}

function normalizarListaTelefones(dados = {}, metadataAtual = {}) {
    if (Array.isArray(dados.telefones)) {
        return dados.telefones.map((tel, idx) => ({
            id: tel.id || `tel-${idx + 1}`,
            ddi: limparDigitos(tel.ddi || "55", 3) || "55",
            ddd: limparDigitos(tel.ddd || "", 2),
            numero: limparDigitos(tel.numero || "", 9),
            tipoTelefone: normalizarTexto(tel.tipoTelefone || tel.tipo_telefone || "Comercial", 30) || "Comercial"
        }));
    }

    if (dados.telefone !== undefined) {
        const digitos = limparDigitos(dados.telefone);
        if (!digitos) return [];
        const semDdi = digitos.length > 11 && digitos.startsWith("55") ? digitos.slice(2) : digitos;
        return [
            {
                id: "tel-1",
                ddi: "55",
                ddd: semDdi.slice(0, 2),
                numero: semDdi.slice(2, 11),
                tipoTelefone: normalizarTexto(dados.tipo_telefone || dados.tipoTelefone || "Comercial", 30) || "Comercial"
            }
        ];
    }

    if (Array.isArray(metadataAtual.telefones) && metadataAtual.telefones.length > 0) {
        return extrairTelefonesDeMetadata(metadataAtual);
    }

    return null;
}

class EmpresaService {
    static async obterDadosEmpresa(usuarioAuth) {
        const idUsuario = usuarioAuth.id;
        const metadata = usuarioAuth.user_metadata || {};

        const empresaBanco = await EmpresaModel.buscarPorUsuarioPerfilEmpresa(idUsuario);

        let unidadeBanco = null;
        let enderecoBanco = null;

        if (empresaBanco?.id_empresa) {
            const unidades = await UnidadeModel.buscarPorEmpresa(empresaBanco.id_empresa);
            unidadeBanco = Array.isArray(unidades) && unidades.length > 0 ? unidades[0] : null;

            if (unidadeBanco?.id_endereco) {
                enderecoBanco = await EnderecoModel.buscarPorId(unidadeBanco.id_endereco);
            }
        }

        const { data: vinculosTel } = await supabaseAdmin
            .from("usuario_telefone")
            .select(`
                tipo_telefone,
                telefone (
                    id_telefone,
                    ddi,
                    ddd,
                    numero
                )
            `)
            .eq("id_usuario", idUsuario);

        let telefones = [];
        if (Array.isArray(vinculosTel) && vinculosTel.length > 0) {
            telefones = vinculosTel
                .filter((v) => v.telefone)
                .map((v) => ({
                    id: String(v.telefone.id_telefone),
                    ddi: v.telefone.ddi || "55",
                    ddd: v.telefone.ddd || "",
                    numero: v.telefone.numero || "",
                    tipoTelefone: v.tipo_telefone || "Comercial"
                }));
        }

        if (telefones.length === 0) {
            telefones = extrairTelefonesDeMetadata(metadata);
        }

        const razaoSocial =
            empresaBanco?.razao_social ||
            metadata.razaoSocial ||
            metadata.nomeEmpresa ||
            metadata.name ||
            "";

        const nomeFantasia =
            unidadeBanco?.nome_fantasia ||
            metadata.nomeFantasia ||
            razaoSocial;

        return {
            id_empresa: empresaBanco?.id_empresa || null,
            id_unidade: unidadeBanco?.id_unidade || null,
            id_endereco: enderecoBanco?.id_endereco || null,
            razaoSocial,
            nomeFantasia,
            cnpj: unidadeBanco?.cnpj || metadata.cnpj || "",
            unidade: unidadeBanco?.tipo_estabelecimento || metadata.unidade || "Matriz",
            tipoEmpresa: empresaBanco?.tipo_empresa || metadata.tipoEmpresa || metadata.tipo || "Privada",
            porteEmpresa: empresaBanco?.porte || metadata.porteEmpresa || metadata.porte || "MEI",
            telefones,
            cep: enderecoBanco?.cep || metadata.cep || "",
            logradouro: enderecoBanco?.logradouro || metadata.logradouro || metadata.endereco || "",
            numero: enderecoBanco?.numero || metadata.numero || "",
            complemento: enderecoBanco?.complemento || metadata.complemento || "",
            bairro: enderecoBanco?.bairro || metadata.bairro || "",
            cidade: enderecoBanco?.cidade || metadata.cidade || "",
            estado: enderecoBanco?.estado || metadata.estado || "SP"
        };
    }

    static async salvarDadosEmpresa(usuarioAuth, dados = {}) {
        const idUsuario = usuarioAuth.id;
        const metadataAtual = usuarioAuth.user_metadata || {};
        const enderecoEntrada =
            dados.endereco && typeof dados.endereco === "object" ? dados.endereco : {};
        const unidadeEntrada =
            dados.unidade && typeof dados.unidade === "object" ? dados.unidade : {};

        if (UsuarioModel?.buscarPorId && UsuarioModel?.criar) {
            const usuarioExistente = await UsuarioModel.buscarPorId(idUsuario);
            if (!usuarioExistente) {
                await UsuarioModel.criar(idUsuario, "Empresa");
            }
        }

        const razaoSocial = normalizarTexto(
            dados.razaoSocial ?? dados.razao_social ?? metadataAtual.razaoSocial ?? metadataAtual.nomeEmpresa ?? "",
            200
        );
        const nomeFantasia = normalizarTexto(
            dados.nomeFantasia ?? dados.nome_fantasia ?? unidadeEntrada.nome_fantasia ?? razaoSocial,
            150
        );
        const cnpjLimpo = limparDigitos(
            dados.cnpj ?? unidadeEntrada.cnpj ?? metadataAtual.cnpj ?? "",
            14
        );
        const tipoEstabelecimento = normalizarTexto(
            typeof dados.unidade === "string"
                ? dados.unidade
                : (unidadeEntrada.tipo_unidade || unidadeEntrada.tipo_estabelecimento || metadataAtual.unidade || "Matriz"),
            30
        ) || "Matriz";
        const tipoEmpresa = normalizarTexto(
            dados.tipoEmpresa ?? dados.tipo_empresa ?? dados.tipo ?? metadataAtual.tipoEmpresa ?? "Privada",
            50
        ) || "Privada";
        const porte = normalizarTexto(
            dados.porteEmpresa ?? dados.porte ?? metadataAtual.porteEmpresa ?? "MEI",
            50
        ) || "MEI";

        // 1. Cria ou atualiza public.empresa
        const empresaExistente = await EmpresaModel.buscarPorUsuarioPerfilEmpresa(idUsuario);
        let empresaSalva;

        if (empresaExistente) {
            empresaSalva = await EmpresaModel.atualizar(empresaExistente.id_empresa, {
                razao_social: razaoSocial,
                tipo_empresa: tipoEmpresa,
                porte
            });
        } else {
            empresaSalva = await EmpresaModel.criar(idUsuario, {
                razao_social: razaoSocial,
                tipo_empresa: tipoEmpresa,
                porte
            });
        }

        // 2. Busca unidade existente da empresa para reaproveitar ou criar id_endereco
        const unidadesExistentes = await UnidadeModel.buscarPorEmpresa(empresaSalva.id_empresa);
        const unidadeExistente =
            Array.isArray(unidadesExistentes) && unidadesExistentes.length > 0
                ? unidadesExistentes[0]
                : null;

        const dadosEndereco = {
            logradouro: normalizarTexto(
                enderecoEntrada.logradouro ?? dados.logradouro ?? dados.endereco ?? metadataAtual.logradouro ?? "",
                150
            ),
            numero: normalizarTexto(
                enderecoEntrada.numero ?? dados.numero ?? metadataAtual.numero ?? "",
                10
            ),
            complemento:
                normalizarTexto(
                    enderecoEntrada.complemento ?? dados.complemento ?? metadataAtual.complemento ?? "",
                    100
                ) || null,
            bairro: normalizarTexto(
                enderecoEntrada.bairro ?? dados.bairro ?? metadataAtual.bairro ?? "",
                100
            ),
            cidade: normalizarTexto(
                enderecoEntrada.cidade ?? dados.cidade ?? metadataAtual.cidade ?? "",
                100
            ),
            estado:
                normalizarTexto(
                    enderecoEntrada.estado ?? enderecoEntrada.uf ?? dados.estado ?? metadataAtual.estado ?? "SP",
                    2
                ).toUpperCase() || "SP",
            cep: limparDigitos(enderecoEntrada.cep ?? dados.cep ?? metadataAtual.cep ?? "", 8)
        };

        let enderecoSalvo;
        if (unidadeExistente?.id_endereco) {
            enderecoSalvo = await EnderecoModel.atualizar(unidadeExistente.id_endereco, dadosEndereco);
        } else {
            enderecoSalvo = await EnderecoModel.criar(dadosEndereco);
        }

        // 3. Cria ou atualiza public.unidade vinculando id_empresa e id_endereco
        const dadosUnidade = {
            nome_fantasia: nomeFantasia || razaoSocial,
            cnpj: cnpjLimpo,
            tipo_estabelecimento: tipoEstabelecimento,
            id_endereco: enderecoSalvo.id_endereco
        };

        if (unidadeExistente) {
            await UnidadeModel.atualizar(unidadeExistente.id_unidade, dadosUnidade);
        } else {
            await UnidadeModel.criar(empresaSalva.id_empresa, enderecoSalvo.id_endereco, dadosUnidade);
        }

        // 4. Atualiza telefones em public.telefone e public.usuario_telefone
        const telefonesParaSalvar = normalizarListaTelefones(dados, metadataAtual);

        if (Array.isArray(telefonesParaSalvar)) {
            const { data: antigos } = await supabaseAdmin
                .from("usuario_telefone")
                .select("id_telefone")
                .eq("id_usuario", idUsuario);

            await supabaseAdmin
                .from("usuario_telefone")
                .delete()
                .eq("id_usuario", idUsuario);

            if (Array.isArray(antigos) && antigos.length > 0) {
                const idsAntigos = antigos.map((a) => a.id_telefone).filter(Boolean);
                if (idsAntigos.length > 0) {
                    await supabaseAdmin.from("telefone").delete().in("id_telefone", idsAntigos);
                }
            }

            for (const tel of telefonesParaSalvar) {
                const ddi = limparDigitos(tel.ddi, 3) || "55";
                const ddd = limparDigitos(tel.ddd, 2);
                const numero = limparDigitos(tel.numero, 9);

                if (ddd && numero) {
                    const { data: novoTel, error: erroTel } = await supabaseAdmin
                        .from("telefone")
                        .insert({ ddi, ddd, numero })
                        .select()
                        .single();

                    if (erroTel) throw erroTel;

                    const { error: erroVinc } = await supabaseAdmin
                        .from("usuario_telefone")
                        .insert({
                            id_usuario: idUsuario,
                            id_telefone: novoTel.id_telefone,
                            tipo_telefone: normalizarTexto(tel.tipoTelefone || "Comercial", 30) || "Comercial"
                        });

                    if (erroVinc) throw erroVinc;
                }
            }
        }

        // 5. Mantém metadados no Auth alinhados
        const novoMetadata = {
            ...metadataAtual,
            name: nomeFantasia || razaoSocial,
            full_name: nomeFantasia || razaoSocial,
            display_name: nomeFantasia || razaoSocial,
            nomeEmpresa: razaoSocial,
            razaoSocial,
            nomeFantasia,
            cnpj: cnpjLimpo,
            unidade: tipoEstabelecimento,
            tipoEmpresa,
            porteEmpresa: porte,
            telefones: telefonesParaSalvar ?? extrairTelefonesDeMetadata(metadataAtual),
            cep: dadosEndereco.cep,
            logradouro: dadosEndereco.logradouro,
            numero: dadosEndereco.numero,
            complemento: dadosEndereco.complemento || "",
            bairro: dadosEndereco.bairro,
            cidade: dadosEndereco.cidade,
            estado: dadosEndereco.estado,
            perfil: "empresa"
        };

        await supabaseAdmin.auth.admin.updateUserById(idUsuario, {
            user_metadata: novoMetadata
        });

        return this.obterDadosEmpresa({ ...usuarioAuth, user_metadata: novoMetadata });
    }

    static async completarPerfil(idUsuario, dados) {
        const { data, error } = await supabaseAdmin.auth.admin.getUserById(idUsuario);
        if (error) throw error;
        if (!data?.user) {
            throw new Error("Utilizador não encontrado na autenticação.");
        }
        return this.salvarDadosEmpresa(data.user, dados);
    }
}

export default EmpresaService;