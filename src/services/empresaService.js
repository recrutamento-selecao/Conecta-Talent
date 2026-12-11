import { supabaseAdmin } from "../config/supabase.js";
import EmpresaModel from "../models/empresaModel.js";
import UnidadeModel from "../models/unidadeModel.js";
import EnderecoModel from "../models/enderecoModel.js";

function extrairTelefonesDeMetadata(metadata = {}) {
    if (Array.isArray(metadata.telefones) && metadata.telefones.length > 0) {
        return metadata.telefones.map((tel, idx) => ({
            id: tel.id || `meta-${idx + 1}`,
            ddi: String(tel.ddi || "55").replace(/\D/g, "").slice(0, 3) || "55",
            ddd: String(tel.ddd || "").replace(/\D/g, "").slice(0, 2),
            numero: String(tel.numero || "").trim(),
            tipoTelefone: tel.tipoTelefone || tel.tipo_telefone || "Comercial"
        }));
    }

    const digitos = String(metadata.telefone || "").replace(/\D/g, "");
    if (!digitos) {
        return [{ id: "tel-1", ddi: "55", ddd: "", numero: "", tipoTelefone: "Comercial" }];
    }

    const semDdi = digitos.length > 11 && digitos.startsWith("55") ? digitos.slice(2) : digitos;
    return [
        {
            id: "meta-1",
            ddi: "55",
            ddd: semDdi.slice(0, 2),
            numero: semDdi.slice(2),
            tipoTelefone: "Comercial"
        }
    ];
}

function limparDigitos(valor = "", limite) {
    const digitos = String(valor || "").replace(/\D/g, "");
    return typeof limite === "number" ? digitos.slice(0, limite) : digitos;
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
                .filter(v => v.telefone)
                .map(v => ({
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
            tipoEmpresa: empresaBanco?.tipo_empresa || metadata.tipoEmpresa || metadata.tipo || "Matriz",
            porteEmpresa: empresaBanco?.porte || metadata.porteEmpresa || metadata.porte || "Microempresa",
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

    static async salvarDadosEmpresa(usuarioAuth, dados) {
        const idUsuario = usuarioAuth.id;
        const metadataAtual = usuarioAuth.user_metadata || {};

        const razaoSocial = String(dados.razaoSocial || "").trim();
        const nomeFantasia = String(dados.nomeFantasia || "").trim();
        const cnpjLimpo = limparDigitos(dados.cnpj, 14);
        const tipoEstabelecimento = String(dados.unidade || "Matriz").trim();
        const tipoEmpresa = String(dados.tipoEmpresa || "Matriz").trim();
        const porte = String(dados.porteEmpresa || "Microempresa").trim();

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
            logradouro: String(dados.logradouro || "").trim(),
            numero: String(dados.numero || "").trim(),
            complemento: String(dados.complemento || "").trim() || null,
            bairro: String(dados.bairro || "").trim(),
            cidade: String(dados.cidade || "").trim(),
            estado: String(dados.estado || "SP").trim().slice(0, 2).toUpperCase(),
            cep: limparDigitos(dados.cep, 8)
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
        if (Array.isArray(dados.telefones)) {
            const { data: antigos } = await supabaseAdmin
                .from("usuario_telefone")
                .select("id_telefone")
                .eq("id_usuario", idUsuario);

            await supabaseAdmin
                .from("usuario_telefone")
                .delete()
                .eq("id_usuario", idUsuario);

            if (Array.isArray(antigos) && antigos.length > 0) {
                const idsAntigos = antigos.map(a => a.id_telefone).filter(Boolean);
                if (idsAntigos.length > 0) {
                    await supabaseAdmin.from("telefone").delete().in("id_telefone", idsAntigos);
                }
            }

            for (const tel of dados.telefones) {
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
                            tipo_telefone: String(tel.tipoTelefone || "Comercial").slice(0, 30)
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
            telefones: dados.telefones || [],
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
        const { data } = await supabaseAdmin.auth.admin.getUserById(idUsuario);
        return this.salvarDadosEmpresa(data.user, dados);
    }
}

export default EmpresaService;