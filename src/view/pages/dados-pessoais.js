import { ETAPAS, criarEstadoInicial } from './cadastro-etapas.js';

function criarSidebar() {
    const aside = document.createElement('aside');
    aside.className = 'perfil-sidebar';
    aside.innerHTML = `
        <div class="sidebar-logo">
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                <circle cx="8" cy="8" r="5" fill="#93c5fd"/>
                <circle cx="20" cy="8" r="5" fill="#ffffff"/>
                <circle cx="8" cy="20" r="5" fill="#ffffff"/>
                <circle cx="20" cy="20" r="5" fill="#60a5fa"/>
            </svg>
        </div>
        <nav class="sidebar-menu">
            <button type="button" class="sidebar-btn" data-rota="#dashboard-candidato" title="Início">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                    <polyline points="9 22 9 12 15 12 15 22"></polyline>
                </svg>
            </button>
            <button type="button" class="sidebar-btn ativo" data-rota="#dados-pessoais" title="Meus dados">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="3"></circle>
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                </svg>
            </button>
            <button type="button" class="sidebar-btn" data-rota="#candidato-vagas" title="Vagas">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
                    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
                </svg>
            </button>
            <button type="button" class="sidebar-btn" title="Candidaturas">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
                    <rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>
                </svg>
            </button>
            <button type="button" class="sidebar-btn" title="Currículo">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                    <polyline points="14 2 14 8 20 8"></polyline>
                </svg>
            </button>
        </nav>
        <div class="sidebar-rodape">
            <button type="button" class="sidebar-btn" title="Conta">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <circle cx="12" cy="12" r="10"></circle>
                    <path d="M12 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"></path>
                    <path d="M6.5 18.5a6.5 6.5 0 0 1 11 0"></path>
                </svg>
            </button>
            <button type="button" class="sidebar-sair" id="btn-sair-perfil">
                <span>↪</span> Sair
            </button>
        </div>
    `;

    aside.querySelectorAll('[data-rota]').forEach((btn) => {
        btn.addEventListener('click', () => {
            window.location.hash = btn.dataset.rota;
        });
    });

    aside.querySelector('#btn-sair-perfil').addEventListener('click', () => {
        localStorage.removeItem('token');
        window.location.hash = '#login';
    });

    return aside;
}

