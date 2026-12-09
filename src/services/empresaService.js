import { supabaseAdmin } from "../config/supabase.js";
import EmpresaModel from "../models/empresaModel.js";
import EnderecoModel from "../models/enderecoModel.js";
import UnidadeModel from "../models/unidadeModel.js";
import UsuarioModel from "../models/usuarioModel.js";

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

function normalizarTipoEstabelecimento(valor) {
    const limpo = String(valor || "").trim().toLowerCase();
    if (limpo === "filial") return "Filial";
    return "Matriz";
}

function separarTelefone(dados) {
    if (dados && typeof dados.telefone === "object" && dados.telefone !== null) {
        return {
            ddi: String(dados.telefone.ddi || "55").replace(/\D/g, "").slice(0, 5) || "55",
            ddd: String(dados.telefone.ddd || "").replace(/\D/g, "").slice(0, 5),
            numero: String(dados.telefone.numero || "").replace(/\D/g, "").slice(0, 20),
            tipo_telefone: String(dados.telefone.tipo_telefone || dados.tipo_telefone || "Comercial").trim().slice(0, 30)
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
            tipo_telefone: String(dados?.tipo_telefone || "Comercial").trim().slice(0, 30)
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
        tipo_telefone: String(dados?.tipo_telefone || "Comercial").trim().slice(0, 30)
    };
}

class EmpresaService {
    static async completarPerfil(idUsuario, dados) {
        const razaoSocial = String(
            dados.razao_social || dados.nomeEmpresa || dados.nome_empresa || ""
        ).trim();
        const nomeFantasia = String(
            dados.nome_fantasia || dados.nomeFantasia || razaoSocial
        ).trim();
        const cnpjFormatado = formatarCNPJ(dados.cnpj);
        const tipoEmpresa = String(
            dados.tipo_empresa || dados.tipo || "Privada"
        ).trim().slice(0, 50);
        const porte = String(dados.porte || "Média").trim().slice(0, 50);
        const unidadeOrigem = typeof dados.unidade === "object" && dados.unidade !== null
            ? dados.unidade
            : {};
        const tipoEstabelecimento = normalizarTipoEstabelecimento(
            unidadeOrigem.tipo_estabelecimento ||
            unidadeOrigem.tipoEstabelecimento ||
            unidadeOrigem.tipo_unidade ||
            dados.tipo_estabelecimento ||
            dados.tipoEstabelecimento ||
            dados.tipo_unidade ||
            "Matriz"
        );

        const enderecoOrigem = typeof dados.endereco === "object" && dados.endereco !== null
            ? dados.endereco
            : {
                logradouro: dados.logradouro || (typeof dados.endereco === "string" ? dados.endereco : ""),
                numero: dados.numero || "S/N",
                complemento: dados.complemento || null,
                bairro: dados.bairro || "Centro",
                cidade: dados.cidade,
                estado: dados.estado,
                cep: dados.cep
            };

        const telefonePartes = separarTelefone(dados);

        let usuarioGarantido = false;
        let empresaCriada = null;
        let enderecoCriado = null;
        let unidadeCriada = null;
        let telefoneCriado = null;
        let vinculoTelefoneCriado = false;

        try {
            const usuarioExistente = await UsuarioModel.buscarPorId(idUsuario);
            if (!usuarioExistente) {
                await UsuarioModel.criar(idUsuario, "Empresa");
                usuarioGarantido = true;
            } else if (usuarioExistente.perfil_usuario !== "Empresa") {
                await UsuarioModel.atualizarPerfil(idUsuario, "Empresa");
            }

            const empresaExistente = await EmpresaModel.buscarPorUsuarioPerfilEmpresa(idUsuario);
            if (empresaExistente) {
                throw new Error("Este usuário já possui um perfil de empresa cadastrado.");
            }

            empresaCriada = await EmpresaModel.criar(idUsuario, {
                razao_social: razaoSocial.slice(0, 150),
                tipo_empresa: tipoEmpresa,
                porte
            });

            enderecoCriado = await EnderecoModel.criar({
                logradouro: String(enderecoOrigem.logradouro || "").trim().slice(0, 150),
                numero: String(enderecoOrigem.numero || "S/N").trim().slice(0, 10),
                complemento: enderecoOrigem.complemento?.trim()?.slice(0, 100) || null,
                bairro: String(enderecoOrigem.bairro || "Centro").trim().slice(0, 100),
                cidade: String(enderecoOrigem.cidade || "").trim().slice(0, 100),
                estado: String(enderecoOrigem.estado || "").trim().toUpperCase().slice(0, 2),
                cep: formatarCEP(enderecoOrigem.cep)
            });

            unidadeCriada = await UnidadeModel.criar(
                empresaCriada.id_empresa,
                enderecoCriado.id_endereco,
                {
                    nome_fantasia: nomeFantasia.slice(0, 150),
                    cnpj: cnpjFormatado,
                    tipo_estabelecimento: tipoEstabelecimento
                }
            );

            if (telefonePartes.ddd && telefonePartes.numero) {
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
            }

            return {
                empresa: empresaCriada,
                unidade: unidadeCriada,
                endereco: enderecoCriado,
                telefone: telefoneCriado
            };
        } catch (err) {
            if (vinculoTelefoneCriado && telefoneCriado?.id_telefone) {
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
            }
            if (unidadeCriada?.id_unidade) {
                await UnidadeModel.excluir(unidadeCriada.id_unidade).catch(() => {});
            }
            if (enderecoCriado?.id_endereco) {
                await EnderecoModel.excluir(enderecoCriado.id_endereco).catch(() => {});
            }
            if (empresaCriada?.id_empresa) {
                await EmpresaModel.excluir(empresaCriada.id_empresa).catch(() => {});
            }
            if (usuarioGarantido) {
                await UsuarioModel.excluir(idUsuario).catch(() => {});
            }

            throw new Error(`Erro ao completar perfil da empresa: ${err.message}`);
        }
    }
}

export default EmpresaService;
