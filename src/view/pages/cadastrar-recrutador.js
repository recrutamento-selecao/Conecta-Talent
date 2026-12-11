function renderCadastrarRecrutadorPage() {
    const container = document.createElement("div");
    container.className = "pagina-empresa-layout";

    container.innerHTML = `
        <aside class="sidebar-empresa">
            <div class="sidebar-empresa-topo">
                <a href="#dashboard-empresa" title="Conecta Talent" class="sidebar-logo-link">
                    <img src="/assets/images/icone-logo.png" alt="Logo" class="sidebar-logo-img">
                </a>
                <nav class="sidebar-nav">
                    <a href="#dashboard-empresa" title="Início" class="sidebar-nav-item">
                        <img src="/assets/icons/home.svg" alt="Início" class="icone-branco">
                    </a>
                    <a href="#gerenciar-recrutadores" title="Recrutadores" class="sidebar-nav-item ativo">
                        <img src="/assets/icons/users-branco.svg" alt="Recrutadores">
                    </a>
                    <a href="#gerenciar-vagas" title="Vagas" class="sidebar-nav-item">
                        <img src="/assets/icons/clipboard-text-branco.svg" alt="Vagas">
                    </a>
                    <a href="#candidaturas-recebidas-empresa" title="Candidaturas" class="sidebar-nav-item">
                        <img src="/assets/icons/file-description-branco.svg" alt="Candidaturas">
                    </a>
                    <a href="#meus-dados-empresa" title="Configurações" class="sidebar-nav-item">
                        <img src="/assets/icons/settings-branco.svg" alt="Configurações">
                    </a>
                </nav>
            </div>

            <div class="sidebar-empresa-rodape">
                <a href="#meus-dados-empresa" title="Perfil da Empresa" class="sidebar-perfil-link">
                    <img src="/assets/icons/user-circle-branco.svg" alt="Perfil">
                </a>
                <button type="button" id="btn-sair-sidebar" class="btn-sair-sidebar">
                    <img src="/assets/icons/logout.svg" alt="Sair" class="icone-branco">
                    <span>Sair</span>
                </button>
            </div>
        </aside>

        <main class="conteudo-adicionar-recrutador">
            <div class="topbar-trilha">
                <span>Recrutadores</span>
                <span>&gt;</span>
                <a href="#gerenciar-recrutadores">Gerenciar recrutador</a>
                <span>&gt;</span>
                <strong>Adicionar recrutador</strong>
            </div>

            <nav class="breadcrumb-recrutador">
                Início &rsaquo; Recrutadores &rsaquo; <strong>Adicionar recrutador</strong>
            </nav>

            <h1 class="titulo-pagina-recrutador">Adicionar recrutador</h1>
            <p class="subtitulo-pagina-recrutador">Cadastre um novo recrutador e defina o acesso dele à plataforma.</p>

            <form id="form-cadastrar-recrutador">
                <!-- Card 1: Dados do recrutador -->
                <section class="card-recrutador">
                    <div class="card-recrutador-cabecalho">
                        <div class="card-recrutador-icone">
                            <img src="/assets/icons/person-cinza.svg" alt="">
                        </div>
                        <div>
                            <h2>Dados do recrutador</h2>
                            <p>Informe os dados básicos do profissional que terá acesso ao módulo de recrutamento.</p>
                        </div>
                    </div>

                    <div class="grid-dados-recrutador">
                        <div class="campo-recrutador">
                            <label>Nome completo <span>*</span></label>
                            <input type="text" name="nome" required placeholder="Digite o nome completo">
                        </div>

                        <div class="campo-recrutador">
                            <label>E-mail <span>*</span></label>
                            <input type="email" name="email" required placeholder="exemplo@empresa.com">
                        </div>

                        <div class="campo-recrutador">
                            <label>Cargo <span>*</span></label>
                            <select name="cargo" required>
                                <option value="">Selecione o cargo</option>
                                <option value="Analista de RH">Analista de RH</option>
                                <option value="Recrutador(a)">Recrutador(a)</option>
                                <option value="Tech Recruiter">Tech Recruiter</option>
                                <option value="Coordenador(a) de RH">Coordenador(a) de RH</option>
                                <option value="Gerente de RH">Gerente de RH</option>
                            </select>
                        </div>

                        <div class="campo-recrutador">
                            <label>Status <span>*</span></label>
                            <select name="status" required>
                                <option value="Ativo" selected>Ativo</option>
                                <option value="Inativo">Inativo</option>
                            </select>
                        </div>

                        <div class="campo-recrutador linha-inteira">
                            <label>Senha de acesso <span>*</span></label>
                            <input type="password" name="senha" required minlength="6" placeholder="Defina uma senha inicial (mínimo 6 caracteres)">
                        </div>
                    </div>

                    <div class="aviso-recrutador">
                        <img src="/assets/icons/info-circle.svg" alt="">
                        <span><strong>Importante:</strong> informe o e-mail e a senha inicial para que o recrutador possa acessar a plataforma.</span>
                    </div>
                </section>

                <!-- Card 2: Permissões de acesso -->
                <section class="card-recrutador">
                    <div class="card-recrutador-cabecalho">
                        <div class="card-recrutador-icone">
                            <img src="/assets/icons/shield-check.svg" alt="">
                        </div>
                        <div>
                            <h2>Permissões de acesso</h2>
                            <p>Defina quais funcionalidades estarão disponíveis para este recrutador.</p>
                        </div>
                    </div>

                    <div class="grid-permissoes-recrutador">
                        <label class="card-permissao-item">
                            <input type="checkbox" name="perm_gerenciar_vagas" checked>
                            <div>
                                <div class="permissao-titulo">Gerenciar vagas</div>
                                <div class="permissao-desc">Permitir criar, editar, publicar e encerrar vagas.</div>
                            </div>
                        </label>

                        <label class="card-permissao-item">
                            <input type="checkbox" name="perm_gerenciar_candidatos" checked>
                            <div>
                                <div class="permissao-titulo">Gerenciar candidatos</div>
                                <div class="permissao-desc">Permitir visualizar e acompanhar candidatos.</div>
                            </div>
                        </label>

                        <label class="card-permissao-item">
                            <input type="checkbox" name="perm_processos_seletivos" checked>
                            <div>
                                <div class="permissao-titulo">Processos seletivos</div>
                                <div class="permissao-desc">Permitir movimentar candidatos entre etapas.</div>
                            </div>
                        </label>

                        <label class="card-permissao-item">
                            <input type="checkbox" name="perm_agenda" checked>
                            <div>
                                <div class="permissao-titulo">Agenda</div>
                                <div class="permissao-desc">Permitir criar e gerenciar entrevistas.</div>
                            </div>
                        </label>

                        <label class="card-permissao-item">
                            <input type="checkbox" name="perm_relatorios">
                            <div>
                                <div class="permissao-titulo">Relatórios</div>
                                <div class="permissao-desc">Permitir visualizar relatórios de recrutamento.</div>
                            </div>
                        </label>

                        <label class="card-permissao-item">
                            <input type="checkbox" name="perm_banco_talentos">
                            <div>
                                <div class="permissao-titulo">Banco de talentos</div>
                                <div class="permissao-desc">Permitir acessar o banco de talentos da empresa.</div>
                            </div>
                        </label>
                    </div>
                </section>

                <!-- Botões inferiores -->
                <div class="rodape-acoes-recrutador">
                    <button type="button" id="btn-cancelar-recrutador" class="btn-cancelar-recrutador">
                        Cancelar
                    </button>
                    <button type="submit" id="btn-submit-recrutador" class="btn-submit-recrutador">
                        Cadastrar recrutador
                    </button>
                </div>
            </form>
        </main>
    `;

    const btnCancelar = container.querySelector("#btn-cancelar-recrutador");
    btnCancelar.addEventListener("click", () => {
        window.location.hash = "#gerenciar-recrutadores";
    });

    const btnSair = container.querySelector("#btn-sair-sidebar");
    btnSair.addEventListener("click", () => {
        localStorage.removeItem("token");
        localStorage.removeItem("usuarioLogado");
        window.location.hash = "#login";
    });

    const form = container.querySelector("#form-cadastrar-recrutador");
    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const token = localStorage.getItem("token");
        if (!token) {
            alert("Sessão expirada. Faça login como Empresa novamente.");
            window.location.hash = "#login";
            return;
        }

        const formData = new FormData(form);
        const payload = {
            nome: formData.get("nome"),
            email: formData.get("email"),
            senha: formData.get("senha"),
            cargo: formData.get("cargo"),
            status: formData.get("status"),
            permissoes: {
                gerenciar_vagas: formData.get("perm_gerenciar_vagas") === "on",
                gerenciar_candidatos: formData.get("perm_gerenciar_candidatos") === "on",
                processos_seletivos: formData.get("perm_processos_seletivos") === "on",
                agenda: formData.get("perm_agenda") === "on",
                relatorios: formData.get("perm_relatorios") === "on",
                banco_talentos: formData.get("perm_banco_talentos") === "on"
            }
        };

        const btnSubmit = container.querySelector("#btn-submit-recrutador");
        btnSubmit.disabled = true;
        btnSubmit.textContent = "Cadastrando...";

        try {
            const response = await fetch("/recrutadores", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify(payload)
            });

            const dados = await response.json();

            if (!response.ok) {
                alert(dados.erro || dados.error || "Não foi possível cadastrar o recrutador.");
                return;
            }

            alert("Recrutador cadastrado com sucesso!");
            window.location.hash = "#gerenciar-recrutadores";
        } catch (erro) {
            alert("Erro ao conectar com o servidor.");
        } finally {
            btnSubmit.disabled = false;
            btnSubmit.textContent = "Cadastrar recrutador";
        }
    });

    return container;
}

export default renderCadastrarRecrutadorPage;