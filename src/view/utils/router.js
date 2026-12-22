<<<<<<< Updated upstream
=======
import { renderRecuperarSenha } from '../pages/recuperar-senha.js';
import { encerrarSessao } from './sessao.js';
import { mostrarMensagem } from './modais.js';
import { renderProximasEntrevistas } from '../pages/proximas-entrevistas.js';
import { abrirCandidaturaReal } from '../components/candidatura-real.js';
import { carregarTalentos, carregarCandidaturas, nomeUsuario } from './painelDados.js';
import { api } from '../utils/api.js';
import { renderAdicionarFilial } from '../pages/adicionar-filial.js';
import { renderGerenciarFiliais } from '../pages/gerenciar-filiais.js';
import { renderGerenciarUsuarios } from '../pages/gerenciar-usuarios.js';
import { renderGerenciarPlanos } from '../pages/gerenciar-planos.js';
import { renderGerenciarAssinaturas } from '../pages/gerenciar-assinaturas.js';
import { renderPagamentosAdm } from '../pages/pagamentos-adm.js';
import { renderRelatorioUsuariosAdm } from '../pages/relatorio-usuarios-adm.js';
import { renderRelatorioAssinaturasAdm } from '../pages/relatorio-assinaturas-adm.js';
import { renderRelatorioFinanceiroAdm } from '../pages/relatorio-financeiro-adm.js';
import { criarSidebar } from '../components/sidebar.js';
import { renderFormPlanoAdm } from '../pages/form-plano-adm.js';
import { renderVisualizarAssinatura } from '../pages/gerenciar-assinaturas.js';
import { renderVisualizarPagamento } from '../pages/pagamentos-adm.js';
import { PLANOS_ADM_INICIAIS } from '../pages/gerenciar-planos.js';
>>>>>>> Stashed changes
import { renderHome } from '../pages/home.js';
import { renderLogin } from '../pages/login.js';
import { renderPlanos } from '../pages/planos.js';
import { renderRecursos } from '../pages/recursos.js';
import { renderSobreNos } from '../pages/sobre-nos.js';
import { renderSuporte } from '../pages/suporte.js';
import { renderTipoCadastro } from '../pages/tipo-cadastro.js';
import renderCadastroEmpresa from '../pages/cadastro-empresa.js';
import { renderVerificacao } from '../pages/autenticacao2FA.js';
import { renderMFAConfig } from '../pages/mfaConfig.js';
import { renderDashboardCandidato } from '../pages/dashboard-candidato.js';
import { renderDashboardEmpresa } from '../pages/dashboard-empresa.js';
import { renderDashboardRecrutador } from '../pages/dashboard-recrutador.js';
import { renderDashboardAdministrador } from '../pages/dashboard-administrador.js';
import { renderCandidatoVagas } from '../pages/candidato-vagas.js';
import { renderVagasFavoritasCandidato } from '../pages/vagas-favoritas-candidato.js';
import { renderMinhasCandidaturas } from '../pages/minhas-candidaturas.js';
import { renderCurriculoCandidato } from '../pages/curriculo-candidato.js';
import { abrirModalCandidatura } from '../pages/modal-candidatura.js';
import { renderMeusDados } from '../pages/meus-dados-candidato.js';
import { renderMeusDados as renderMeusDadosRecrutador } from '../pages/meus-dados-recrutador.js';
import { renderMeusDadosEmpresa } from '../pages/meus-dados-empresa.js';
import { renderAlterarSenhaEmpresa } from '../pages/alterar-senha-empresa.js';
import { renderAlterarSenhaCandidato } from '../pages/alterar-senha-candidato.js';
import { renderMinhasVagas } from '../pages/gerenciar-vagas.js';
import { renderMinhasVagasRecrutador } from '../pages/minhas-vagas-recrutador.js';
import { renderGerenciarRecrutadores } from '../pages/gerenciar-recrutadores.js';
import { renderGerenciarCandidaturas } from '../pages/gerenciar-candidaturas.js';
import { renderVagasInicio } from '../pages/vagas-inicio.js';
import { renderCadastrarRecrutador } from '../pages/cadastrar-recrutador.js';
import { renderCriarVaga } from '../pages/criar-vagas.js';
import { renderMinhaAssinatura } from '../pages/minhas-assinaturas.js';
import { renderAlterarPlanos } from '../pages/alterar-planos.js';
import { renderMeusPlanosEmpresa } from '../pages/meus-planos-empresa.js';
import { renderBancoTalentos } from '../pages/banco-talentos.js';
import { renderCandidatosFavoritados } from '../pages/candidatos-favoritados.js';
import { renderCandidaturasRecebidasEmpresa } from '../pages/candidaturas-recebidas-empresa.js';
import { renderCandidaturasRecebidasRecrutador } from '../pages/candidaturas-recebidas-recrutador.js';
import { renderRelatorioVagas } from '../pages/relatorio-vagas.js';
import { renderRelatorioRecrutadores } from '../pages/relatorio-recrutadores.js';

