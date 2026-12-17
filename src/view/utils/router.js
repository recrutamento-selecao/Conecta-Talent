import { renderHome } from '../pages/home.js';
import { renderLogin } from '../pages/login.js';
import { renderRedefinirSenha } from '../pages/redefinir-senha.js';
import { renderPlanos } from '../pages/planos.js';
import { renderRecursos } from '../pages/recursos.js';
import { renderSobreNos } from '../pages/sobre-nos.js';
import { renderSuporte } from '../pages/suporte.js';
import { renderTipoCadastro } from '../pages/tipo-cadastro.js';
import renderCadastroEmpresa from '../pages/cadastro-empresa.js';
import renderCadastroCandidato from '../pages/cadastro-candidato.js';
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
import { renderAdicionarFilial } from '../pages/adicionar-filial.js';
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
import { renderGerenciarPlanos, PLANOS_ADM_INICIAIS } from '../pages/gerenciar-planos.js';
import { renderFormPlanoAdm } from '../pages/form-plano-adm.js';
import { renderGerenciarUsuarios } from '../pages/gerenciar-usuarios.js';
import { renderGerenciarAssinaturas, renderVisualizarAssinatura } from '../pages/gerenciar-assinaturas.js';
import { renderPagamentosAdm, renderVisualizarPagamento } from '../pages/pagamentos-admin.js';
import { criarSidebar } from '../components/sidebar.js';

const ROTA_DASHBOARD_POR_PERFIL = {
    administrador: '#dashboard-administrador',
    empresa: '#dashboard-empresa',
    recrutador: '#dashboard-recrutador',
    candidato: '#dashboard-candidato'
};

