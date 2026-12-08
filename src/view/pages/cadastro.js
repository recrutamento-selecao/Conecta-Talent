import { criarStepper } from "../components/stepper.js";

const ETAPAS_CANDIDATO = [
    { id: 1, titulo: "Dados pessoais" },
    { id: 2, titulo: "Endereço e perfil" }
];

const renderCadastroPage = (navegarParaLogin) => {
    let etapaAtual = 1;

    const estadoCandidato = {
        dadosPessoais: {
            nome: "",
            email: "",
            cpf: "",
            telefone: "",
            senha: "",
            confirmarSenha: ""
        },
        complementares: {
            data_nascimento: "",
            linkedin: "",
            url_portfolio: "",
            cep: "",
            logradouro: "",
            numero: "",
            complemento: "",
            bairro: "",
            cidade: "",
            estado: ""
        }
    };

    const irParaLogin = () => {
        if (typeof navegarParaLogin === "function") {
            navegarParaLogin();
        } else {
            window.location.hash = "#login";
        }
    };

    const container = document.createElement("div");
    container.className = "cadastro-container";

    const painelEsquerdo = document.createElement("div");
    painelEsquerdo.className = "cadastro-banner";

    const imagem = document.createElement("img");
    imagem.src = "/assets/images/banner-cadastro.png";
    imagem.alt = "ConectaTalent - Sua carreira começa aqui";
    painelEsquerdo.appendChild(imagem);

    const painelDireito = document.createElement("div");
    painelDireito.className = "cadastro-painel";

    const navegacao = document.createElement("div");
    navegacao.className = "cadastro-navegacao";

    const voltar = document.createElement("a");
    voltar.href = "#home";
    voltar.textContent = "← Voltar";
    voltar.addEventListener("click", (event) => {
        event.preventDefault();
        if (etapaAtual === 2) {
            etapaAtual = 1;
            renderizarEtapa();
        } else {
            window.location.hash = "#home";
        }
    });

    const entrar = document.createElement("div");
    entrar.className = "cadastro-entrar";
    entrar.innerHTML = 'Já tem uma conta? <a href="#login" class="linkNav">Entrar</a>';
    entrar.querySelector("a").addEventListener("click", (event) => {
        event.preventDefault();
        irParaLogin();
    });

    navegacao.append(voltar, entrar);

    const card = document.createElement("div");
    card.className = "cadastro-card";

    function ativarOlhoSenha(form) {
        form.querySelectorAll(".btn-olho-senha").forEach((btn) => {
            btn.addEventListener("click", () => {
                const input = form.querySelector(`input[name="${btn.dataset.alvo}"]`);
                const icone = btn.querySelector("img");
                if (input.type === "password") {
                    input.type = "text";
                    icone.src = "/assets/icons/eye.svg";
                } else {
                    input.type = "password";
                    icone.src = "/assets/icons/eye-slash.svg";
                }
            });
        });
    }

    function renderizarEtapa() {
        card.innerHTML = "";

        const titulo = document.createElement("h1");
        titulo.textContent = "Cadastro de candidato";

        const descricao = document.createElement("p");
        descricao.className = "cadastro-descricao";
        descricao.textContent = "É rápido e fácil. Em poucos passos você já estará pronto para encontrar grandes oportunidades.";

        const stepperWrapper = document.createElement("div");
        stepperWrapper.className = "cadastro-stepper-wrapper";
        const stepper = criarStepper({
            etapas: ETAPAS_CANDIDATO,
            etapaAtual: etapaAtual,
            onChange: (novaEtapa) => {
                etapaAtual = novaEtapa;
                renderizarEtapa();
            }
        });
        stepperWrapper.appendChild(stepper);

        const secaoHeader = document.createElement("div");
        secaoHeader.className = "secao-subtitulo-box";
        secaoHeader.innerHTML = etapaAtual === 1
            ? `
                <div class="secao-icone-circulo">
                    <img src="/assets/icons/people.svg" alt="" width="20" height="20">
                </div>
                <div>
                    <h2>Dados pessoais</h2>
                    <p>Informe seus dados básicos para criar sua conta.</p>
                </div>
            `
            : `
                <div class="secao-icone-circulo">
                    <img src="/assets/icons/geo-alt-cinza.svg" alt="" width="20" height="20">
                </div>
                <div>
                    <h2>Endereço e perfil</h2>
                    <p>Informe sua data de nascimento, links profissionais e endereço.</p>
                </div>
            `;

        card.append(titulo, descricao, stepperWrapper, secaoHeader);

        if (etapaAtual === 1) {
            const form1 = document.createElement("form");
            form1.innerHTML = `
                <div class="cadastro-grid">
                    <div class="campo-bloco">
                        <label>Nome completo <span class="asterisco">*</span></label>
                        <div class="input-com-icone">
                            <span class="icone-prefixo"><img src="/assets/icons/person-cinza.svg" alt="" width="16"></span>
                            <input type="text" name="nome" value="${estadoCandidato.dadosPessoais.nome}" required>
                        </div>
                    </div>
                    <div class="campo-bloco">
                        <label>E-mail <span class="asterisco">*</span></label>
                        <div class="input-com-icone">
                            <span class="icone-prefixo"><img src="/assets/icons/envelope-cinza.svg" alt="" width="16"></span>
                            <input type="email" name="email" value="${estadoCandidato.dadosPessoais.email}" required>
                        </div>
                    </div>
                    <div class="campo-bloco">
                        <label>CPF <span class="asterisco">*</span></label>
                        <div class="input-com-icone">
                            <span class="icone-prefixo"><img src="/assets/icons/file-earmark-text-cinza.svg" alt="" width="16"></span>
                            <input type="text" name="cpf" value="${estadoCandidato.dadosPessoais.cpf}" required>
                        </div>
                    </div>
                    <div class="campo-bloco">
                        <label>Telefone <span class="asterisco">*</span></label>
                        <div class="input-com-icone">
                            <span class="icone-prefixo"><img src="/assets/icons/telephone-cinza.svg" alt="" width="16"></span>
                            <input type="tel" name="telefone" value="${estadoCandidato.dadosPessoais.telefone}" required>
                        </div>
                    </div>
                    <div class="campo-bloco">
                        <label>Senha <span class="asterisco">*</span></label>
                        <div class="input-com-icone">
                            <span class="icone-prefixo"><img src="/assets/icons/lock-cinza.svg" alt="" width="16"></span>
                            <input type="password" name="senha" value="${estadoCandidato.dadosPessoais.senha}" required>
                            <button type="button" class="btn-olho-senha" data-alvo="senha">
                                <img src="/assets/icons/eye-slash.svg" alt="" width="16">
                            </button>
                        </div>
                    </div>
                    <div class="campo-bloco">
                        <label>Confirmar senha <span class="asterisco">*</span></label>
                        <div class="input-com-icone">
                            <span class="icone-prefixo"><img src="/assets/icons/lock-cinza.svg" alt="" width="16"></span>
                            <input type="password" name="confirmarSenha" value="${estadoCandidato.dadosPessoais.confirmarSenha}" required>
                            <button type="button" class="btn-olho-senha" data-alvo="confirmarSenha">
                                <img src="/assets/icons/eye-slash.svg" alt="" width="16">
                            </button>
                        </div>
                    </div>
                </div>

                <div class="cadastro-rodape-botoes">
                    <button type="submit" class="btn-primario-cadastro">Continuar</button>
                </div>
            `;

            ativarOlhoSenha(form1);

            form1.addEventListener("submit", (event) => {
                event.preventDefault();
                const dados = Object.fromEntries(new FormData(form1).entries());

                if (dados.senha !== dados.confirmarSenha) {
                    alert("As senhas não coincidem!");
                    return;
                }

                estadoCandidato.dadosPessoais = dados;
                etapaAtual = 2;
                renderizarEtapa();
            });

            card.appendChild(form1);
        } else {
            const form2 = document.createElement("form");
            form2.innerHTML = `
                <div class="cadastro-grid">
                    <div class="campo-bloco">
                        <label>Data de nascimento <span class="asterisco">*</span></label>
                        <div class="input-com-icone">
                            <span class="icone-prefixo"><img src="/assets/icons/file-earmark-text-cinza.svg" alt="" width="16"></span>
                            <input type="date" name="data_nascimento" value="${estadoCandidato.complementares.data_nascimento}" required>
                        </div>
                    </div>
                    <div class="campo-bloco">
                        <label>LinkedIn</label>
                        <div class="input-com-icone">
                            <span class="icone-prefixo"><img src="/assets/icons/person-cinza.svg" alt="" width="16"></span>
                            <input type="url" name="linkedin" placeholder="https://linkedin.com/in/..." value="${estadoCandidato.complementares.linkedin}">
                        </div>
                    </div>
                    <div class="campo-bloco">
                        <label>URL do Portfólio</label>
                        <div class="input-com-icone">
                            <span class="icone-prefixo"><img src="/assets/icons/file-earmark-text-cinza.svg" alt="" width="16"></span>
                            <input type="url" name="url_portfolio" placeholder="https://github.com/..." value="${estadoCandidato.complementares.url_portfolio}">
                        </div>
                    </div>
                    <div class="campo-bloco">
                        <label>CEP <span class="asterisco">*</span></label>
                        <div class="input-com-icone">
                            <span class="icone-prefixo"><img src="/assets/icons/mailbox-cinza.svg" alt="" width="16"></span>
                            <input type="text" name="cep" value="${estadoCandidato.complementares.cep}" required>
                        </div>
                    </div>
                    <div class="campo-bloco">
                        <label>Logradouro (Rua/Av.) <span class="asterisco">*</span></label>
                        <div class="input-com-icone">
                            <span class="icone-prefixo"><img src="/assets/icons/geo-alt-cinza.svg" alt="" width="16"></span>
                            <input type="text" name="logradouro" value="${estadoCandidato.complementares.logradouro}" required>
                        </div>
                    </div>
                    <div class="campo-bloco">
                        <label>Número <span class="asterisco">*</span></label>
                        <div class="input-com-icone">
                            <span class="icone-prefixo"><img src="/assets/icons/geo-alt-cinza.svg" alt="" width="16"></span>
                            <input type="text" name="numero" value="${estadoCandidato.complementares.numero}" required>
                        </div>
                    </div>
                    <div class="campo-bloco">
                        <label>Complemento</label>
                        <div class="input-com-icone">
                            <span class="icone-prefixo"><img src="/assets/icons/geo-alt-cinza.svg" alt="" width="16"></span>
                            <input type="text" name="complemento" value="${estadoCandidato.complementares.complemento}">
                        </div>
                    </div>
                    <div class="campo-bloco">
                        <label>Bairro <span class="asterisco">*</span></label>
                        <div class="input-com-icone">
                            <span class="icone-prefixo"><img src="/assets/icons/geo-alt-cinza.svg" alt="" width="16"></span>
                            <input type="text" name="bairro" value="${estadoCandidato.complementares.bairro}" required>
                        </div>
                    </div>
                    <div class="campo-bloco">
                        <label>Cidade <span class="asterisco">*</span></label>
                        <div class="input-com-icone">
                            <span class="icone-prefixo"><img src="/assets/icons/geo-alt-cinza.svg" alt="" width="16"></span>
                            <input type="text" name="cidade" value="${estadoCandidato.complementares.cidade}" required>
                        </div>
                    </div>
                    <div class="campo-bloco">
                        <label>Estado (UF) <span class="asterisco">*</span></label>
                        <div class="input-com-icone">
                            <span class="icone-prefixo"><img src="/assets/icons/geo-alt-cinza.svg" alt="" width="16"></span>
                            <input type="text" name="estado" maxlength="2" placeholder="Ex: SP" value="${estadoCandidato.complementares.estado}" required>
                        </div>
                    </div>
                </div>

                <label class="cadastro-termos">
                    <input type="checkbox" name="termos" required>
                    <span>Li e concordo com os <a href="#">Termos de uso</a> e a <a href="#">Política de privacidade</a> do Conecta Talent</span>
                </label>

                <div class="cadastro-rodape-botoes entre-extremos">
                    <button type="button" id="btn-voltar-etapa1" class="btn-secundario-cadastro">Voltar</button>
                    <button type="submit" class="btn-primario-cadastro">Finalizar cadastro</button>
                </div>
            `;

            form2.querySelector("#btn-voltar-etapa1").addEventListener("click", () => {
                estadoCandidato.complementares = Object.fromEntries(new FormData(form2).entries());
                etapaAtual = 1;
                renderizarEtapa();
            });

            form2.addEventListener("submit", async (event) => {
                event.preventDefault();
                estadoCandidato.complementares = Object.fromEntries(new FormData(form2).entries());

                const payload = {
                    nome: estadoCandidato.dadosPessoais.nome,
                    email: estadoCandidato.dadosPessoais.email,
                    cpf: estadoCandidato.dadosPessoais.cpf,
                    telefone: estadoCandidato.dadosPessoais.telefone,
                    senha: estadoCandidato.dadosPessoais.senha,
                    data_nascimento: estadoCandidato.complementares.data_nascimento,
                    linkedin: estadoCandidato.complementares.linkedin || null,
                    url_portfolio: estadoCandidato.complementares.url_portfolio || null,
                    endereco: {
                        cep: estadoCandidato.complementares.cep,
                        logradouro: estadoCandidato.complementares.logradouro,
                        numero: estadoCandidato.complementares.numero,
                        complemento: estadoCandidato.complementares.complemento || null,
                        bairro: estadoCandidato.complementares.bairro,
                        cidade: estadoCandidato.complementares.cidade,
                        estado: estadoCandidato.complementares.estado
                    }
                };

                try {
                    const resultado = await fetch("/autenticacao/cadastro/candidato", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(payload)
                    });

                    const resposta = await resultado.json();

                    if (resultado.ok) {
                        const token = resposta.token || resposta.session?.access_token;
                        if (token) {
                            localStorage.setItem("token", token);
                        }
                        alert("Cadastro realizado com sucesso!");
                        irParaLogin();
                    } else {
                        alert(resposta.erro || "Erro ao realizar cadastro!");
                    }
                } catch (erro) {
                    alert("Erro ao conectar com o servidor!");
                }
            });

            card.appendChild(form2);
        }
    }

    renderizarEtapa();

    painelDireito.append(navegacao, card);
    container.append(painelEsquerdo, painelDireito);

    return container;
};

export default renderCadastroPage;