<<<<<<< Updated upstream
=======
const ENDPOINT_RESET_MFA = '/api/auth/mfa/resetar';

const ROTA_DASHBOARD_POR_PERFIL = {
    administrador: '#dashboard-administrador',
    empresa: '#dashboard-empresa',
    recrutador: '#dashboard-recrutador',
    candidato: '#dashboard-candidato'
};

// Rotas que exigem autenticação e definem quais perfis podem acessá-las
const PERMISSOES_POR_ROTA = {
    '#gerenciar-filiais': ['empresa'],
    '#adicionar-filial': ['empresa'],
    '#minhas-vagas': ['empresa', 'recrutador'],
    '#gerenciar-usuarios': ['administrador'],
    '#gerenciar-planos': ['administrador'],
    '#gerenciar-assinaturas': ['administrador'],
    '#pagamentos-admin': ['administrador'],
    '#relatorio-usuarios': ['administrador'],
    '#relatorio-assinaturas': ['administrador'],
    '#relatorio-financeiro': ['administrador'],
    '#planos/novo': ['administrador'],

    // Candidato
    '#dashboard-candidato': ['candidato'],
    '#candidato-vagas': ['candidato'],
    '#vagas-favoritas': ['candidato'],
    '#vagas-favoritas-candidato': ['candidato'],
    '#minhas-candidaturas': ['candidato'],
    '#curriculo': ['candidato'],
    '#curriculo-candidato': ['candidato'],
    '#meus-dados': ['candidato'],
    '#meus-dados-candidato': ['candidato'],
    '#alterar-senha-candidato': ['candidato'],
    '#seguranca-candidato': ['candidato'],

    // Empresa
    '#dashboard-empresa': ['empresa'],
    '#dados-empresa': ['empresa'],
    '#meus-dados-empresa': ['empresa'],
    '#alterar-senha-empresa': ['empresa'],
    '#seguranca-empresa': ['empresa'],
    '#gerenciar-recrutadores': ['empresa'],
    '#cadastrar-recrutador': ['empresa'],
    '#candidaturas-recebidas-empresa': ['empresa'],
    '#candidaturas-recebidas': ['empresa'],
    '#meu-plano': ['empresa'],
    '#meus-planos-empresa': ['empresa'],
    '#alterar-planos': ['empresa'],

    // Recrutador
    '#dashboard-recrutador': ['recrutador'],
    '#meus-dados-recrutador': ['recrutador'],
    '#minhas-vagas-recrutador': ['recrutador'],
    '#candidaturas-recebidas-recrutador': ['recrutador'],
    '#recebidas-recrutador': ['recrutador'],

    // Rotas compartilhadas entre Empresa e Recrutador
    '#gerenciar-vagas': ['empresa', 'recrutador'],
    '#criar-vaga': ['recrutador', 'empresa'],
    '#gerenciar-candidaturas': ['empresa', 'recrutador'],
    '#proximas-entrevistas': ['empresa', 'recrutador'],
    '#buscar-candidatos': ['recrutador'],
    '#banco-talentos': ['recrutador'],
    '#candidatos-favoritos': ['recrutador'],

    // Administrador
    '#dashboard-administrador': ['administrador'],
    '#relatorio-vagas': ['empresa', 'recrutador'],
    '#relatorio-recrutador': ['empresa'],

    // Telas de 2FA / MFA (qualquer usuário autenticado)
    '#verificacao': ['administrador', 'empresa', 'recrutador', 'candidato'],
    '#2fa': ['administrador', 'empresa', 'recrutador', 'candidato'],
    '#mfa-config': ['administrador', 'empresa', 'recrutador', 'candidato'],
    '#mfa': ['administrador', 'empresa', 'recrutador', 'candidato']
};

