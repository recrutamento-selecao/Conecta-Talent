import { criarSidebar } from '../components/sidebar.js';
import { criarCampo } from '../components/campos.js';

function obterTokenSessao() {
    const direto =
        localStorage.getItem('token') ||
        localStorage.getItem('access_token') ||
        sessionStorage.getItem('token') ||
        sessionStorage.getItem('access_token');
    if (direto) return direto;

    for (let i = 0; i < localStorage.length; i++) {
        const chave = localStorage.key(i);
        if (chave && chave.includes('auth-token')) {
            try {
                const parsed = JSON.parse(localStorage.getItem(chave));
                if (parsed?.access_token) return parsed.access_token;
            } catch {
                // Ignora chaves que não são JSON
            }
        }
    }
    return '';
}

function validarPoliticaSenha(senha) {
    if (senha.length < 8) {
        return 'A senha deve ter no mínimo 8 caracteres.';
    }
    if (!/[a-z]/.test(senha)) {
        return 'A senha deve conter pelo menos uma letra minúscula.';
    }
    if (!/[A-Z]/.test(senha)) {
        return 'A senha deve conter pelo menos uma letra maiúscula.';
    }
    if (!/\d/.test(senha)) {
        return 'A senha deve conter pelo menos um número.';
    }
    if (!/[^A-Za-z0-9]/.test(senha)) {
        return 'A senha deve conter pelo menos um símbolo (ex: @, #, $, !).';
    }
    return '';
}

