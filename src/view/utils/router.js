import { renderHome } from '../pages/home.js';
import { renderPlanos } from '../pages/planos.js';
import { renderRecursos } from '../pages/recursos.js';
import { renderSobreNos } from '../pages/sobre-nos.js';
import { renderSuporte } from '../pages/suporte.js';
import { renderTipoCadastro } from '../pages/tipo-cadastro.js';
import { renderGerenciarFiliais } from '../pages/filial.js';
import { renderAdicionarFilial, salvarFilialNoBackend } from '../pages/adicionar-filial.js';
import { renderFilialCadastrada } from '../pages/filial-cadastrada.js';
import { criarSidebar } from '../components/sidebar.js';
import { renderLoginPage } from '../pages/login.js';
import { renderDashboardEmpresa } from '../pages/dashboard-empresa.js';
import { renderModalExcluirConta } from '../pages/modal-excluir-conta.js';
import { renderModalExcluirRecrutador } from '../pages/modal-excluir-recrutador.js';
import { renderModalPausarVaga } from '../pages/modal-pausar-vaga.js';
import { renderModalBloquearUsuario } from '../pages/modal-bloquear-usuario.js';
import { renderModalExcluirUsuario } from '../pages/modal-excluir-usuario.js';
import { renderModalBloqueioSucesso } from '../pages/modal-bloqueio-sucesso.js';
import { renderModalExclusaoSucesso } from '../pages/modal-exclusao-sucesso.js';
import { renderModalPlanoCriado } from '../pages/modal-plano-criado.js';
import { renderModalConfirmarAlteracoes } from '../pages/modal-confirmar-alteracoes.js';
import { renderModalPlanoAtualizado } from '../pages/modal-plano-atualizado.js';
import { renderModalEtapaAdicionada } from '../pages/modal-etapa-adicionada.js';
import { renderModalMoverCandidato } from '../pages/modal-mover-candidato.js';
import { renderModalCandidatoMovido } from '../pages/modal-candidato-movido.js';
import { renderModalAgendarEntrevista } from '../pages/modal-agendar-entrevista.js';
import { renderModalEntrevistaAgendada } from '../pages/modal-entrevista-agendada.js';
import { renderModalCancelarAssinatura } from '../pages/modal-cancelar-assinatura.js';


