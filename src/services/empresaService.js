import EmpresaModel from "../models/empresaModel.js";
import EnderecoModel from "../models/enderecoModel.js";
import UnidadeModel from "../models/unidadeModel.js";

function formatarCNPJ(cnpj) {
    const digitos = String(cnpj || "").replace(/\D/g, "");
    if (digitos.length === 14) {
        return digitos.replace(
            /(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/,
            "$1.$2.$3/$4-$5"
        );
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

class EmpresaService {
    static async completarPerfil(id_usuario, dados) {
        const {
            razao_social,
            tipo_empresa,
            porte,
            unidade
        } = dados;

        const {
            nome_fantasia,
            cnpj,
            tipo_unidade,
            endereco
        } = unidade;

        const {
            logradouro,
            numero,
            complemento,
            bairro,
            cidade,
            estado,
            cep
        } = endereco;

        const razao_socialLimpo = razao_social.trim().slice(0, 255);
        const tipo_empresaLimpo = tipo_empresa.trim().slice(0, 100);
        const porteLimpo = porte.trim();
        const nome_fantasiaLimpo = nome_fantasia.trim().slice(0, 150);
        const cnpjLimpo = formatarCNPJ(cnpj);
        const tipo_unidadeLimpo = (tipo_unidade || "Matriz").trim();
        const logradouroLimpo = logradouro.trim().slice(0, 150);
        const numeroLimpo = numero.trim().slice(0, 10);
        const bairroLimpo = bairro.trim().slice(0, 100);
        const cidadeLimpo = cidade.trim().slice(0, 100);
        const estadoLimpo = estado.trim().toUpperCase().slice(0, 2);
        const cepLimpo = formatarCEP(cep);

        if (!razao_socialLimpo || !tipo_empresaLimpo || !porteLimpo || !nome_fantasiaLimpo || !cnpjLimpo || !tipo_unidadeLimpo ||
            !logradouroLimpo || !numeroLimpo || !bairroLimpo || !cidadeLimpo || !estadoLimpo || !cepLimpo) {
            throw new Error("Todos os campos da unidade devem ser preenchidos!");
        }

        const empresaExistente = await EmpresaModel.buscarPorUsuarioPerfilEmpresa(id_usuario);

        if (empresaExistente) {
            throw new Error("O perfil dessa empresa já foi cadastrado!");
        }

        const empresa = await EmpresaModel.criar(id_usuario, {
            razao_social: razao_socialLimpo,
            tipo_empresa: tipo_empresaLimpo,
            porte: porteLimpo
        });

        let enderecoCriado = null;

        try {
            enderecoCriado = await EnderecoModel.criar({
                logradouro: logradouroLimpo,
                numero: numeroLimpo,
                complemento: complemento?.trim()?.slice(0, 100) || null,
                bairro: bairroLimpo,
                cidade: cidadeLimpo,
                estado: estadoLimpo,
                cep: cepLimpo
            });

            const unidadeCriada = await UnidadeModel.criar(
                empresa.id_empresa,
                enderecoCriado.id_endereco,
                {
                    nome_fantasia: nome_fantasiaLimpo,
                    cnpj: cnpjLimpo,
                    tipo_unidade: tipo_unidadeLimpo
                }
            );

            return {
                empresa,
                unidade: unidadeCriada,
                endereco: enderecoCriado
            };
        } catch (error) {
            if (enderecoCriado) {
                await EnderecoModel.excluir(enderecoCriado.id_endereco);
            }
            await EmpresaModel.excluir(empresa.id_empresa);
            throw error;
        }
    }
}

export default EmpresaService;