function obterPerfilUsuarioLogado() {
    try {
        const usuarioRaw = localStorage.getItem('usuarioLogado');
        const usuario = usuarioRaw ? JSON.parse(usuarioRaw) : null;

        const perfilBruto =
            usuario?.perfil_usuario ||
            usuario?.perfil ||
            usuario?.user_metadata?.perfil ||
            localStorage.getItem('perfilUsuario') ||
            '';

        return String(perfilBruto).trim().toLowerCase();
    } catch {
        return '';
    }
}

function resolverDestinoDashboardLogado() {
    const perfil = obterPerfilUsuarioLogado();
    return ROTA_DASHBOARD_POR_PERFIL[perfil] || '#dashboard-administrador';
}

function verificarAcesso(hash) {
    const rotaLimpa = (hash || '').split('?')[0];
    const perfisPermitidos = /^#\/(planos\/editar|assinaturas|pagamentos)\/[^/]+$/.test(rotaLimpa)
        ? ['administrador']
        : PERMISSOES_POR_ROTA[rotaLimpa];

    // Rota pública
    if (!perfisPermitidos) {
        return { permitido: true, redirecionarPara: null };
    }

    const token = localStorage.getItem('token');
    const perfil = obterPerfilUsuarioLogado();

    if (!token || !perfil) {
        return { permitido: false, redirecionarPara: '#login' };
    }

    if (!perfisPermitidos.includes(perfil)) {
        return {
            permitido: false,
            redirecionarPara: ROTA_DASHBOARD_POR_PERFIL[perfil] || '#login'
        };
    }

    return { permitido: true, redirecionarPara: null };
}

>>>>>>> Stashed changes
function garantirCssModal() {
    if (!document.getElementById('estilo-modal-global')) {
        const linkModal = document.createElement('link');
        linkModal.id = 'estilo-modal-global';
        linkModal.rel = 'stylesheet';
        linkModal.href = './view/css/modal.css';
        document.head.appendChild(linkModal);
    }
}

function trocarEstiloPagina(nomePagina) {
    const estiloAnterior = document.getElementById('estilo-Dinamico-pagina');
    if (estiloAnterior) {
        estiloAnterior.remove();
    }

    const mapaEstilos = {
        'dashboard-empresa': './view/css/dashboard-empresa.css',
        'dashboard-candidato': './view/css/dashboard-candidato.css',
        'dashboard-recrutador': './view/css/dashboard-recrutador.css',
        'dashboard-administrador': './view/css/dashboard-administrador.css',
        'autenticacao2FA': './view/css/autenticacao2FA.css',
        'verificacao': './view/css/autenticacao2FA.css',
        'mfa-config': './view/css/autenticacao2FA.css',
        'cadastro': './view/css/cadastro.css',
        'cadastro-empresa': './view/css/cadastro-empresa.css',
        'login': './view/css/login.css',
        'candidato-vagas': './view/css/lista-vagas.css',
        'vagas-favoritas-candidato': './view/css/vagas-favoritas-candidato.css',
        'minhas-candidaturas': './view/css/banco-talentos.css',
        'curriculo-candidato': './view/css/curriculo-candidato.css',
        'meus-dados': './view/css/meus-dados.css',
        'meus-dados-recrutador': './view/css/meus-dados.css',
        'dados-empresa': './view/css/meus-dados-empresa.css',
        'alterar-senha-empresa': './view/css/alterar-senha-empresa.css',
        'alterar-senha-candidato': './view/css/alterar-senha-empresa.css',
        'minhas-vagas': './view/css/minhas-vagas.css',
        'minhas-vagas-recrutador': './view/css/banco-talentos.css',
        'gerenciar-recrutadores': './view/css/gerenciar-recrutador.css',
        'cadastrar-recrutador': './view/css/gerenciar-recrutador.css',
        'gerenciar-candidaturas': './view/css/gerenciar-candidaturas.css',
        'vagas-inicio': './view/css/vagas-inicio.css',
        'criar-vaga': './view/css/criar-vagas.css',
        'minha-assinatura': './view/css/minhas-assinaturas.css',
        'meus-planos-empresa': './view/css/meus-planos-empresa.css',
        'alterar-planos': './view/css/alterar-planos.css',
        'banco-talentos': './view/css/banco-talentos.css',
        'candidatos-favoritados': './view/css/candidatos-favoritados.css',
        'candidaturas-recebidas-empresa': './view/css/banco-talentos.css',
        'candidaturas-recebidas-recrutador': './view/css/candidaturas-recebidas-recrutador.css',
        'sobre-nos': './view/css/sobre-nos.css',
        'recursos': './view/css/recursos.css',
        'planos': './view/css/planos.css',
        'suporte': './view/css/suporte.css',
        'tipo-cadastro': './view/css/cadastro.css',
        'home': './view/css/home.css'
    };

    const caminhoCss = mapaEstilos[nomePagina];
    if (caminhoCss) {
        const link = document.createElement('link');
        link.id = 'estilo-Dinamico-pagina';
        link.rel = 'stylesheet';
        link.href = caminhoCss;
        document.head.appendChild(link);
    }
}

