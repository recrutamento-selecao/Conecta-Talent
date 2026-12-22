import { validarCNPJ } from '../view/utils/cnpj.js';
import EmpresaModel from '../models/empresaModel.js';

function erro(msg, status = 400) {
    return Object.assign(new Error(msg), { status });
}

function validarEmpresaOAuth(usuario) {
    const provedores = [
        ...(usuario?.app_metadata?.providers || []),
        ...(usuario?.identities || []).map((i) => i.provider),
        usuario?.app_metadata?.provider
    ];
    if (
        !usuario?.id ||
        !usuario?.email ||
        !usuario?.email_confirmed_at ||
        !provedores.some((p) => ['google', 'azure'].includes(p))
    ) {
        throw erro('Autentique-se com uma conta Google ou Microsoft com e-mail confirmado.', 403);
    }
}

export class OAuthEmpresaService {
    constructor({ usuarioModel, empresaService, authAdmin }) {
        this.usuarioModel = usuarioModel;
        this.empresaService = empresaService;
        this.authAdmin = authAdmin;
    }

    async status(usuarioAuth) {
        validarEmpresaOAuth(usuarioAuth);
        const idUsuario = usuarioAuth.id;

        const perfil = await this.usuarioModel.buscarPorId(idUsuario);
        if (perfil && (perfil.perfil_usuario !== 'Empresa' || perfil.ativo !== true)) {
            throw erro('Esta conta não está habilitada para o acesso social de empresa. Use o acesso do seu perfil.', 409);
        }

        const empresa = await EmpresaModel.buscarPorUsuarioPerfilEmpresa(idUsuario);
        if (empresa && !perfil) {
            throw erro('Cadastro empresarial inconsistente. Procure o suporte.', 409);
        }

        const cadastroCompleto = Boolean(perfil && empresa?.id_empresa);

        return {
            cadastro_completo: cadastroCompleto,
            user: {
                id: usuarioAuth.id,
                email: usuarioAuth.email,
                user_metadata: {
                    ...(usuarioAuth.user_metadata || {}),
                    name: empresa?.razao_social || usuarioAuth.user_metadata?.full_name || usuarioAuth.user_metadata?.name || '',
                    display_name: empresa?.razao_social || usuarioAuth.user_metadata?.full_name || usuarioAuth.user_metadata?.name || ''
                },
                ...(cadastroCompleto ? { perfil_usuario: 'Empresa', perfil: 'empresa' } : {})
            }
        };
    }

    async completar(usuarioAuth, dados) {
        const anterior = await this.status(usuarioAuth);
        if (anterior.cadastro_completo) return anterior;

        const idUsuario = usuarioAuth.id;
        const razaoSocial = String(dados.razao_social || dados.razaoSocial || dados.nomeEmpresa || '').trim();
        const cnpj = String(dados.cnpj || dados.unidade?.cnpj || '').trim();

        if (!razaoSocial || !validarCNPJ(cnpj)) {
            throw erro('Informe razão social e um CNPJ válido.', 400);
        }

        const perfilExistente = await this.usuarioModel.buscarPorId(idUsuario);
        if (!perfilExistente) {
            await this.usuarioModel.criar(idUsuario, 'Empresa');
        }

        await this.empresaService.completarPerfil(idUsuario, {
            razao_social: razaoSocial,
            nome_fantasia: dados.nome_fantasia || dados.nomeFantasia || dados.unidade?.nome_fantasia || razaoSocial,
            cnpj,
            tipo_empresa: dados.tipo_empresa || dados.tipoEmpresa,
            porte: dados.porte || dados.porteEmpresa,
            telefone: dados.telefone,
            telefones: dados.telefones,
            tipo_telefone: dados.tipo_telefone || 'Comercial',
            endereco: dados.endereco || dados.unidade?.endereco
        });

        if (this.authAdmin?.updateUserById) {
            await this.authAdmin.updateUserById(idUsuario, {
                user_metadata: {
                    ...(usuarioAuth.user_metadata || {}),
                    name: razaoSocial,
                    full_name: razaoSocial,
                    display_name: razaoSocial,
                    nomeEmpresa: razaoSocial,
                    razaoSocial,
                    perfil: 'empresa'
                }
            }).catch(() => {});
        }

        return this.status(usuarioAuth);
    }
}