function trocarEstiloPagina(nomePagina) {
    const estiloAnterior = document.getElementById('estilo-Dinamico-pagina');

    if (estiloAnterior) {
        estiloAnterior.remove();
    }

    const estilosMap = {
        'candidato-vagas': './view/css/candidato-vagas.css',
        'home': './view/css/home.css',
        'sobre-nos': './view/css/sobre-nos.css',
        'recursos': './view/css/recursos.css',
        'planos': './view/css/planos.css',
        'suporte': './view/css/suporte.css',
        'tipo-cadastro': './view/css/tipo-cadastro.css',
        'login': './view/css/login.css',
        'dashboard-empresa': './view/css/dashboard.css',
        'gerenciar-filial': './css/gerenciar-filial.css',
        'adicionar-filial': './css/adicionar-filial.css',
        'filial-cadastrada': './css/filial-cadastrada.css'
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

// Traduz a unidade devolvida pelo back-end para o formato esperado pela tela
function mapearFilial(u) {
    const e = Array.isArray(u.endereco) ? u.endereco[0] : u.endereco;

    return {
        id: u.id_unidade,
        nomeFantasia: u.nome_fantasia,
        cnpj: u.cnpj,
        tipo: u.tipo_estabelecimento,
        cep: e?.cep ?? '',
        logradouro: e?.logradouro ?? '',
        numero: e?.numero ?? '',
        complemento: e?.complemento ?? '',
        bairro: e?.bairro ?? '',
        cidade: e?.cidade ?? '',
        uf: e?.estado ?? ''
    };
}

// Salva a edição da filial no back-end; lança erro com a mensagem do servidor se falhar
async function editarFilialNoBackend(filial) {
    const token = localStorage.getItem('token');

    if (!token) {
        throw new Error('Sessão não encontrada. Faça login novamente.');
    }

    const resposta = await fetch(`/adicionar/filial/${filial.id}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
            nome_fantasia: filial.nomeFantasia,
            cnpj: filial.cnpj,
            endereco: {
                cep: filial.cep,
                logradouro: filial.logradouro,
                numero: filial.numero,
                complemento: filial.complemento || null,
                bairro: filial.bairro,
                cidade: filial.cidade,
                estado: filial.uf
            }
        })
    });

    if (!resposta.ok) {
        let mensagem = 'Não foi possível salvar as alterações da filial.';

        try {
            const erro = await resposta.json();
            mensagem = erro.mensagem || erro.erro || erro.error || mensagem;
        } catch {
            // mantém a mensagem padrão
        }

        throw new Error(mensagem);
    }
}

// Exclui a filial no back-end; lança erro com a mensagem do servidor se falhar
async function excluirFilialNoBackend(filial) {
    const token = localStorage.getItem('token');

    if (!token) {
        throw new Error('Sessão não encontrada. Faça login novamente.');
    }

    const resposta = await fetch(`/adicionar/filial/${filial.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!resposta.ok) {
        let mensagem = 'Não foi possível excluir a filial.';

        try {
            const erro = await resposta.json();
            mensagem = erro.mensagem || erro.erro || erro.error || mensagem;
        } catch {
            // mantém a mensagem padrão
        }

        throw new Error(mensagem);
    }
}

export function iniciarRouter() {
    const app = document.getElementById('app');

    function renderizarComSidebarEmpresa(pagina) {
        const conteudo = document.createElement('main');
        conteudo.className = 'conteudo-principal';
        conteudo.appendChild(pagina);

        app.append(criarSidebar('empresa', 'Teste UDA'), conteudo);

        return conteudo;
    }

    // Busca as filiais cadastradas no backend.
    async function carregarFiliais(area, hashAtual) {
        try {
            const token = localStorage.getItem('token');

            if (!token) {
                throw new Error(
                    'Sessão não encontrada. Faça login novamente para visualizar as filiais.'
                );
            }

            const resposta = await fetch('/adicionar/filial', {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!resposta.ok) {
                let mensagem = 'Não foi possível carregar as filiais.';

                try {
                    const erro = await resposta.json();
                    mensagem = erro.mensagem || erro.erro || erro.error || mensagem;
                } catch {
                    // Mantém a mensagem padrão caso a resposta não seja JSON.
                }

                throw new Error(mensagem);
            }

            const dados = await resposta.json();

            if (!Array.isArray(dados.unidades)) {
                throw new Error('O servidor retornou um formato inválido de filiais.');
            }

            const filiais = dados.unidades.map(mapearFilial);

            // Impede que uma resposta antiga altere uma página já abandonada.
            if (window.location.hash !== hashAtual) {
                return;
            }

            // Remove eventual registro temporário antigo.
            sessionStorage.removeItem('conecta_talent_nova_filial');

            area.replaceChildren(
                renderGerenciarFiliais({
                    filiais,
                    aoExcluir: excluirFilialNoBackend,
                    aoSalvar: async (registro, original) => {
                        if (original) await editarFilialNoBackend(registro);
                    }
                })
            );

        } catch (erro) {
            console.error('Erro ao carregar filiais:', erro);

            if (window.location.hash !== hashAtual) {
                return;
            }

            area.innerHTML = `
                <section style="padding: 24px;">
                    <h2>Não foi possível carregar as filiais</h2>
                    <p>${erro.message}</p>
                    <button type="button" id="tentarCarregarFiliais">
                        Tentar novamente
                    </button>
                </section>
            `;

            area.querySelector('#tentarCarregarFiliais')
                ?.addEventListener('click', () => {
                    area.innerHTML = '<p style="padding: 24px;">Carregando filiais...</p>';
                    carregarFiliais(area, hashAtual);
                });
        }
    }

    function navegar() {
        const hash = window.location.hash;
        app.innerHTML = '';

        switch (hash) {
            case '#login':
                trocarEstiloPagina('login');
                app.appendChild(renderLoginPage());
                break;

            case '#dashboard-empresa':
                trocarEstiloPagina('dashboard-empresa');
                app.appendChild(renderDashboardEmpresa());
                break;

            case '#tipo-cadastro':
                trocarEstiloPagina('tipo-cadastro');
                app.appendChild(renderTipoCadastro());
                break;

            case '#gerenciar-filial':
            case '#filial': {
                trocarEstiloPagina('gerenciar-filial');

                const carregamento = document.createElement('div');
                carregamento.innerHTML = `
                    <p style="padding: 24px;">Carregando filiais...</p>
                `;

                const conteudo = renderizarComSidebarEmpresa(carregamento);

                carregarFiliais(conteudo, hash);
                break;
            }

            case '#adicionar-filial':
                trocarEstiloPagina('adicionar-filial');

                renderizarComSidebarEmpresa(renderAdicionarFilial({
                    rotaVoltar: '#filial-cadastrada',

                    aoCancelar: () => {
                        window.location.hash = '#gerenciar-filial';
                    },

                    aoSalvar: async (dados) => {
                        const resultado = await salvarFilialNoBackend(dados);

                        // guarda no formato usado pelas telas (dados do formulário + id gerado no banco)
                        sessionStorage.setItem(
                            'conecta_talent_filial_cadastrada',
                            JSON.stringify({ ...dados, id: resultado.unidade?.id_unidade })
                        );

                        sessionStorage.removeItem('conecta_talent_nova_filial');
                    }
                }));
                break;

            case '#filial-cadastrada':
                trocarEstiloPagina('filial-cadastrada');

                renderizarComSidebarEmpresa(renderFilialCadastrada({
                    rotaLista: '#gerenciar-filial',
                    rotaAdicionar: '#adicionar-filial'
                }));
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

            case '#excluir-conta':
                app.appendChild(renderModalExcluirConta({
                    aoConfirmar: () => alert('Conta excluída com sucesso!'),
                    aoCancelar: () => {
                        window.location.hash = '#home';
                    }
                }));
                break;

            case '#excluir-recrutador':
                app.appendChild(renderModalExcluirRecrutador({
                    nomeRecrutador: 'Carlos Silva',
                    aoConfirmar: () => alert('Recrutador excluído com sucesso!'),
                    aoCancelar: () => {
                        window.location.hash = '#home';
                    }
                }));
                break;

            case '#pausar-vaga':
                app.appendChild(renderModalPausarVaga({
                    aoPausar: () => alert('Vaga pausada com sucesso!'),
                    aoCancelar: () => {
                        window.location.hash = '#home';
                    }
                }));
                break;

            case '#bloquear-usuario':
                app.appendChild(renderModalBloquearUsuario({
                    motivos: [
                        'Violação dos termos de uso',
                        'Atividade suspeita',
                        'Outro'
                    ],

                    aoConfirmar: ({ motivo, observacoes }) => {
                        console.log('Bloqueio:', { motivo, observacoes });
                        alert('Usuário bloqueado com sucesso!');
                    },

                    aoCancelar: () => {
                        window.location.hash = '#home';
                    }
                }));
                break;

            case '#excluir-usuario':
                app.appendChild(renderModalExcluirUsuario({
                    motivos: [
                        'Solicitação do usuário',
                        'Violação dos termos de uso',
                        'Outro'
                    ],

                    aoConfirmar: ({ motivo }) => {
                        console.log('Exclusão:', { motivo });
                        alert('Usuário excluído com sucesso!');
                    },

                    aoCancelar: () => {
                        window.location.hash = '#home';
                    }
                }));
                break;

            case '#bloqueio-sucesso':
                app.appendChild(renderModalBloqueioSucesso({
                    nome: 'BlueCore Sistemas',
                    tipo: 'Empresa',
                    motivo: 'Violação dos termos de uso',
                    observacoes: 'Usuário realizou cadastro com informações inconsistentes.',

                    aoFechar: () => {
                        window.location.hash = '#home';
                    }
                }));
                break;

            case '#exclusao-sucesso':
                app.appendChild(renderModalExclusaoSucesso({
                    nome: 'BlueCore Sistemas',
                    tipo: 'Empresa',
                    motivo: 'Solicitação do usuário',
                    observacoes: 'Exclusão solicitada pela empresa.\nTodos os dados foram removidos do sistema.',

                    aoFechar: () => {
                        window.location.hash = '#home';
                    }
                }));
                break;

            case '#plano-criado':
                app.appendChild(renderModalPlanoCriado({
                    plano: {
                        nome: 'Profissional',
                        precoMensal: 149.9,
                        precoAnual: 1499,
                        recrutadores: 5,
                        vagas: 50,
                        candidatos: 1000,
                        status: 'Ativo'
                    },

                    aoIrParaPlanos: () => {
                        window.location.hash = '#home';
                    },

                    aoFechar: () => {
                        window.location.hash = '#home';
                    }
                }));
                break;

            case '#confirmar-alteracoes':
                app.appendChild(renderModalConfirmarAlteracoes({
                    nomePlano: 'Profissional',

                    alteracoes: [
                        { rotulo: 'Preço mensal', de: 149.9, para: 179.9, formato: 'moeda' },
                        { rotulo: 'Preço anual', de: 1499, para: 1799, formato: 'moeda' },
                        { rotulo: 'Recrutadores', de: 5, para: 10 },
                        { rotulo: 'Vagas', de: 50, para: 100 },
                        { rotulo: 'Candidatos', de: 1000, para: 2000 }
                    ],

                    aoConfirmar: () => alert('Alterações salvas com sucesso!'),

                    aoCancelar: () => {
                        window.location.hash = '#home';
                    }
                }));
                break;

            case '#plano-atualizado':
                app.appendChild(renderModalPlanoAtualizado({
                    plano: {
                        nome: 'Profissional',
                        precoMensal: 179.9,
                        precoAnual: 1799,
                        recrutadores: 10,
                        vagas: 100,
                        candidatos: 2000,
                        status: 'Ativo'
                    },

                    aoIrParaPlanos: () => {
                        window.location.hash = '#home';
                    },

                    aoFechar: () => {
                        window.location.hash = '#home';
                    }
                }));
                break;

            case '#etapa-adicionada':
                app.appendChild(renderModalEtapaAdicionada({
                    etapa: {
                        nome: 'Teste técnico',
                        tipo: 'Teste',
                        perguntas: 5,
                        duracao: 30,
                        notaMinima: 70
                    },

                    aoAdicionarOutra: () => {
                        window.location.hash = '#home';
                    },

                    aoVoltar: () => {
                        window.location.hash = '#home';
                    },

                    aoFechar: () => {
                        window.location.hash = '#home';
                    }
                }));
                break;

            case '#mover-candidato':
                app.appendChild(renderModalMoverCandidato({
                    candidato: {
                        nome: 'Ana Clara Silva',
                        cargo: 'Analista de Dados',
                        vaga: 'Analista de Dados Jr.'
                    },

                    etapaAtual: {
                        nome: 'Triagem',
                        status: 'Em andamento'
                    },

                    etapas: [
                        {
                            valor: 'teste-tecnico',
                            nome: 'Teste técnico',
                            descricao: 'Teste de conhecimentos definido pelo recrutador.'
                        },
                        {
                            valor: 'entrevista',
                            nome: 'Entrevista',
                            descricao: 'Entrevista com o recrutador ou responsável pela vaga.'
                        },
                        {
                            valor: 'contratacao',
                            nome: 'Contratação',
                            descricao: 'Etapa final para candidatos aprovados.'
                        }
                    ],

                    aoConfirmar: ({ etapa }) => {
                        console.log('Mover para:', etapa);
                        alert('Candidato movido com sucesso!');
                    },

                    aoCancelar: () => {
                        window.location.hash = '#home';
                    }
                }));
                break;

            case '#candidato-movido':
                app.appendChild(renderModalCandidatoMovido({
                    candidato: {
                        nome: 'Ana Clara Silva',
                        cargo: 'Analista de Dados'
                    },

                    vaga: {
                        titulo: 'Analista de Dados Jr.',
                        empresa: 'Tech Soluções'
                    },

                    etapaAnterior: 'Triagem',
                    etapaNova: 'Teste técnico',
                    dataMovimentacao: '12/09/2026 às 14:32',

                    movidoPor: {
                        nome: 'Juliana Martins',
                        cargo: 'Recrutadora'
                    },

                    observacao: 'O candidato foi encaminhado para a próxima etapa.',

                    aoVerCandidatura: () => {
                        window.location.hash = '#home';
                    },

                    aoFechar: () => {
                        window.location.hash = '#home';
                    }
                }));
                break;

            case '#agendar-entrevista':
                app.appendChild(renderModalAgendarEntrevista({
                    candidato: {
                        nome: 'Ana Clara Silva',
                        cargo: 'Analista de Dados',
                        local: 'São Paulo - SP',
                        modalidade: 'Híbrido',
                        email: 'ana.clara@email.com',
                        telefone: '(11) 91234-5678'
                    },

                    vaga: {
                        titulo: 'Analista de Dados Jr.',
                        empresa: 'Tech Soluções'
                    },

                    entrevistadores: [
                        { id: 1, nome: 'Juliana Martins' },
                        { id: 2, nome: 'Ricardo Pereira' },
                        { id: 3, nome: 'Carlos Silva' }
                    ],

                    entrevistadoresSelecionados: [1, 2],
                    dataInicial: new Date(2026, 8, 15),
                    dataMinima: new Date(2026, 0, 1),
                    horarioInicial: '10:00',
                    linkInicial: 'https://meet.google.com/abc-defg-hij',

                    aoConfirmar: (dados) => {
                        console.log('Agendamento:', dados);
                        alert('Entrevista agendada com sucesso!');
                    },

                    aoCancelar: () => {
                        window.location.hash = '#home';
                    }
                }));
                break;

            case '#entrevista-agendada':
                app.appendChild(renderModalEntrevistaAgendada({
                    candidato: {
                        nome: 'Ana Clara Silva',
                        cargo: 'Analista de Dados'
                    },

                    vaga: {
                        titulo: 'Analista de Dados Jr.',
                        empresa: 'Tech Soluções'
                    },

                    data: '2026-09-15',
                    horario: '10:00',
                    duracao: 60,
                    tipo: 'online',
                    link: 'https://meet.google.com/abc-defg-hij',

                    entrevistadores: [
                        { nome: 'Juliana Martins' },
                        { nome: 'Ricardo Pereira' }
                    ],

                    observacoes: 'Entrevista sobre experiência em Power BI e SQL.',

                    aoFechar: () => {
                        window.location.hash = '#home';
                    }
                }));
                break;

            case '#cancelar-assinatura':
                app.appendChild(renderModalCancelarAssinatura({
                    dataFimPeriodo: '05/10/2026',
                    planoDestino: 'Gratuito',
                    diasRetencao: 90,

                    aoConfirmar: ({ motivo, feedback }) => {
                        console.log('Cancelamento:', { motivo, feedback });
                        alert('Assinatura cancelada.');
                    },

                    aoVoltar: () => {
                        window.location.hash = '#home';
                    }
                }));
                break;

            case '#home':
            case '':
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