import { renderHome } from '../pages/home.js';
import { renderPlanos } from '../pages/planos.js';
import { renderRecursos } from '../pages/recursos.js';
import { renderSobreNos } from '../pages/sobre-nos.js';
import { renderSuporte } from '../pages/suporte.js';
import { renderCandidatoVagas } from '../pages/candidato-vagas.js';
import { renderLogin } from '../pages/login.js';
import { renderVagasInicio } from '../pages/vagas-inicio.js';
import { renderCadastroConcluido } from '../pages/cadastro-concluido.js';
import { renderRecrutadorCadastrado } from '../pages/recrutador-cadastrado.js';
import { renderPlanoAlterado } from '../pages/plano-alterado.js';
import { renderCadastro } from '../pages/cadastro.js';
import { renderCandidaturaEnviada } from '../pages/candidatura-enviada.js';
import { renderMinhasCandidaturas } from '../pages/minhas-candidaturas.js';
import { criarModalSair } from '../components/modal-sair.js';
import { renderMinhaAssinatura } from '../pages/minha-assinatura.js';
import { renderAlterarPlanos } from '../pages/alterar-planos.js';
import { renderRelatorioRecrutadores } from '../pages/relatorio-recrutadores.js';
import { renderConfiguracaoConta } from '../pages/configuracao-conta.js';
import { renderRelatorioVagas } from '../pages/relatorio-vagas.js';
import { renderCriarVaga } from '../pages/criar-vagas.js';
import { renderMinhasVagasRecrutador } from '../pages/minhas-vagas-recrutador.js';
import { renderDashboardRecrutador } from '../pages/dashboard-recrutador.js';
import { renderDashboardEmpresa } from '../pages/dashboard-empresa.js';
import { renderModalDetalhesVaga } from '../pages/modal-detalhes-vaga.js';
import { abrirModalConfirmacaoCandidatura } from '../components/modal-confirmar-candidatura.js';
import { criarBannerCookies, obterConsentimentoCookies } from '../components/banner-cookies.js';
import { renderTipoCadastro } from '../pages/tipo-cadastro.js';
import { renderBancoTalentos } from '../pages/banco-talentos.js';
import { renderAdicionarFilial } from '../pages/adicionar-filial.js';
import { renderMeusDadosEmpresa } from '../pages/meus-dados-empresa.js';


function removerBannerCookies() {
    const banner = document.getElementById('banner-cookies-conectatalent');
    if (banner) {
        banner.remove();
    }
}

function atualizarBannerCookiesRota(ehHome) {
    if (!ehHome) {
        removerBannerCookies();
        return;
    }

    if (!obterConsentimentoCookies()) {
        criarBannerCookies({
            linkPoliticaPrivacidade: "#sobre-nos"
        });
    }
}

function trocarEstiloPagina(nomePagina) {
    const estiloAnterior = document.getElementById('estilo-Dinamico-pagina');
    if (estiloAnterior) {
        estiloAnterior.remove();
    }

    const estilosMap = {
        "meus-dados-empresa": './view/css/meus-dados-empresa.css',
        "adicionar-filial": './view/css/adicionar-filial.css',
        "banco-talentos": './view/css/banco-talentos.css',
        "tipo-cadastro": './view/css/tipo-cadastro.css',
        "modal-detalhes-vaga": './css/modal-detalhes-vaga.css',
        "dashboard-empresa": './css/dashboard-empresa.css',
        "dashboard-recrutador": './css/dashboard-recrutador.css',
        "minhas-vagas": './css/minhas-vagas.css',
        "gerenciar-vagas": './css/gerenciar-vagas.css',
        "criar-vagas": './css/criar-vagas.css',
        "relatorio-vagas": './css/relatorio-vagas.css',
        "configuracao-conta": './css/configuracao-conta.css',
        "relatorio-recrutadores": './css/relatorio-recrutadores.css',
        "alterar-planos": './css/alterar-planos.css',
        "minha-assinatura": './css/minha-assinatura.css',
        "minhas-candidaturas": './css/minhas-candidaturas.css',
        'cadastro': './css/cadastro.css',
        'recrutador-cadastrado': './css/recrutador-cadastrado.css',
        'plano-alterado': './css/plano-alterado.css',
        'cadastro-concluido': './css/cadastro-concluido.css',
        'login': './css/login.css',
        'candidato-vagas': './css/candidato-vagas.css',
        'candidatura-enviada': './css/candidatura-enviada.css',
        'vagas-inicio': './css/vagas-inicio.css',
        'home': './css/home.css',
        'sobre-nos': './css/sobre-nos.css',
        'recursos': './css/recursos.css',
        'planos': './css/planos.css',
        'suporte': './css/suporte.css'
    };

    const caminhoCss = estilosMap[nomePagina];

    if (caminhoCss) {
        const link = document.createElement('link');
        link.id = 'estilo-Dinamico-pagina';
        link.rel = 'stylesheet';
        link.href = caminhoCss;
        document.head.appendChild(link);
    }
}