export function renderCadastrarRecrutador() {
    const container = document.createElement('div');
    container.classList.add('page-cadastrar-recrutador', 'layout-dashboard-com-sidebar');

    const sidebar = criarSidebar('gerenciar-recrutadores');
    container.appendChild(sidebar);

    const conteudoPrincipal = document.createElement('div');
    conteudoPrincipal.className = 'conteudo-principal-dashboard';
    conteudoPrincipal.style.cssText = `
        flex: 1;
        padding: 2rem 2.5rem;
        box-sizing: border-box;
        overflow-y: auto;
    `;

    const headerTitulo = document.createElement('div');
    headerTitulo.className = 'header-titulo-pagina';
    headerTitulo.innerHTML = `
        <h1>Adicionar recrutador</h1>
        <p>Cadastre um novo recrutador e defina o acesso dele à plataforma.</p>
    `;
    conteudoPrincipal.appendChild(headerTitulo);

    const feedbackBox = document.createElement('div');
    feedbackBox.style.cssText = 'display:none;margin-bottom:1rem;padding:0.85rem 1rem;border-radius:8px;font-size:0.95rem;';
    conteudoPrincipal.appendChild(feedbackBox);

    function mostrarFeedback(tipo, mensagem) {
        feedbackBox.style.display = 'block';
        if (tipo === 'erro') {
            feedbackBox.style.background = '#fef2f2';
            feedbackBox.style.color = '#991b1b';
            feedbackBox.style.border = '1px solid #fecaca';
        } else {
            feedbackBox.style.background = '#f0fdf4';
            feedbackBox.style.color = '#166534';
            feedbackBox.style.border = '1px solid #bbf7d0';
        }
        feedbackBox.textContent = mensagem;
    }

    const form = document.createElement('form');
    form.className = 'form-adicionar-recrutador';

    // ==========================================
    // BLOCO 1: Dados do recrutador
    // ==========================================
    const secaoDados = document.createElement('section');
    secaoDados.className = 'card-secao-formulario';
    secaoDados.innerHTML = `
        <div class="secao-titulo-wrapper">
            <span class="icone-secao">👤</span>
            <div>
                <h2>Dados do recrutador</h2>
                <p>Informe os dados básicos e a senha de acesso do profissional ao módulo de recrutamento.</p>
            </div>
        </div>
    `;

    const gridCampos = document.createElement('div');
    gridCampos.className = 'grid-campos-duplos';

    const campoNome = criarCampo({
        rotulo: 'Nome completo',
        nome: 'nome',
        placeholder: 'Digite o nome completo',
        obrigatorio: true
    });

    const campoEmail = criarCampo({
        rotulo: 'E-mail',
        nome: 'email',
        tipo: 'email',
        placeholder: 'exemplo@empresa.com',
        obrigatorio: true
    });

    const campoCargo = criarCampo({
        rotulo: 'Cargo',
        nome: 'cargo',
        tipo: 'text',
        placeholder: 'Digite o cargo (ex: Analista de RH)',
        obrigatorio: true
    });

    const campoStatus = criarCampo({
        rotulo: 'Status',
        nome: 'status',
        tipo: 'select',
        obrigatorio: true,
        valor: 'Ativo',
        opcoes: [
            { rotulo: 'Ativo', valor: 'Ativo' },
            { rotulo: 'Inativo', valor: 'Inativo' }
        ]
    });

    const campoSenha = criarCampo({
        rotulo: 'Senha de acesso',
        nome: 'senha',
        tipo: 'password',
        placeholder: 'Mín. 8 caracteres, maiúscula, minúscula, número e símbolo',
        obrigatorio: true
    });

    const campoConfirmarSenha = criarCampo({
        rotulo: 'Confirmar senha',
        nome: 'confirmarSenha',
        tipo: 'password',
        placeholder: 'Digite a senha novamente',
        obrigatorio: true
    });

    gridCampos.append(
        campoNome.grupo,
        campoEmail.grupo,
        campoCargo.grupo,
        campoStatus.grupo,
        campoSenha.grupo,
        campoConfirmarSenha.grupo
    );
    secaoDados.appendChild(gridCampos);

    const aviso = document.createElement('div');
    aviso.className = 'aviso-alerta-caixa';
    aviso.innerHTML = `<strong>Importante:</strong> a senha deve ter no mínimo 8 caracteres e incluir letra maiúscula, letra minúscula, número e símbolo (ex: <code>@</code>, <code>#</code>, <code>$</code>, <code>!</code>).`;
    secaoDados.appendChild(aviso);

    form.appendChild(secaoDados);

    // ==========================================
    // BLOCO 2: Permissões de acesso
    // ==========================================
    const secaoPermissoes = document.createElement('section');
    secaoPermissoes.className = 'card-secao-formulario';
    secaoPermissoes.innerHTML = `
        <div class="secao-titulo-wrapper">
            <span class="icone-secao">🔒</span>
            <div>
                <h2>Permissões de acesso</h2>
                <p>Defina quais funcionalidades estarão disponíveis para este recrutador.</p>
            </div>
        </div>
    `;

    const permissoesGrid = document.createElement('div');
    permissoesGrid.className = 'grid-permissoes-checkbox';

    const listaPermissoes = [
        { id: 'perm-vagas', nome: 'gerenciar_vagas', titulo: 'Gerenciar vagas', desc: 'Permitir criar, editar, publicar e encerrar vagas.', marcado: true },
        { id: 'perm-candidatos', nome: 'gerenciar_candidatos', titulo: 'Gerenciar candidatos', desc: 'Permitir visualizar e acompanhar candidatos.', marcado: true },
        { id: 'perm-processos', nome: 'processos_seletivos', titulo: 'Processos seletivos', desc: 'Permitir movimentar candidatos entre etapas.', marcado: true },
        { id: 'perm-agenda', nome: 'agenda', titulo: 'Agenda', desc: 'Permitir criar e gerenciar entrevistas.', marcado: true },
        { id: 'perm-relatorios', nome: 'relatorios', titulo: 'Relatórios', desc: 'Permitir visualizar relatórios de recrutamento.', marcado: false },
        { id: 'perm-talentos', nome: 'banco_talentos', titulo: 'Banco de talentos', desc: 'Permitir acessar o banco de talentos da empresa.', marcado: false }
    ];

    listaPermissoes.forEach(p => {
        const labelCheck = document.createElement('label');
        labelCheck.className = 'checkbox-card-opcao';
        labelCheck.innerHTML = `
            <input type="checkbox" name="${p.nome}" ${p.marcado ? 'checked' : ''}>
            <div class="checkbox-info">
                <strong>${p.titulo}</strong>
                <span>${p.desc}</span>
            </div>
        `;
        permissoesGrid.appendChild(labelCheck);
    });

    secaoPermissoes.appendChild(permissoesGrid);
    form.appendChild(secaoPermissoes);

    // ==========================================
    // BOTÕES DE AÇÃO (Cancelar / Cadastrar)
    // ==========================================
    const footerAcoes = document.createElement('div');
    footerAcoes.className = 'form-footer-acoes';

    const btnCancelar = document.createElement('button');
    btnCancelar.type = 'button';
    btnCancelar.className = 'btn-secundario';
    btnCancelar.textContent = 'Cancelar';
    btnCancelar.addEventListener('click', () => {
        window.location.hash = '#gerenciar-recrutadores';
    });

    const btnCadastrar = document.createElement('button');
    btnCadastrar.type = 'submit';
    btnCadastrar.className = 'btn-primario';
    btnCadastrar.textContent = 'Cadastrar recrutador';

    footerAcoes.append(btnCancelar, btnCadastrar);
    form.appendChild(footerAcoes);

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        feedbackBox.style.display = 'none';

        const formData = new FormData(form);
        const dadosRecrutador = Object.fromEntries(formData.entries());

        const nome = String(dadosRecrutador.nome || '').trim();
        const email = String(dadosRecrutador.email || '').trim();
        const cargo = String(dadosRecrutador.cargo || '').trim();
        const senha = String(dadosRecrutador.senha || '');
        const confirmarSenha = String(dadosRecrutador.confirmarSenha || '');
        const status = dadosRecrutador.status || 'Ativo';

        if (!nome || !email || !cargo || !senha || !confirmarSenha) {
            mostrarFeedback('erro', 'Preencha nome completo, e-mail, cargo, senha e confirmação de senha.');
            return;
        }

        const erroSenha = validarPoliticaSenha(senha);
        if (erroSenha) {
            mostrarFeedback('erro', erroSenha);
            return;
        }

        if (senha !== confirmarSenha) {
            mostrarFeedback('erro', 'A senha e a confirmação de senha não coincidem.');
            return;
        }

        const token = obterTokenSessao();
        if (!token) {
            mostrarFeedback('erro', 'Sessão expirada. Faça login como empresa novamente.');
            return;
        }

        const permissoes = {
            gerenciar_vagas: Boolean(dadosRecrutador.gerenciar_vagas),
            gerenciar_candidatos: Boolean(dadosRecrutador.gerenciar_candidatos),
            processos_seletivos: Boolean(dadosRecrutador.processos_seletivos),
            agenda: Boolean(dadosRecrutador.agenda),
            relatorios: Boolean(dadosRecrutador.relatorios),
            banco_talentos: Boolean(dadosRecrutador.banco_talentos)
        };

        btnCadastrar.disabled = true;
        btnCadastrar.textContent = 'Cadastrando...';

        try {
            const resposta = await fetch('/recrutadores', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    nome,
                    email,
                    cargo,
                    senha,
                    confirmarSenha,
                    status,
                    permissoes
                })
            });

            const resultado = await resposta.json();
            if (!resposta.ok) {
                throw new Error(resultado.erro || 'Não foi possível cadastrar o recrutador.');
            }

            mostrarFeedback('sucesso', resultado.mensagem || 'Recrutador cadastrado com sucesso!');
            window.location.hash = '#gerenciar-recrutadores';
        } catch (err) {
            mostrarFeedback('erro', err.message || 'Erro ao cadastrar recrutador.');
        } finally {
            btnCadastrar.disabled = false;
            btnCadastrar.textContent = 'Cadastrar recrutador';
        }
    });

    conteudoPrincipal.appendChild(form);
    container.appendChild(conteudoPrincipal);

    return container;
}