import AuthService from "../services/authService.js";

function erroDeAutenticacao(mensagem = "") {
    const texto = String(mensagem || "").toLowerCase();
    return (
        texto.includes("não autenticado") ||
        texto.includes("nao autenticado") ||
        texto.includes("token") ||
        texto.includes("jwt") ||
        texto.includes("sessão") ||
        texto.includes("sessao")
    );
}

class AuthController {
    static async login(req, res) {
        const { email, senha } = req.body;

        if (!email || !senha) {
            return res.status(400).json({ erro: "E-mail e senha são obrigatórios." });
        }

        try {
            const resultado = await AuthService.login(email, senha);
            return res.status(200).json({
                mensagem: "Login realizado com sucesso!",
                token: resultado.token,
                session: resultado.session,
                user: resultado.user
            });
        } catch (err) {
            return res.status(401).json({ erro: err.message || "Credenciais inválidas." });
        }
    }

    static async loginOAuth(req, res) {
        const { provider, redirectTo } = req.body;
        const provedoresPermitidos = {
            google: "google",
            microsoft: "azure",
            azure: "azure"
        };

        const providerSupabase = provedoresPermitidos[String(provider || "").toLowerCase()];
        if (!providerSupabase) {
            return res.status(400).json({ erro: "Provedor social inválido." });
        }

        try {
            const resultado = await AuthService.loginOAuth(providerSupabase, redirectTo);
            return res.status(200).json({
                url: resultado.url
            });
        } catch (err) {
            return res.status(400).json({ erro: err.message || "Erro ao iniciar login social." });
        }
    }

    static async sincronizarPerfilOAuth(req, res) {
        const usuarioAuth = req.usuario || req.user;
        const idUsuario = usuarioAuth?.id;
        const emailUsuario = usuarioAuth?.email || null;
        const perfilBruto = req.body?.perfil_usuario || req.body?.perfil || req.body?.perfilSelecionado;

        if (!idUsuario) {
            return res.status(401).json({ erro: "Usuário OAuth não autenticado." });
        }

        try {
            const resultado = await AuthService.sincronizarPerfilOAuth({
                id_usuario: idUsuario,
                email: emailUsuario,
                perfil_usuario: perfilBruto,
                userMetadata: usuarioAuth?.user_metadata || {}
            });

            return res.status(200).json({
                mensagem: "Perfil OAuth sincronizado com sucesso!",
                usuario: resultado.usuario,
                perfil_usuario: resultado.perfil_usuario,
                cadastro_completo: resultado.cadastro_completo,
                rota_destino: resultado.rota_destino
            });
        } catch (err) {
            const status = erroDeAutenticacao(err.message) ? 401 : 400;
            return res.status(status).json({
                erro: err.message || "Erro ao sincronizar perfil do usuário OAuth."
            });
        }
    }

    static async cadastrarCandidato(req, res) {
        const {
            nome,
            nomeCompleto,
            email,
            senha,
            cpf,
            telefone,
            data_nascimento,
            endereco
        } = req.body;

        const nomeFinal = String(nome || nomeCompleto || "").trim();

        if (!nomeFinal || !email || !senha || !cpf || !telefone || !data_nascimento) {
            return res.status(400).json({
                erro: "Preencha todos os dados pessoais obrigatórios."
            });
        }

        if (
            !endereco ||
            !endereco.logradouro ||
            !endereco.numero ||
            !endereco.bairro ||
            !endereco.cidade ||
            !endereco.estado ||
            !endereco.cep
        ) {
            return res.status(400).json({
                erro: "Preencha todos os campos obrigatórios de endereço."
            });
        }

        try {
            const payloadNormalizado = {
                ...req.body,
                nome: nomeFinal
            };

            const resultado = await AuthService.cadastrarCandidato(payloadNormalizado);
            return res.status(201).json({
                mensagem: "Cadastro realizado com sucesso!",
                token: resultado.token,
                session: resultado.session,
                user: resultado.user,
                candidato: resultado.candidato
            });
        } catch (err) {
            return res.status(400).json({ erro: err.message || "Erro ao cadastrar." });
        }
    }