function extrairDadosVagaDoBotao(btn) {
    const card = btn.closest('.vaga-card, .card-vaga, article, .job-card, tr') || document;
    const titulo =
        btn.dataset.titulo ||
        card.querySelector('.vaga-titulo, .titulo-vaga, h3, h2')?.textContent?.trim() ||
        'Vaga disponível';
    const empresa =
        btn.dataset.empresa ||
        card.querySelector('.vaga-empresa, .empresa-nome, .empresa')?.textContent?.trim() ||
        'Conecta Talent';
    const localidade =
        btn.dataset.localidade ||
        card.querySelector('.vaga-localidade, .localidade')?.textContent?.trim() ||
        '';
    const modelo =
        btn.dataset.modelo ||
        card.querySelector('.vaga-modelo, .modelo-trabalho')?.textContent?.trim() ||
        '';
    const salario =
        btn.dataset.salario ||
        card.querySelector('.vaga-salario, .salario')?.textContent?.trim() ||
        '';

    return {
        id: btn.dataset.vagaId || btn.dataset.id || card.dataset.vagaId || card.dataset.id || titulo,
        titulo,
        empresa,
        localidade,
        modelo,
        salario
    };
}

function obterHashNormalizada() {
    const hash = window.location.hash || '#home';
    return hash.startsWith('#') ? hash : `#${hash}`;
}