export function renderDadosPessoais({ estadoInicial, aoConcluir } = {}) {
    const estado = estadoInicial ?? criarEstadoInicial();
    let indice = 0;
    let concluido = false;
    let salvando = false;

    const layout = document.createElement('div');
    layout.className = 'perfil-layout';

    const sidebar = criarSidebar();
    const conteudo = document.createElement('main');
    conteudo.className = 'perfil-conteudo';

    layout.append(sidebar, conteudo);

    async function carregarDoBanco() {
        const token = localStorage.getItem('token');
        if (!token) return;

        try {
            const resp = await fetch('/autenticacao/candidato/perfil', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (!resp.ok) return;

            const { email, metadata, candidato } = await resp.json();
            const end = candidato.endereco || {};

            estado.dadosPessoais = {
                ...estado.dadosPessoais,
                nomeCompleto: candidato.nome || '',
                dataNascimento: candidato.data_nascimento || '',
                genero: metadata.genero || '',
                estadoCivil: metadata.estadoCivil || '',
                cpf: candidato.cpf || '',
                rg: metadata.rg || '',
                email: email || '',
                celular: candidato.telefone || '',
                linkedin: candidato.linkedin || '',
                portfolio: candidato.url_portfolio || '',
                cep: end.cep || '',
                logradouro: end.logradouro || '',
                numero: end.numero || '',
                complemento: end.complemento || '',
                bairro: end.bairro || '',
                cidade: end.cidade || '',
                estado: end.estado || ''
            };

            estado.formacaoAcademica = (candidato.formacao || []).map((f) => ({
                instituicao: f.instituicao,
                curso: f.curso,
                grau: f.nivel,
                situacao: f.status_formacao === 'Em andamento' ? 'Cursando' : f.status_formacao,
                inicio: f.data_inicio,
                conclusao: f.data_fim || '',
                descricao: f.descricao_formacao || ''
            }));

            estado.experienciaProfissional = (candidato.experiencia_profissional || []).map((e) => ({
                cargo: e.cargo,
                empresa: e.empresa,
                localizacao: '',
                contrato: '',
                inicio: e.data_inicio,
                conclusao: e.data_fim || '',
                atual: e.emprego_atual,
                descricao: e.descricao_experiencia || ''
            }));

            estado.cursosCertificados = (candidato.certificado || []).map((c) => ({
                nome: c.nome_certificado,
                instituicao: c.instituicao,
                tipo: 'Certificação',
                inicio: c.data_emissao,
                conclusao: '',
                cursando: false,
                descricao: ''
            }));

            estado.idiomas = (candidato.idioma || []).map((i) => ({
                idioma: i.nome,
                nivel: i.proficiencia
            }));

            estado.habilidades = (candidato.habilidade || []).map((h) => h.nome_habilidade);

            if (metadata.diversidade) {
                estado.diversidade = { ...estado.diversidade, ...metadata.diversidade };
            }

            desenhar();
        } catch (err) {
            console.error('Erro ao carregar dados do candidato:', err);
        }
    }

    function desenharStepper() {
        const nav = document.createElement('nav');
        nav.className = 'perfil-stepper';

        ETAPAS.forEach((etapa, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'perfil-step-item';
            if (idx === indice) btn.classList.add('ativo');
            if (idx < indice) btn.classList.add('concluido');

            btn.innerHTML = `
                <div class="perfil-step-circulo">${etapa.id}</div>
                <span class="perfil-step-label">${etapa.titulo}</span>
            `;

            btn.addEventListener('click', () => {
                concluido = false;
                indice = idx;
                desenhar();
            });

            nav.appendChild(btn);
        });

        return nav;
    }

    function desenharTelaConcluida() {
        const card = document.createElement('div');
        card.className = 'concluido-card';

        const itensResumo = [
            { titulo: 'Dados pessoais', desc: 'Informações básicas e contato' },
            { titulo: 'Formação acadêmica', desc: 'Graduação e cursos técnicos' },
            { titulo: 'Experiência profissional', desc: 'Experiências cadastradas' },
            { titulo: 'Cursos e certificados', desc: 'Certificações e cursos' },
            { titulo: 'Idiomas', desc: 'Idiomas e níveis de proficiência' },
            { titulo: 'Habilidades', desc: 'Competências técnicas e comportamentais' },
            { titulo: 'Diversidade', desc: 'Informações de diversidade e inclusão' },
            { titulo: 'Perfil completo', desc: '100% das etapas preenchidas' }
        ];

        card.innerHTML = `
            <div class="concluido-check-circulo">✓</div>
            <h2>Cadastro concluído!</h2>
            <p class="concluido-sub">Suas informações foram salvas com sucesso. Agora seu perfil está pronto para ser encontrado pelos recrutadores.</p>
            <div class="concluido-banner-verde">✓ Perfil atualizado com sucesso. Você pode alterar suas informações a qualquer momento.</div>
            <h3 class="resumo-perfil-titulo">Resumo do seu perfil</h3>
            <div class="resumo-perfil-grid">
                ${itensResumo.map(item => `
                    <div class="resumo-item-box">
                        <div class="resumo-item-check">✓</div>
                        <div>
                            <h4>${item.titulo}</h4>
                            <p>${item.desc}</p>
                        </div>
                    </div>
                `).join('')}
            </div>
            <div class="concluido-dica-box">
                <strong>Dica:</strong> mantenha seu perfil sempre atualizado para aumentar a relevância das oportunidades recomendadas para você.
            </div>
            <div class="concluido-botoes">
                <button type="button" class="btn-ir-perfil" id="btn-editar-perfil">Ir para meu perfil</button>
                <button type="button" class="btn-explorar-vagas" id="btn-ir-vagas">Explorar vagas <span>→</span></button>
            </div>
        `;

        card.querySelector('#btn-editar-perfil').addEventListener('click', () => {
            concluido = false;
            indice = 0;
            desenhar();
        });

        card.querySelector('#btn-ir-vagas').addEventListener('click', () => {
            window.location.hash = '#candidato-vagas';
        });

        return card;
    }

    function desenhar() {
        conteudo.innerHTML = `
            <div class="perfil-breadcrumb">Perfil <span>&gt;</span> Meus dados</div>
            <h1 class="perfil-titulo-pagina">Meus dados</h1>
            <p class="perfil-subtitulo-pagina">Gerencie suas informações pessoais e profissionais</p>
        `;

        if (concluido) {
            conteudo.appendChild(desenharTelaConcluida());
            return;
        }

        const etapaAtual = ETAPAS[indice];
        const ultima = indice === ETAPAS.length - 1;

        const rodape = document.createElement('div');
        rodape.className = 'perfil-rodape-acoes';

        const btnCancelar = document.createElement('button');
        btnCancelar.type = 'button';
        btnCancelar.className = 'btn-cancelar-perfil';
        btnCancelar.textContent = 'Cancelar';
        btnCancelar.addEventListener('click', () => {
            if (indice > 0) {
                indice -= 1;
                desenhar();
            } else {
                window.location.hash = '#dashboard-candidato';
            }
        });

        const btnContinuar = document.createElement('button');
        btnContinuar.type = 'button';
        btnContinuar.className = 'btn-continuar-perfil';
        btnContinuar.disabled = salvando;
        btnContinuar.innerHTML = salvando
            ? 'Salvando...'
            : `${ultima ? 'Finalizar cadastro' : 'Continuar'} <span>→</span>`;

        btnContinuar.addEventListener('click', async () => {
            if (!ultima) {
                indice += 1;
                desenhar();
                return;
            }

            const token = localStorage.getItem('token');
            if (!token) {
                alert('Faça login como candidato antes de salvar o perfil.');
                window.location.hash = '#login';
                return;
            }

            try {
                salvando = true;
                desenhar();

                const resp = await fetch('/autenticacao/candidato/perfil', {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify(estado)
                });

                const dadosResp = await resp.json();
                if (!resp.ok) {
                    throw new Error(dadosResp.erro || 'Falha ao salvar perfil.');
                }

                concluido = true;
                if (aoConcluir) aoConcluir(dadosResp.candidato);
            } catch (err) {
                alert(err.message);
            } finally {
                salvando = false;
                desenhar();
            }
        });

        rodape.append(btnCancelar, btnContinuar);

        conteudo.append(
            desenharStepper(),
            etapaAtual.render(estado),
            rodape
        );
    }

    desenhar();
    carregarDoBanco();
    return layout;
}