    static async completarPerfilCandidato(req, res) {
        const usuarioAuth = req.usuario || req.user;
        const idUsuario = usuarioAuth?.id;
        if (!idUsuario) {
            return res.status(401).json({ erro: "Usuário não autenticado." });
        }

        const {
            nome,
            nomeCompleto,
            cpf,
            telefone,
            data_nascimento,
            endereco
        } = req.body;

        const nomeFinal = String(nome || nomeCompleto || "").trim();

        if (!nomeFinal || !cpf || !telefone || !data_nascimento) {
            return res.status(400).json({
                erro: "Preencha todos os dados pessoais obrigatórios."
            });
        }

        if (
            !endereco ||
            !endereco.logradouro ||
            !endereco.numero ||
            !endereco.bairro ||
            !endereco.cidade ||
            !endereco.estado ||
            !endereco.cep
        ) {
            return res.status(400).json({
                erro: "Preencha todos os campos obrigatórios de endereço."
            });
        }

        try {
            const resultado = await AuthService.completarPerfilCandidato(idUsuario, {
                ...req.body,
                nome: nomeFinal,
                email: usuarioAuth?.email || req.body?.email || ""
            });

            return res.status(201).json({
                mensagem: "Cadastro de candidato completado com sucesso!",
                user: resultado.user,
                candidato: resultado.candidato
            });
        } catch (err) {
            const status = erroDeAutenticacao(err.message) ? 401 : 400;
            return res.status(status).json({
                erro: err.message || "Erro ao completar perfil do candidato."
            });
        }
    }

    static async completarPerfilEmpresa(req, res) {
        const usuarioAuth = req.usuario || req.user;
        const idUsuario = usuarioAuth?.id;
        if (!idUsuario) {
            return res.status(401).json({ erro: "Usuário não autenticado." });
        }

        const razaoSocial = String(req.body?.razao_social || req.body?.nomeEmpresa || "").trim();
        const cnpj = String(req.body?.cnpj || "").trim();

        if (!razaoSocial || !cnpj) {
            return res.status(400).json({
                erro: "Preencha os dados obrigatórios da empresa."
            });
        }

        try {
            const resultado = await AuthService.completarPerfilEmpresa(idUsuario, {
                ...req.body,
                email: usuarioAuth?.email || req.body?.email || ""
            });

            return res.status(201).json({
                mensagem: "Cadastro de empresa completado com sucesso!",
                user: resultado.user,
                empresa: resultado.empresa
            });
        } catch (err) {
            const status = erroDeAutenticacao(err.message) ? 401 : 400;
            return res.status(status).json({
                erro: err.message || "Erro ao completar perfil da empresa."
            });
        }
    }

    static async cadastrarEmpresa(req, res) {
        const { email, senha, nomeEmpresa, cnpj } = req.body;

        if (!email || !senha || !nomeEmpresa || !cnpj) {
            return res.status(400).json({ erro: "Dados obrigatórios da empresa não preenchidos." });
        }

        try {
            const resultado = await AuthService.cadastrarEmpresa(req.body);
            return res.status(201).json({
                mensagem: "Empresa cadastrada com sucesso!",
                token: resultado.token,
                session: resultado.session,
                user: resultado.user
            });
        } catch (err) {
            return res.status(400).json({ erro: err.message || "Erro ao cadastrar empresa." });
        }
    }

    static async atualizarDadosEmpresa(req, res) {
        const usuarioAuth = req.usuario || req.user;
        try {
            const resultado = await AuthService.atualizarDadosEmpresa(usuarioAuth, req.body);
            return res.status(200).json({
                mensagem: "Dados da empresa atualizados com sucesso!",
                user: resultado.user
            });
        } catch (err) {
            return res.status(400).json({ erro: err.message || "Erro ao atualizar dados da empresa." });
        }
    }

    static async alterarSenha(req, res) {
        const usuarioAuth = req.usuario || req.user;
        const { novaSenha, confirmarSenha } = req.body;

        if (!novaSenha || !confirmarSenha) {
            return res.status(400).json({ erro: "Preencha a nova senha e a confirmação." });
        }

        if (novaSenha !== confirmarSenha) {
            return res.status(400).json({ erro: "A confirmação da senha não coincide com a nova senha." });
        }

        try {
            const resultado = await AuthService.alterarSenhaLogado(usuarioAuth?.id, novaSenha);
            return res.status(200).json(resultado);
        } catch (err) {
            return res.status(400).json({ erro: err.message || "Erro ao alterar senha." });
        }
    }
}

export default AuthController;