export function iniciarRouter() {
    const app = document.getElementById('app');
    if (!app) {
        console.error('Elemento #app não encontrado no DOM.');
        return;
    }

    garantirCssModal();

    document.addEventListener('click', (e) => {
        const btnCandidatar = e.target.closest('.btn-candidatar');
        if (!btnCandidatar) return;

        const hash = obterHashNormalizada();
        if (
            hash === '#vagas-inicio' ||
            hash === '#candidato-vagas' ||
            hash === '#vagas-favoritas' ||
            hash === '#vagas-favoritas-candidato'
        ) {
            e.preventDefault();
            e.stopPropagation();
            const vaga = extrairDadosVagaDoBotao(btnCandidatar);
            abrirModalCandidatura(vaga);
        }
    });

<<<<<<< Updated upstream
    function navegar() {
        const hash = obterHashNormalizada();
        app.innerHTML = '';

=======
    function mostrarAdministracao(render) {
        trocarEstiloPagina('dashboard-administrador');
        const layout = document.createElement('div');
        layout.className = 'pagina-layout-dashboard';
        const main = document.createElement('main');
        main.className = 'conteudo-principal';
        const aviso = document.createElement('p');
        aviso.textContent = 'Módulo demonstrativo: alterações não são persistidas no banco.';
        main.append(aviso, render());
        layout.append(criarSidebar('administrador'), main);
        app.appendChild(layout);
    }

    let navegacaoId = 0;
    function navegar() {
        const atual = ++navegacaoId;
        const carregar = (promessa, render) => {
            const aviso = document.createElement('p');
            aviso.textContent = 'Carregando dados…';
            app.append(aviso);
            promessa.then(d => {
                if (atual !== navegacaoId) return;
                aviso.remove();
                app.appendChild(render(d));
            }).catch(e => {
                if (atual === navegacaoId) {
                    aviso.textContent = e.message;
                    if (!aviso.isConnected) app.append(aviso);
                }
            });
        };

        let hash = obterHashNormalizada();
        const aliases = {
            '#/usuarios': '#gerenciar-usuarios', '#/planos': '#gerenciar-planos',
            '#/planos/novo': '#planos/novo', '#/assinaturas': '#gerenciar-assinaturas',
            '#/pagamentos': '#pagamentos-admin', '#/relatorios/usuarios': '#relatorio-usuarios',
            '#/relatorios/assinaturas': '#relatorio-assinaturas', '#/relatorios/financeiro': '#relatorio-financeiro'
        };
        hash = aliases[hash] || hash;
        const params = extrairParametrosHash();
        const ehConvite = params.get('type') === 'invite';
        if (window.location.pathname === '/recrutador-acesso' && (params.has('error') || params.has('error_code'))) {
            history.replaceState(null, '', '/#login-recrutador');
            mostrarMensagem('Este link expirou. Solicite um novo em Esqueci minha senha.');
            hash = '#login-recrutador';
        }
        const ehRecuperacao = ehConvite || ['/redefinir-senha', '/recrutador-acesso'].includes(window.location.pathname) && (params.has('access_token') || params.has('error') || params.has('error_code')) || window.location.pathname === '/redefinir-senha' ||
            hash === '#redefinir-senha' ||
            hash === '#/redefinir-senha' ||
            params.get('type') === 'recovery' ||
            hash.includes('type=recovery');

        if (!ehRecuperacao) {
            const acesso = verificarAcesso(hash);
            if (!acesso.permitido && acesso.redirecionarPara) {
                mostrarMensagem(localStorage.getItem('token') ? 'Você não tem permissão para acessar esta tela.' : 'Sua sessão expirou ou não está iniciada. Entre novamente para continuar.');
                if (window.location.hash !== acesso.redirecionarPara) {
                    window.location.hash = acesso.redirecionarPara;
                    return;
                }
            }
        }

        app.innerHTML = '';

        if (ehRecuperacao) {
            const accessToken = params.get('access_token') || '';
            if (params.get('error') || params.get('error_code')) mostrarMensagem('Este link não é mais válido. Solicite um novo link de acesso ou recuperação de senha.');
            const refreshToken = params.get('refresh_token') || '';

            trocarEstiloPagina('redefinir-senha');
            renderRedefinirSenha(app, {
                primeiroAcesso: ehConvite,
                onConfirmarNovaSenha: async (novaSenha) => {
                    if (!accessToken) {
                        throw new Error('Link inválido, expirado ou sem token. Solicite um novo link de recuperação de senha.');
                    }

                    const response = await fetch('/autenticacao/redefinir-senha', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            access_token: accessToken,
                            refresh_token: refreshToken,
                            novaSenha
                        })
                    });

                    const dados = await response.json().catch(() => ({}));
                    if (!response.ok) {
                        throw new Error(dados.erro || 'Não foi possível redefinir a senha.');
                    }
                },
                onIrParaLogin: async () => {
                    window.history.replaceState(null, '', window.location.pathname === '/recrutador-acesso' ? '/#login-recrutador' : '/#login');
                    await encerrarSessao();
                    window.dispatchEvent(new HashChangeEvent('hashchange'));
                }
            });
            window.scrollTo(0, 0);
            return;
        }

        const detalhe = hash.match(/^#\/(planos\/editar|assinaturas|pagamentos)\/([^/]+)$/);
        if (detalhe) {
            const id = decodeURIComponent(detalhe[2]);
            if (detalhe[1] === 'planos/editar') {
                const plano = PLANOS_ADM_INICIAIS.find(p => String(p.id) === id);
                mostrarAdministracao(() => renderFormPlanoAdm('editar', plano));
            } else if (detalhe[1] === 'assinaturas') {
                mostrarAdministracao(() => renderVisualizarAssinatura(id));
            } else {
                mostrarAdministracao(() => renderVisualizarPagamento(id));
            }
            return;
        }

>>>>>>> Stashed changes
        switch (hash) {
            case '#sobre-nos':
            case '#sobre':
                trocarEstiloPagina('sobre-nos');
                app.appendChild(renderSobreNos());
                break;
            case '#recursos':
                trocarEstiloPagina('recursos');
                app.appendChild(renderRecursos());
                break;
            case '#planos':
                trocarEstiloPagina('planos');
                app.appendChild(renderPlanos());
                break;
            case '#suporte':
                trocarEstiloPagina('suporte');
                app.appendChild(renderSuporte());
                break;
            case '#tipo-cadastro':
                trocarEstiloPagina('tipo-cadastro');
                app.appendChild(renderTipoCadastro());
                break;
            case '#cadastro-empresa':
                trocarEstiloPagina('cadastro-empresa');
                app.appendChild(renderCadastroEmpresa());
                break;
<<<<<<< Updated upstream
=======
            case '#cadastro-candidato':
                trocarEstiloPagina('cadastro-candidato');
                app.appendChild(renderCadastroCandidato());
                break;
            case '#recuperar-senha-recrutador':
                trocarEstiloPagina('login');
                app.appendChild(renderRecuperarSenha(true));
                break;
            case '#recuperar-senha':
                trocarEstiloPagina('login');
                app.appendChild(renderRecuperarSenha());
                break;
            case '#login-recrutador':
                trocarEstiloPagina('login');
                app.appendChild(renderLogin(true));
                break;
>>>>>>> Stashed changes
            case '#login':
                trocarEstiloPagina('login');
                app.appendChild(renderLogin());
                break;
            case '#candidato-vagas':
                trocarEstiloPagina('candidato-vagas');
<<<<<<< Updated upstream
                app.appendChild(renderCandidatoVagas());
=======
                carregar(Promise.all([api('/api/vagas'), api('/api/candidatos/favoritos')]), ([v, f]) => {
                    definirFavoritos(f);
                    return renderCandidatoVagas(v);
                });
>>>>>>> Stashed changes
                break;
            case '#vagas-favoritas':
            case '#vagas-favoritas-candidato':
                trocarEstiloPagina('vagas-favoritas-candidato');
<<<<<<< Updated upstream
                app.appendChild(renderVagasFavoritasCandidato());
                break;
            case '#minhas-candidaturas':
                trocarEstiloPagina('minhas-candidaturas');
                app.appendChild(renderMinhasCandidaturas());
=======
                carregar(api('/api/candidatos/favoritos'), f => {
                    definirFavoritos(f);
                    return renderVagasFavoritasCandidato(f);
                });
                break;
            case '#minhas-candidaturas':
                trocarEstiloPagina('minhas-candidaturas');
                carregar(api('/api/candidatos/candidaturas'), renderMinhasCandidaturas);
>>>>>>> Stashed changes
                break;
            case '#curriculo':
            case '#curriculo-candidato':
                trocarEstiloPagina('curriculo-candidato');
<<<<<<< Updated upstream
                app.appendChild(renderCurriculoCandidato('João Oliveira'));
                break;
            case '#dashboard-candidato':
                trocarEstiloPagina('dashboard-candidato');
                app.appendChild(renderDashboardCandidato());
                break;
            case '#dashboard-empresa':
                trocarEstiloPagina('dashboard-empresa');
                app.appendChild(renderDashboardEmpresa());
                break;
            case '#dashboard-recrutador':
                trocarEstiloPagina('dashboard-recrutador');
                app.appendChild(renderDashboardRecrutador());
=======
                carregar(api('/api/candidatos/curriculos'), renderCurriculoCandidato);
                break;
            case '#dashboard-candidato':
                trocarEstiloPagina('dashboard-candidato');
                carregar(Promise.all([api('/api/candidatos/candidaturas'), api('/api/candidatos/favoritos'), api('/api/vagas')]), renderDashboardCandidato);
                break;
            case '#dashboard-empresa':
                trocarEstiloPagina('dashboard-empresa');
                carregar(api('/api/painel/dashboard'), renderDashboardEmpresa);
                break;
            case '#dashboard-recrutador':
                trocarEstiloPagina('dashboard-recrutador');
                carregar(api('/api/painel/dashboard'), renderDashboardRecrutador);
>>>>>>> Stashed changes
                break;
            case '#dashboard-administrador':
                trocarEstiloPagina('dashboard-administrador');
                app.appendChild(renderDashboardAdministrador());
                break;
            case '#verificacao':
            case '#2fa':
                trocarEstiloPagina('verificacao');
                app.appendChild(renderVerificacao({
                    endpointResetMFA: ENDPOINT_RESET_MFA,
                    destinoSucesso: resolverDestinoDashboardLogado()
                }));
                break;
            case '#mfa-config':
            case '#mfa':
                trocarEstiloPagina('mfa-config');
                app.appendChild(renderMFAConfig({
                    endpointResetMFA: ENDPOINT_RESET_MFA,
                    destinoSucesso: resolverDestinoDashboardLogado()
                }));
                break;
            case '#meus-dados':
            case '#meus-dados-candidato':
                trocarEstiloPagina('meus-dados');
                app.appendChild(renderMeusDados());
                break;
            case '#meus-dados-recrutador':
                trocarEstiloPagina('meus-dados-recrutador');
<<<<<<< Updated upstream
                app.appendChild(renderMeusDadosRecrutador('Thaeny Soares'));
=======
                carregar(api('/api/auth/me'), d => renderMeusDadosRecrutador(d.user.user_metadata?.nome || nomeUsuario(), d.user.email));
>>>>>>> Stashed changes
                break;
            case '#dados-empresa':
            case '#meus-dados-empresa':
                trocarEstiloPagina('dados-empresa');
                app.appendChild(renderMeusDadosEmpresa('Empresa'));
                break;
            case '#alterar-senha-empresa':
            case '#seguranca-empresa':
                trocarEstiloPagina('alterar-senha-empresa');
                app.appendChild(renderAlterarSenhaEmpresa('Twelse LTDA'));
                break;
            case '#alterar-senha-candidato':
            case '#seguranca-candidato':
                trocarEstiloPagina('alterar-senha-candidato');
                app.appendChild(renderAlterarSenhaCandidato('João Oliveira'));
                break;
            case '#gerenciar-vagas':
                trocarEstiloPagina('gerenciar-vagas');
                app.appendChild(renderMinhasVagas());
                break;
            case '#minhas-vagas-recrutador':
                trocarEstiloPagina('minhas-vagas-recrutador');
                app.appendChild(renderMinhasVagasRecrutador('Thaeny Soares'));
                break;
            case '#gerenciar-recrutadores':
                trocarEstiloPagina('gerenciar-recrutadores');
                app.appendChild(renderGerenciarRecrutadores());
                break;
            case '#cadastrar-recrutador':
                trocarEstiloPagina('cadastrar-recrutador');
<<<<<<< Updated upstream
                app.appendChild(renderCadastrarRecrutador());
                break;
            case '#gerenciar-candidaturas':
                trocarEstiloPagina('gerenciar-candidaturas');
                app.appendChild(renderGerenciarCandidaturas());
=======
                app.appendChild(renderGerenciarRecrutadores());
                {
                    const dlg = document.createElement('dialog');
                    dlg.className = 'ct-dialog ct-recrutador-modal';
                    dlg.append(renderCadastrarRecrutador(true));
                    app.append(dlg);
                    dlg.showModal();
                    dlg.addEventListener('cancel', e => {
                        e.preventDefault();
                        location.hash = '#gerenciar-recrutadores';
                    });
                }
                break;
            case '#proximas-entrevistas':
                trocarEstiloPagina('candidaturas-recebidas-empresa');
                carregar(api('/api/painel/permissoes').then(p => {
                    if (!p.agenda || !p.gerenciar_candidatos) throw new Error('Permissão de agenda não concedida.');
                    return carregarCandidaturas();
                }), renderProximasEntrevistas);
                break;
            case '#gerenciar-candidaturas':
                trocarEstiloPagina('gerenciar-candidaturas');
                trocarEstiloPagina('candidaturas-recebidas-empresa');
                carregar(carregarCandidaturas(), renderCandidaturasRecebidasEmpresa);
>>>>>>> Stashed changes
                break;
            case '#vagas-inicio':
                trocarEstiloPagina('vagas-inicio');
                app.appendChild(renderVagasInicio());
                break;
            case '#criar-vaga':
                trocarEstiloPagina('criar-vaga');
<<<<<<< Updated upstream
                app.appendChild(renderCriarVaga());
=======
                {
                    const id = sessionStorage.getItem('vagaEdicaoV4');
                    sessionStorage.removeItem('vagaEdicaoV4');
                    if (id) {
                        api('/api/vagas/' + encodeURIComponent(id)).then(vaga => {
                            if (window.location.hash === '#criar-vaga') app.appendChild(renderCriarVaga(vaga));
                        }).catch(erro => {
                            const aviso = document.createElement('p');
                            aviso.textContent = erro.message;
                            app.appendChild(aviso);
                        });
                    } else if (obterPerfilUsuarioLogado() === 'recrutador') app.appendChild(renderCriarVaga());
                    else window.location.hash = '#gerenciar-vagas';
                }
>>>>>>> Stashed changes
                break;
            case '#meu-plano':
                trocarEstiloPagina('minha-assinatura');
                app.appendChild(renderMinhaAssinatura('empresa'));
                break;
            case '#candidaturas-recebidas-recrutador':
            case '#recebidas-recrutador':
                trocarEstiloPagina('candidaturas-recebidas-recrutador');
<<<<<<< Updated upstream
                app.appendChild(renderCandidaturasRecebidasRecrutador('Thaeny Soares'));
=======
                carregar(carregarCandidaturas(), renderCandidaturasRecebidasRecrutador);
>>>>>>> Stashed changes
                break;
            case '#candidaturas-recebidas-empresa':
            case '#candidaturas-recebidas':
                trocarEstiloPagina('candidaturas-recebidas-empresa');
<<<<<<< Updated upstream
                app.appendChild(renderCandidaturasRecebidasEmpresa('Thaeny Soares'));
=======
                carregar(carregarCandidaturas(), renderCandidaturasRecebidasEmpresa);
>>>>>>> Stashed changes
                break;
            case '#meus-planos-empresa':
                trocarEstiloPagina('meus-planos-empresa');
                app.appendChild(renderMeusPlanosEmpresa());
                break;
            case '#alterar-planos':
                trocarEstiloPagina('alterar-planos');
                app.appendChild(renderAlterarPlanos('empresa'));
                break;
            case '#buscar-candidatos':
            case '#banco-talentos':
                trocarEstiloPagina('banco-talentos');
<<<<<<< Updated upstream
                app.appendChild(renderBancoTalentos());
                break;
            case '#candidatos-favoritos':
                trocarEstiloPagina('candidatos-favoritados');
                app.appendChild(renderCandidatosFavoritados());
                break;
            case '#relatorio-vagas':
                trocarEstiloPagina('relatorio-vagas');
                app.appendChild(renderRelatorioVagas());
                break;
            case '#relatorio-recrutador':
                trocarEstiloPagina('relatorio-recrutador');
                app.appendChild(renderRelatorioRecrutadores());
=======
                carregar(carregarTalentos(), renderBancoTalentos);
                break;
            case '#candidatos-favoritos':
                trocarEstiloPagina('candidatos-favoritados');
                carregar(carregarTalentos(), renderCandidatosFavoritados);
                break;
            case '#relatorio-vagas':
                trocarEstiloPagina('relatorio-vagas');
                carregar(api('/api/painel/relatorios'), renderRelatorioVagas);
                break;
            case '#relatorio-recrutador':
                trocarEstiloPagina('relatorio-recrutador');
                carregar(api('/api/painel/relatorios'), renderRelatorioRecrutadores);
                break;
            case '#adicionar-filial':
                trocarEstiloPagina('adicionar-filial');
                app.appendChild(renderAdicionarFilial({ rotaVoltar: '#gerenciar-filiais' }));
                break;
            case '#minhas-vagas':
                if (obterPerfilUsuarioLogado() === 'recrutador') {
                    trocarEstiloPagina('minhas-vagas-recrutador');
                    app.appendChild(renderMinhasVagasRecrutador());
                } else {
                    trocarEstiloPagina('gerenciar-vagas');
                    app.appendChild(renderMinhasVagas('empresa'));
                }
                break;
            case '#gerenciar-filiais':
                trocarEstiloPagina('gerenciar-recrutadores');
                app.appendChild(renderGerenciarFiliais());
                break;
            case '#gerenciar-usuarios':
                mostrarAdministracao(renderGerenciarUsuarios);
                break;
            case '#gerenciar-planos':
                mostrarAdministracao(renderGerenciarPlanos);
                break;
            case '#gerenciar-assinaturas':
                mostrarAdministracao(renderGerenciarAssinaturas);
                break;
            case '#pagamentos-admin':
                mostrarAdministracao(renderPagamentosAdm);
                break;
            case '#relatorio-usuarios':
                mostrarAdministracao(renderRelatorioUsuariosAdm);
                break;
            case '#relatorio-assinaturas':
                mostrarAdministracao(renderRelatorioAssinaturasAdm);
                break;
            case '#relatorio-financeiro':
                mostrarAdministracao(renderRelatorioFinanceiroAdm);
                break;
            case '#planos/novo':
                mostrarAdministracao(() => renderFormPlanoAdm('novo'));
>>>>>>> Stashed changes
                break;
            case '#home':
            default:
                trocarEstiloPagina('home');
                app.appendChild(renderHome());
                break;
        }

<<<<<<< Updated upstream
=======
        const demonstrativas = ['#meus-dados', '#meus-dados-candidato', '#meu-plano', '#meus-planos-empresa', '#alterar-planos'];
        if ((demonstrativas.includes(hash) && !(hash === '#gerenciar-vagas' && obterPerfilUsuarioLogado() === 'recrutador'))) {
            const aviso = document.createElement('p');
            aviso.textContent = 'Interface preservada; dados locais ou demonstrativos, sem integração completa com o banco.';
            (app.querySelector('main') || app).prepend(aviso);
        }
>>>>>>> Stashed changes
        window.scrollTo(0, 0);
    }

    window.addEventListener('hashchange', navegar);
    navegar();
}