import AuthService from "../services/authService.js";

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
                user: resultado.user,
                usuario: resultado.user,
                perfil_usuario: resultado.user?.perfil_usuario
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
        try {
            const resultado = await AuthService.atualizarDadosEmpresa(req.usuario, req.body);
            return res.status(200).json({
                mensagem: "Dados da empresa atualizados com sucesso!",
                dados: resultado
            });
        } catch (err) {
            return res.status(400).json({ erro: err.message || "Erro ao atualizar dados da empresa." });
        }
    }

    static async alterarSenha(req, res) {
        const { senhaAtual, novaSenha, confirmarSenha } = req.body || {};

        if (![senhaAtual, novaSenha, confirmarSenha].every(s => typeof s === "string" && s.length > 0)) {
            return res.status(400).json({ erro: "Preencha a senha atual, a nova senha e a confirmação." });
        }

        if (novaSenha !== confirmarSenha) {
            return res.status(400).json({ erro: "A confirmação da senha não coincide com a nova senha." });
        }

        try {
            const resultado = await AuthService.alterarSenhaLogado(req.usuario, senhaAtual, novaSenha);
            return res.status(200).json(resultado);
        } catch (err) {
            return res.status(400).json({ erro: err.message || "Erro ao alterar senha." });
        }
    }
}

export default AuthController;