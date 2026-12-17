import TelefoneModel from "../models/telefoneModel.js";
import { normalizarTelefones } from "../validators/telefoneValidator.js";
import { validarCNPJ, normalizarCNPJ, mascararCNPJ } from "../view/utils/cnpj.js";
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
            unidadeBanco = Array.isArray(unidades) && unidades.length > 0 ? unidades.find(u => (u.tipo_estabelecimento || u.tipo_unidade) === "Matriz") || null : null;

            if (unidadeBanco?.id_endereco) {
                enderecoBanco = await EnderecoModel.buscarPorId(unidadeBanco.id_endereco);
            }
        }

        const vinculosTel = await TelefoneModel.listar(idUsuario);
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

        if (telefones.length === 0 && !empresaBanco) {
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
            unidade: "Matriz",
            tipoEmpresa: empresaBanco?.tipo_empresa || metadata.tipoEmpresa || metadata.tipo || "",
            porteEmpresa: empresaBanco?.porte || metadata.porteEmpresa || metadata.porte || "",
            telefones,
            cep: enderecoBanco?.cep || metadata.cep || "",
            logradouro: enderecoBanco?.logradouro || metadata.logradouro || metadata.endereco || "",
            numero: enderecoBanco?.numero || metadata.numero || "",
            complemento: enderecoBanco ? (enderecoBanco.complemento || "") : (metadata.complemento || ""),
            bairro: enderecoBanco?.bairro || metadata.bairro || "",
            cidade: enderecoBanco?.cidade || metadata.cidade || "",
            estado: enderecoBanco?.estado || metadata.estado || "SP"
        };
    }

    static async salvarDadosEmpresa(usuarioAuth, dados) {
        const idUsuario = usuarioAuth.id;
        const metadataAtual = usuarioAuth.user_metadata || {};

        const razaoSocial = String(dados.razaoSocial || "").trim();
        const nomeFantasia = String(dados.nomeFantasia || razaoSocial).trim();
        const cnpjLimpo = normalizarCNPJ(dados.cnpj);
        const tipoEstabelecimento = "Matriz";
        if (dados.unidade !== undefined && dados.unidade !== tipoEstabelecimento) {
            throw new Error("O perfil empresarial corresponde à matriz. Altere filiais na gestão de unidades.");
        }
        const tipoEmpresa = String(dados.tipoEmpresa || "").trim();
        const portes = { 'Microempresa': 'ME', 'Pequena': 'EPP', 'Pequeno porte': 'EPP', 'Média': 'Médio Porte', 'Médio porte': 'Médio Porte', 'Grande': 'Grande Porte', 'Grande porte': 'Grande Porte' };
        const porte = portes[dados.porteEmpresa] || dados.porteEmpresa;
        if (!razaoSocial || !nomeFantasia || !validarCNPJ(dados.cnpj) || !tipoEmpresa || !['MEI', 'ME', 'EPP', 'Médio Porte', 'Grande Porte'].includes(porte)) {
            throw new Error('Informe razão social, nome fantasia, CNPJ, tipo e porte válidos.');
        }

        const telefonesValidados = dados.telefones === undefined ? null : normalizarTelefones(dados.telefones);
        if (![dados.logradouro, dados.numero, dados.bairro, dados.cidade].every(v => String(v || "").trim()) || !/^[A-Z]{2}$/i.test(dados.estado || '') || limparDigitos(dados.cep).length !== 8) {
            throw new Error('Preencha o endereço completo.');
        }
        const dadosEndereco = {
            logradouro: String(dados.logradouro || "").trim(),
            numero: String(dados.numero || "").trim(),
            complemento: String(dados.complemento || "").trim() || null,
            bairro: String(dados.bairro || "").trim(),
            cidade: String(dados.cidade || "").trim(),
            estado: String(dados.estado || "SP").trim().slice(0, 2).toUpperCase(),
            cep: limparDigitos(dados.cep, 8).replace(/^(\d{5})(\d{3})$/, "$1-$2")
        };

        try { await EmpresaModel.salvarTransacao(idUsuario, { razao_social:razaoSocial, tipo_empresa:tipoEmpresa, porte }, {
            nome_fantasia:nomeFantasia || razaoSocial, cnpj:cnpjLimpo
        }, dadosEndereco, telefonesValidados); }
        catch (err) {
            if (err.code === '23505' && /cnpj/i.test(err.message || '')) throw new Error('Este CNPJ já está vinculado a outra unidade.');
            throw err;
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
            telefones: telefonesValidados || metadataAtual.telefones || [],
            cep: dadosEndereco.cep,
            logradouro: dadosEndereco.logradouro,
            numero: dadosEndereco.numero,
            complemento: dadosEndereco.complemento || "",
            bairro: dadosEndereco.bairro,
            cidade: dadosEndereco.cidade,
            estado: dadosEndereco.estado,
            perfil: "empresa"
        };

        // O banco é a fonte oficial. Falha nos metadados não desfaz dados já confirmados.
        const { error: erroMetadata } = await supabaseAdmin.auth.admin.updateUserById(idUsuario, { user_metadata: novoMetadata });
        if (erroMetadata) console.error('Falha ao sincronizar metadados da empresa', erroMetadata.code);

        return this.obterDadosEmpresa({ ...usuarioAuth, user_metadata: novoMetadata });
    }

    static async completarPerfil(idUsuario, dados) {
        const { data } = await supabaseAdmin.auth.admin.getUserById(idUsuario);
        if (!data?.user) throw new Error('Usuário não encontrado.');
        const endereco = dados.endereco || dados.unidade?.endereco || {};
        const telefone = String(dados.telefone || '').replace(/\D/g, '');
        const digitos = telefone.length > 11 && telefone.startsWith('55') ? telefone.slice(2) : telefone;
        return this.salvarDadosEmpresa(data.user, {
            ...endereco,
            razaoSocial: dados.razao_social || dados.razaoSocial,
            nomeFantasia: dados.nome_fantasia || dados.nomeFantasia || dados.unidade?.nome_fantasia,
            cnpj: dados.cnpj || dados.unidade?.cnpj,
            tipoEmpresa: dados.tipo_empresa || dados.tipoEmpresa,
            porteEmpresa: dados.porte || dados.porteEmpresa,
            unidade: 'Matriz',
            telefones: dados.telefones || (digitos ? [{ ddi: '55', ddd: digitos.slice(0, 2), numero: digitos.slice(2), tipoTelefone: dados.tipo_telefone || 'Comercial' }] : [])
        });
    }
}

export default EmpresaService;