export function iniciarRouter() {
    const app = document.getElementById('app');

    criarModalSair({
        onConfirmarSaida: () => {
            window.location.hash = '#home';
        }
    });

    function navegar() {
        const hash = window.location.hash;
        app.innerHTML = '';
        let ehHome = false;

        switch (hash) {
             case "#dados-empresa":
                trocarEstiloPagina('dados-empresa');
                app.appendChild(renderMeusDadosEmpresa());
                break;
            case "#adicionar-filial":
                trocarEstiloPagina('adicionar-filial');
                app.appendChild(renderAdicionarFilial());
                break;
            case "#banco-talentos":
                trocarEstiloPagina('banco-talentos');
                app.appendChild(renderBancoTalentos());
                break;
            case "#tipo-cadastro":
                trocarEstiloPagina('tipo-cadastro');
                app.appendChild(renderTipoCadastro());
                break;
            case "#detalhes-vaga":
                trocarEstiloPagina('modal-detalhes-vaga');
                app.appendChild(renderModalDetalhesVaga());
                break;
            case '#dashboard-empresa':
                trocarEstiloPagina('dashboard-empresa');
                app.appendChild(renderDashboardEmpresa());
                break;
            case '#dashboard-recrutador':
                trocarEstiloPagina('dashboard-recrutador');
                app.appendChild(renderDashboardRecrutador());
                break;
            case '#minhas-vagas':
                trocarEstiloPagina('minhas-vagas');
                app.appendChild(renderMinhasVagasRecrutador());
                break;
            case '#minhas-vagas-recrutador':
                trocarEstiloPagina('minhas-vagas-recrutador');
                app.appendChild(renderMinhasVagasRecrutador('Thaeny Soares'));
                break;
            case '#criar-vagas':
                trocarEstiloPagina('criar-vagas');
                app.appendChild(renderCriarVaga());
                break;
            case '#relatorio-vagas':
                trocarEstiloPagina('relatorio-vagas');
                app.appendChild(renderRelatorioVagas());
                break;
            case '#configuracao-conta':
                trocarEstiloPagina('configuracao-conta');
                app.appendChild(renderConfiguracaoConta());
                break;
            case '#relatorio-recrutadores':
                trocarEstiloPagina('relatorio-recrutadores');
                app.appendChild(renderRelatorioRecrutadores());
                break;
            case '#alterar-planos':
                trocarEstiloPagina('alterar-planos');
                app.appendChild(renderAlterarPlanos());
                break;
            case '#minha-assinatura':
                trocarEstiloPagina('minha-assinatura');
                app.appendChild(renderMinhaAssinatura());
                break;
            case '#minhas-candidaturas':
                trocarEstiloPagina('minhas-candidaturas');
                app.appendChild(renderMinhasCandidaturas());
                break;
            case '#cadastro':
                trocarEstiloPagina('cadastro');
                app.appendChild(renderCadastro());
                break;
            case '#plano-alterado':
                trocarEstiloPagina('plano-alterado');
                app.appendChild(renderPlanoAlterado());
                break;
            case '#login':
                trocarEstiloPagina('login');
                app.appendChild(renderLogin());
                break;
            case '#cadastro-concluido':
                trocarEstiloPagina('cadastro-concluido');
                app.appendChild(renderCadastroConcluido());
                break;
            case '#recrutador-cadastrado':
                trocarEstiloPagina('recrutador-cadastrado');
                app.appendChild(renderRecrutadorCadastrado());
                break;
            case '#sobre-nos':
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
            case '#candidato-vagas':
                trocarEstiloPagina('candidato-vagas');
                app.appendChild(renderCandidatoVagas());
                break;
            case '#vagas-inicio':
                trocarEstiloPagina('vagas-inicio');
                app.appendChild(renderVagasInicio());
                break;
            case '#candidatura-enviada':
                trocarEstiloPagina('candidatura-enviada');
                app.appendChild(renderCandidaturaEnviada());
                break;
            case '#home':
            case '':
            default:
                ehHome = true;
                trocarEstiloPagina('home');
                app.appendChild(renderHome());
                break;
        }

        atualizarBannerCookiesRota(ehHome);
        window.scrollTo(0, 0);
    }

    window.addEventListener('hashchange', navegar);
    window.addEventListener('load', navegar);
}