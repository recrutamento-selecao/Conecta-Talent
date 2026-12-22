import { criarSidebar } from '../components/sidebar.js';
import { criarCampo } from '../components/campos.js';

<<<<<<< Updated upstream
export function renderCadastrarRecrutador() {
    // Contentor principal da página com layout de dashboard (Sidebar + Conteúdo)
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
=======
const STYLE_ID_CADASTRO_RECRUTADOR = 'estilo-cadastro-recrutador-modal';

const CSS_CADASTRO_RECRUTADOR = `
/* Quando aberto em modal */
.conteudo-principal-dashboard.modo-modal-recrutador {
    width: 100%;
    max-width: 720px;
    max-height: 92vh;
    margin: 0 auto;
    padding: 16px 20px 12px !important;
    background-color: #ffffff;
    border-radius: 14px;
    box-sizing: border-box;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 10px;
}

/* Quando aberto como página inteira */
.page-cadastrar-recrutador .conteudo-principal-dashboard {
    flex: 1;
    padding: 16px 24px;
    box-sizing: border-box;
    overflow-y: auto;
}

/* Cabeçalho */
.modo-modal-recrutador .header-titulo-pagina,
.page-cadastrar-recrutador .header-titulo-pagina {
    margin: 0 0 2px;
}

.modo-modal-recrutador .header-titulo-pagina h1,
.page-cadastrar-recrutador .header-titulo-pagina h1 {
    font-size: 1.35rem;
    font-weight: 700;
    color: #0f172a;
    margin: 0 0 2px;
    line-height: 1.25;
}

.modo-modal-recrutador .header-titulo-pagina p,
.page-cadastrar-recrutador .header-titulo-pagina p {
    font-size: 0.84rem;
    color: #64748b;
    margin: 0;
}

/* Formulário */
.modo-modal-recrutador .form-adicionar-recrutador,
.page-cadastrar-recrutador .form-adicionar-recrutador {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 0;
}

/* Card da seção */
.modo-modal-recrutador .card-secao-formulario,
.page-cadastrar-recrutador .card-secao-formulario {
    background-color: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 12px 16px;
    margin: 0;
}

.modo-modal-recrutador .secao-titulo-wrapper,
.page-cadastrar-recrutador .secao-titulo-wrapper {
    display: flex;
    align-items: center;
    gap: 10px;
    padding-bottom: 8px;
    margin-bottom: 10px;
    border-bottom: 1px solid #f1f5f9;
}

.modo-modal-recrutador .icone-secao,
.page-cadastrar-recrutador .icone-secao {
    width: 32px;
    height: 32px;
    border-radius: 8px;
    background-color: #eff6ff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1rem;
    flex-shrink: 0;
}

.modo-modal-recrutador .secao-titulo-wrapper h2,
.page-cadastrar-recrutador .secao-titulo-wrapper h2 {
    font-size: 0.98rem;
    font-weight: 700;
    color: #0f172a;
    margin: 0 0 2px;
    line-height: 1.2;
}

.modo-modal-recrutador .secao-titulo-wrapper p,
.page-cadastrar-recrutador .secao-titulo-wrapper p {
    font-size: 0.78rem;
    color: #64748b;
    margin: 0;
    line-height: 1.25;
}

/* Grade de campos compacta (2 colunas) */
.modo-modal-recrutador .grid-campos-duplos,
.page-cadastrar-recrutador .grid-campos-duplos {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px 14px;
    align-items: start;
}

/* Reduz altura e espaçamento dos campos vindos do componente criarCampo */
.modo-modal-recrutador .grid-campos-duplos > div,
.page-cadastrar-recrutador .grid-campos-duplos > div {
    margin: 0 !important;
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
}

.modo-modal-recrutador .grid-campos-duplos label,
.page-cadastrar-recrutador .grid-campos-duplos label {
    font-size: 0.8rem;
    font-weight: 600;
    color: #1e293b;
    margin: 0 !important;
}

.modo-modal-recrutador .grid-campos-duplos input,
.modo-modal-recrutador .grid-campos-duplos select,
.page-cadastrar-recrutador .grid-campos-duplos input,
.page-cadastrar-recrutador .grid-campos-duplos select {
    height: 36px;
    padding: 0 10px;
    font-size: 0.85rem;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    background-color: #ffffff;
    color: #0f172a;
    box-sizing: border-box;
    width: 100%;
    outline: none;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.modo-modal-recrutador .grid-campos-duplos input:focus,
.modo-modal-recrutador .grid-campos-duplos select:focus,
.page-cadastrar-recrutador .grid-campos-duplos input:focus,
.page-cadastrar-recrutador .grid-campos-duplos select:focus {
    border-color: #1d4ed8;
    box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.12);
}

/* Aviso compacto */
.modo-modal-recrutador .aviso-alerta-caixa,
.page-cadastrar-recrutador .aviso-alerta-caixa {
    margin-top: 10px;
    padding: 8px 12px;
    border-radius: 8px;
    background-color: #eff6ff;
    border: 1px solid #bfdbfe;
    color: #1e3a8a;
    font-size: 0.78rem;
    line-height: 1.35;
}

/* Rodapé fixo na base para o botão nunca sair da tela */
.modo-modal-recrutador .form-footer-acoes,
.page-cadastrar-recrutador .form-footer-acoes {
    position: sticky;
    bottom: 0;
    background-color: #ffffff;
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 10px;
    padding: 10px 0 2px;
    margin-top: 2px;
    border-top: 1px solid #e2e8f0;
    z-index: 2;
}

.modo-modal-recrutador .btn-secundario,
.modo-modal-recrutador .btn-primario,
.page-cadastrar-recrutador .btn-secundario,
.page-cadastrar-recrutador .btn-primario {
    height: 36px;
    padding: 0 18px;
    border-radius: 8px;
    font-size: 0.85rem;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 0.15s ease, border-color 0.15s ease;
}

.modo-modal-recrutador .btn-secundario,
.page-cadastrar-recrutador .btn-secundario {
    background-color: #ffffff;
    color: #1e293b;
    border: 1px solid #cbd5e1;
}

.modo-modal-recrutador .btn-secundario:hover,
.page-cadastrar-recrutador .btn-secundario:hover {
    background-color: #f8fafc;
    border-color: #94a3b8;
}

.modo-modal-recrutador .btn-primario,
.page-cadastrar-recrutador .btn-primario {
    background-color: #1d4ed8;
    color: #ffffff;
    border: none;
}

.modo-modal-recrutador .btn-primario:hover:not(:disabled),
.page-cadastrar-recrutador .btn-primario:hover:not(:disabled) {
    background-color: #1e40af;
}

.modo-modal-recrutador .btn-primario:disabled,
.page-cadastrar-recrutador .btn-primario:disabled {
    opacity: 0.65;
    cursor: not-allowed;
}

@media (max-width: 680px) {
    .modo-modal-recrutador .grid-campos-duplos,
    .page-cadastrar-recrutador .grid-campos-duplos {
        grid-template-columns: 1fr;
    }

    .modo-modal-recrutador .form-footer-acoes,
    .page-cadastrar-recrutador .form-footer-acoes {
        flex-direction: column-reverse;
        align-items: stretch;
    }

    .modo-modal-recrutador .btn-secundario,
    .modo-modal-recrutador .btn-primario,
    .page-cadastrar-recrutador .btn-secundario,
    .page-cadastrar-recrutador .btn-primario {
        width: 100%;
    }
}
`;

function ativarEstiloCadastroRecrutador() {
    if (document.getElementById(STYLE_ID_CADASTRO_RECRUTADOR)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID_CADASTRO_RECRUTADOR;
    style.textContent = CSS_CADASTRO_RECRUTADOR;
    document.head.appendChild(style);
}

function removerEstiloCadastroRecrutador() {
    const style = document.getElementById(STYLE_ID_CADASTRO_RECRUTADOR);
    if (style) style.remove();
}

export function renderCadastrarRecrutador(emModal = false) {
    ativarEstiloCadastroRecrutador();

    const container = document.createElement('div');
    container.classList.add('page-cadastrar-recrutador', 'layout-dashboard-com-sidebar');

    const sidebar = criarSidebar('empresa');
    if (!emModal) container.appendChild(sidebar);

    const conteudoPrincipal = document.createElement('div');
    conteudoPrincipal.className = emModal
        ? 'conteudo-principal-dashboard modo-modal-recrutador'
        : 'conteudo-principal-dashboard';

    const alvoObservado = emModal ? conteudoPrincipal : container;
    const observer = new MutationObserver(() => {
        if (!document.body.contains(alvoObservado)) {
            removerEstiloCadastroRecrutador();
            observer.disconnect();
        }
    });
    observer.observe(document.body, { childList: true, subtree: true });
>>>>>>> Stashed changes

    const headerTitulo = document.createElement('div');
    headerTitulo.className = 'header-titulo-pagina';
    headerTitulo.innerHTML = `
        <h1>Adicionar recrutador</h1>
        <p>Cadastre um novo recrutador para acessar a plataforma.</p>
    `;
    conteudoPrincipal.appendChild(headerTitulo);

    const form = document.createElement('form');
    form.className = 'form-adicionar-recrutador';

    // ==========================================
    // BLOCO ÚNICO: Dados do recrutador
    // ==========================================
    const secaoDados = document.createElement('section');
    secaoDados.className = 'card-secao-formulario';
    secaoDados.innerHTML = `
        <div class="secao-titulo-wrapper">
            <span class="icone-secao">👤</span>
            <div>
                <h2>Dados do recrutador</h2>
                <p>Informe os dados básicos do profissional que terá acesso ao módulo de recrutamento.</p>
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

<<<<<<< Updated upstream
    gridCampos.append(campoNome.grupo, campoEmail.grupo, campoCargo.grupo, campoStatus.grupo);
=======
    const campoTelefone = criarCampo({
        rotulo: 'Telefone',
        nome: 'telefone',
        tipo: 'tel',
        placeholder: '(00) 00000-0000'
    });

    gridCampos.append(
        campoNome.grupo,
        campoEmail.grupo,
        campoCargo.grupo,
        campoStatus.grupo,
        campoTelefone.grupo
    );
>>>>>>> Stashed changes
    secaoDados.appendChild(gridCampos);

    const aviso = document.createElement('div');
    aviso.className = 'aviso-alerta-caixa';
    aviso.innerHTML = `<strong>Importante:</strong> um convite será enviado para o e-mail informado para que o recrutador crie sua senha e acesse a plataforma.`;
    secaoDados.appendChild(aviso);

    form.appendChild(secaoDados);

    // ==========================================
<<<<<<< Updated upstream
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
=======
>>>>>>> Stashed changes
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

<<<<<<< Updated upstream
    // Evento de submissão do formulário
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const formData = new FormData(form);
        const dadosRecrutador = Object.fromEntries(formData.entries());
        
        console.log("Dados do recrutador a salvar:", dadosRecrutador);
        alert("Recrutador cadastrado com sucesso!");
=======
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(form);
        const dadosRecrutador = {
            nome: String(formData.get('nome') || '').trim(),
            email: String(formData.get('email') || '').trim(),
            cargo: String(formData.get('cargo') || '').trim(),
            status: String(formData.get('status') || 'Ativo').trim(),
            telefone: String(formData.get('telefone') || '').trim()
        };

        btnCadastrar.disabled = true;
        try {
            await api('/api/recrutadores', { method: 'POST', body: JSON.stringify(dadosRecrutador) });
            mostrarMensagem('Convite enviado e recrutador vinculado.');
        } catch (erro) {
            mostrarMensagem(erro.message);
            return;
        } finally {
            btnCadastrar.disabled = false;
        }
>>>>>>> Stashed changes
        window.location.hash = '#gerenciar-recrutadores';
    });

    conteudoPrincipal.appendChild(form);
    container.appendChild(conteudoPrincipal);

    return container;
}