// Rotas que exigem autenticação e definem quais perfis podem acessá-las
const PERMISSOES_POR_ROTA = {
    // Candidato
    '#dashboard-candidato': ['candidato'],
    '#candidato-vagas': ['candidato'],
    '#vagas-inicio': ['candidato'],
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
    '#adicionar-filial': ['empresa'],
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
    '#minhas-vagas': ['empresa', 'recrutador'],
    '#gerenciar-vagas': ['empresa', 'recrutador'],
    '#criar-vaga': ['empresa', 'recrutador'],
    '#gerenciar-candidaturas': ['empresa', 'recrutador'],
    '#buscar-candidatos': ['empresa', 'recrutador'],
    '#banco-talentos': ['empresa', 'recrutador'],
    '#candidatos-favoritos': ['empresa', 'recrutador'],

    // Administrador
    '#dashboard-administrador': ['administrador'],
    '#relatorio-vagas': ['administrador'],
    '#relatorio-recrutador': ['administrador'],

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

function verificarAcesso(hash) {
    const rotaLimpa = (hash || '').split('?')[0];
    const perfisPermitidos = PERMISSOES_POR_ROTA[rotaLimpa];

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
        'mfa-config': './view/css/mfaConfig.css',
        'cadastro': './view/css/cadastro.css',
        'cadastro-empresa': './view/css/cadastro-empresa.css',
        'cadastro-candidato': './view/css/cadastro-candidato.css',
        'login': './view/css/login.css',
        'redefinir-senha': './view/css/login.css',
        'candidato-vagas': './view/css/candidato-vagas.css',
        'vagas-favoritas-candidato': './view/css/vagas-favoritas-candidato.css',
        'minhas-candidaturas': './view/css/banco-talentos.css',
        'curriculo-candidato': './view/css/curriculo-candidato.css',
        'meus-dados': './view/css/meus-dados.css',
        'meus-dados-recrutador': './view/css/meus-dados.css',
        'dados-empresa': './view/css/meus-dados-empresa.css',
        'adicionar-filial': './view/css/adicionar-filial.css',
        'alterar-senha-empresa': './view/css/alterar-senha-empresa.css',
        'alterar-senha-candidato': './view/css/alterar-senha-empresa.css',
        'minhas-vagas': './view/css/minhas-vagas.css',
        'gerenciar-vagas': './view/css/minhas-vagas.css',
        'minhas-vagas-recrutador': './view/css/banco-talentos.css',
        'gerenciar-recrutadores': './view/css/gerenciar-recrutador.css',
        'cadastrar-recrutador': './view/css/gerenciar-recrutador.css',
        'gerenciar-candidaturas': './view/css/gerenciar-candidaturas.css',
        'vagas-inicio': './view/css/vagas-inicio.css',
        'criar-vaga': './view/css/criar-vaga.css',
        'minha-assinatura': './view/css/minha-assinatura.css',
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
        'tipo-cadastro': './view/css/tipo-cadastro.css',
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
    const hashBruto = window.location.hash || '#home';
    const semHashInicial = hashBruto.startsWith('#') ? hashBruto.slice(1) : hashBruto;
    const rotaPura = semHashInicial.split('#')[0].split('&')[0].split('?')[0];
    return rotaPura ? `#${rotaPura}` : '#home';
}

function extrairParametrosHash() {
    const hashBruto = window.location.hash || '';
    const queryString = hashBruto.includes('access_token=')
        ? hashBruto.slice(hashBruto.indexOf('access_token='))
        : hashBruto.replace(/^#/, '');
    return new URLSearchParams(queryString);
}

function extrairIdAssinaturaHash() {
    const hashBruto = window.location.hash || '';
    const semHash = hashBruto.startsWith('#') ? hashBruto.slice(1) : hashBruto;
    const [rota, query] = semHash.split('?');

    if (query) {
        const params = new URLSearchParams(query);
        if (params.get('id')) return params.get('id');
    }

    const partes = rota.replace(/^\/+/, '').split('/');
    if (partes[0] === 'assinaturas' && partes[1]) {
        return decodeURIComponent(partes[1]);
    }

    return sessionStorage.getItem('assinaturaSelecionadaAdm') || 'bluecore';
}

function extrairIdPagamentoHash() {
    const hashBruto = window.location.hash || '';
    const semHash = hashBruto.startsWith('#') ? hashBruto.slice(1) : hashBruto;
    const [rota, query] = semHash.split('?');

    if (query) {
        const params = new URLSearchParams(query);
        if (params.get('id')) return decodeURIComponent(params.get('id'));
    }

    const partes = rota.replace(/^\/+/, '').split('/');
    if (partes[0] === 'pagamentos' && partes[1]) {
        return decodeURIComponent(partes[1]);
    }

    return sessionStorage.getItem('pagamentoSelecionadoAdmin') || 'PAY-10842';
}

function montarLayoutAdmin(conteudo) {
    trocarEstiloPagina('dashboard-administrador');
    const layout = document.createElement('div');
    layout.className = 'pagina-layout-dashboard';
    layout.append(criarSidebar('administrador', 'Pedro Vitara'));
    const main = document.createElement('main');
    main.className = 'conteudo-principal';
    main.append(conteudo);
    layout.append(main);
    return layout;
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

    function navegar() {
        const hash = obterHashNormalizada();
        const params = extrairParametrosHash();
        const ehRecuperacao =
            hash === '#redefinir-senha' ||
            hash === '#/redefinir-senha' ||
            params.get('type') === 'recovery' ||
            hash.includes('type=recovery');

        if (!ehRecuperacao) {
            const acesso = verificarAcesso(hash);
            if (!acesso.permitido && acesso.redirecionarPara) {
                alert('Você não tem permissão para acessar esta tela.');
                if (window.location.hash !== acesso.redirecionarPara) {
                    window.location.hash = acesso.redirecionarPara;
                    return;
                }
            }
        }

        app.innerHTML = '';

        if (ehRecuperacao) {
            const accessToken = params.get('access_token') || '';
            const refreshToken = params.get('refresh_token') || '';

            trocarEstiloPagina('redefinir-senha');
            renderRedefinirSenha(app, {
                onConfirmarNovaSenha: async (novaSenha) => {
                    if (!accessToken) {
                        throw new Error('Token de recuperação não encontrado na URL. Solicite um novo link.');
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
                onIrParaLogin: () => {
                    window.history.replaceState(null, '', '#login');
                    window.dispatchEvent(new HashChangeEvent('hashchange'));
                }
            });
            window.scrollTo(0, 0);
            return;
        }

        const hashSemBarra = hash.replace(/^#\/+/, '#');

        if (hashSemBarra.startsWith('#pagamentos/')) {
            const idPagamento = extrairIdPagamentoHash();
            const tela = renderVisualizarPagamento(idPagamento, {
                onVoltar: () => {
                    window.location.hash = '#pagamentos';
                },
                onVerEmpresa: () => {
                    window.location.hash = '#gerenciar-usuarios';
                }
            });
            app.append(montarLayoutAdmin(tela));
            window.scrollTo(0, 0);
            return;
        }

        switch (hashSemBarra) {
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
            case '#cadastro-candidato':
                trocarEstiloPagina('cadastro-candidato');
                app.appendChild(renderCadastroCandidato());
                break;
            case '#login':
                trocarEstiloPagina('login');
                app.appendChild(renderLogin());
                break;
            case '#gerenciar-usuarios': {
                app.append(montarLayoutAdmin(renderGerenciarUsuarios()));
                break;
            }
            case '#gerenciar-assinaturas':
            case '#assinaturas': {
                const tela = renderGerenciarAssinaturas({
                    onVisualizar: (assinatura) => {
                        sessionStorage.setItem('assinaturaSelecionadaAdm', assinatura.id);
                        window.location.hash = `#visualizar-assinatura?id=${encodeURIComponent(assinatura.id)}`;
                    }
                });
                app.append(montarLayoutAdmin(tela));
                break;
            }
            case '#visualizar-assinatura':
            case '#assinaturas/bluecore':
            case '#assinaturas/technova':
            case '#assinaturas/inova-rh':
            case '#assinaturas/grupo-alfa':
            case '#assinaturas/startup-hub':
            case '#assinaturas/instituto-futuro': {
                const idAssinatura = extrairIdAssinaturaHash();
                const tela = renderVisualizarAssinatura(idAssinatura, {
                    onVoltar: () => {
                        window.location.hash = '#gerenciar-assinaturas';
                    },
                    onVerEmpresa: () => {
                        window.location.hash = '#gerenciar-usuarios';
                    }
                });
                app.append(montarLayoutAdmin(tela));
                break;
            }
            case '#pagamentos':
            case '#gerenciar-pagamentos': {
                const tela = renderPagamentosAdmin({
                    onVisualizar: (pagamento) => {
                        sessionStorage.setItem('pagamentoSelecionadoAdm', pagamento.id);
                        window.location.hash = `#visualizar-pagamento?id=${encodeURIComponent(pagamento.id)}`;
                    }
                });
                app.append(montarLayoutAdmin(tela));
                break;
            }
            case '#visualizar-pagamento': {
                const idPagamento = extrairIdPagamentoHash();
                const tela = renderVisualizarPagamento(idPagamento, {
                    onVoltar: () => {
                        window.location.hash = '#pagamentos';
                    },
                    onVerEmpresa: () => {
                        window.location.hash = '#gerenciar-usuarios';
                    }
                });
                app.append(montarLayoutAdmin(tela));
                break;
            }
            case '#gerenciar-planos': {
                const tela = renderGerenciarPlanos(PLANOS_ADM_INICIAIS, {
                    onNovoPlano: () => {
                        window.location.hash = '#novo-plano';
                    },
                    onEditarPlano: (plano) => {
                        sessionStorage.setItem('planoEditandoAdm', JSON.stringify(plano));
                        window.location.hash = '#editar-plano';
                    }
                });
                app.append(montarLayoutAdmin(tela));
                break;
            }
            case '#novo-plano': {
                const tela = renderFormPlanoAdm('novo', null, {
                    onVoltar: () => {
                        window.location.hash = '#gerenciar-planos';
                    }
                });
                app.append(montarLayoutAdmin(tela));
                break;
            }
            case '#editar-plano': {
                let planoSalvo = null;
                try {
                    const bruto = sessionStorage.getItem('planoEditandoAdm');
                    planoSalvo = bruto ? JSON.parse(bruto) : null;
                } catch {
                    planoSalvo = null;
                }
                const tela = renderFormPlanoAdm('editar', planoSalvo, {
                    onVoltar: () => {
                        window.location.hash = '#gerenciar-planos';
                    }
                });
                app.append(montarLayoutAdmin(tela));
                break;
            }
            case '#candidato-vagas':
                trocarEstiloPagina('candidato-vagas');
                app.appendChild(renderCandidatoVagas());
                break;
            case '#vagas-favoritas':
            case '#vagas-favoritas-candidato':
                trocarEstiloPagina('vagas-favoritas-candidato');
                app.appendChild(renderVagasFavoritasCandidato());
                break;
            case '#minhas-candidaturas':
                trocarEstiloPagina('minhas-candidaturas');
                app.appendChild(renderMinhasCandidaturas());
                break;
            case '#curriculo':
            case '#curriculo-candidato':
                trocarEstiloPagina('curriculo-candidato');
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
                break;
            case '#dashboard-administrador':
                trocarEstiloPagina('dashboard-administrador');
                app.appendChild(renderDashboardAdministrador());
                break;
            case '#verificacao':
            case '#2fa':
                trocarEstiloPagina('verificacao');
                app.appendChild(renderVerificacao());
                break;
            case '#mfa-config':
            case '#mfa':
                trocarEstiloPagina('mfa-config');
                app.appendChild(renderMFAConfig());
                break;
            case '#meus-dados':
            case '#meus-dados-candidato':
                trocarEstiloPagina('meus-dados');
                app.appendChild(renderMeusDados());
                break;
            case '#meus-dados-recrutador':
                trocarEstiloPagina('meus-dados-recrutador');
                app.appendChild(renderMeusDadosRecrutador('Thaeny Soares'));
                break;
            case '#dados-empresa':
            case '#meus-dados-empresa':
                trocarEstiloPagina('dados-empresa');
                app.appendChild(renderMeusDadosEmpresa('Empresa'));
                break;
            case '#adicionar-filial':
                trocarEstiloPagina('adicionar-filial');
                app.appendChild(renderAdicionarFilial({
                    rotaVoltar: '#dashboard-empresa'
                }));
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
            case '#minhas-vagas':
                trocarEstiloPagina('minhas-vagas');
                app.appendChild(
                    obterPerfilUsuarioLogado() === 'recrutador'
                        ? renderMinhasVagasRecrutador('Thaeny Soares')
                        : renderMinhasVagas()
                );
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
                app.appendChild(renderCadastrarRecrutador());
                break;
            case '#gerenciar-candidaturas':
                trocarEstiloPagina('gerenciar-candidaturas');
                app.appendChild(renderGerenciarCandidaturas());
                break;
            case '#vagas-inicio':
                trocarEstiloPagina('vagas-inicio');
                app.appendChild(renderVagasInicio());
                break;
            case '#criar-vaga':
                trocarEstiloPagina('criar-vaga');
                app.appendChild(renderCriarVaga());
                break;
            case '#meu-plano':
                trocarEstiloPagina('minha-assinatura');
                app.appendChild(renderMinhaAssinatura('empresa'));
                break;
            case '#candidaturas-recebidas-recrutador':
            case '#recebidas-recrutador':
                trocarEstiloPagina('candidaturas-recebidas-recrutador');
                app.appendChild(renderCandidaturasRecebidasRecrutador('Thaeny Soares'));
                break;
            case '#candidaturas-recebidas-empresa':
            case '#candidaturas-recebidas':
                trocarEstiloPagina('candidaturas-recebidas-empresa');
                app.appendChild(renderCandidaturasRecebidasEmpresa('Thaeny Soares'));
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
                break;
            case '#home':
            default:
                trocarEstiloPagina('home');
                app.appendChild(renderHome());
                break;
        }

        window.scrollTo(0, 0);
    }

    window.addEventListener('hashchange', navegar);
    window.addEventListener('load', navegar);
}