import { criarStepper } from '../components/stepper.js';

const ETAPAS_EMPRESA = [
    { id: 1, titulo: 'Dados pessoais' },
    { id: 2, titulo: 'Informações complementares' }
];

function formatarCNPJ(valor) {
    const digitos = valor.replace(/\D/g, '').slice(0, 14);
    return digitos
        .replace(/^(\d{2})(\d)/, '$1.$2')
        .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
        .replace(/\.(\d{3})(\d)/, '.$1/$2')
        .replace(/(\d{4})(\d)/, '$1-$2');
}

function formatarTelefone(valor) {
    const digitos = valor.replace(/\D/g, '').slice(0, 11);
    if (digitos.length <= 2) {
        return digitos.length ? `(${digitos}` : '';
    }
    if (digitos.length <= 6) {
        return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
    }
    if (digitos.length <= 10) {
        return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
    }
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
}

function formatarCEP(valor) {
    const digitos = valor.replace(/\D/g, '').slice(0, 8);
    return digitos.replace(/^(\d{5})(\d)/, '$1-$2');
}

function normalizarEmail(valor) {
    return valor.replace(/\s+/g, '').toLowerCase();
}

function validarSenhaForte(senha) {
    if (senha.length < 8) {
        return 'A palavra-passe deve ter no mínimo 8 caracteres.';
    }
    if (!/[a-z]/.test(senha)) {
        return 'A palavra-passe deve conter pelo menos uma letra minúscula.';
    }
    if (!/[A-Z]/.test(senha)) {
        return 'A palavra-passe deve conter pelo menos uma letra maiúscula.';
    }
    if (!/[0-9]/.test(senha)) {
        return 'A palavra-passe deve conter pelo menos um número.';
    }
    if (!/[^A-Za-z0-9]/.test(senha)) {
        return 'A palavra-passe deve conter pelo menos um símbolo (ex.: @, #, !, $).';
    }
    return '';
}

export function renderCadastroEmpresa() {
    let etapaAtual = 1;

    const estadoEmpresa = {
        dadosIniciais: {
            nomeEmpresa: '',
            email: '',
            cnpj: '',
            telefone: '',
            senha: '',
            confirmarSenha: ''
        },
        complementares: {
            nomeFantasia: '',
            porte: '',
            tipo: '',
            endereco: '',
            numero: '',
            complemento: '',
            bairro: '',
            cep: '',
            estado: '',
            cidade: ''
        }
    };

    const container = document.createElement('div');
    container.className = 'cadastro-container';
    container.style.width = '100%';
    container.style.height = '100vh';
    container.style.overflow = 'hidden';

    const layout = document.createElement('div');
    layout.className = 'cadastro-layout';
    layout.style.display = 'flex';
    layout.style.flexDirection = 'row';
    layout.style.alignItems = 'stretch';
    layout.style.width = '100%';
    layout.style.height = '100%';

    // ==========================================
    // PAINEL ESQUERDO: Banner lateral
    // ==========================================
    const painelEsquerdo = document.createElement('div');
    painelEsquerdo.className = 'painel-esquerdo';
    painelEsquerdo.style.flex = '0 0 32%';
    painelEsquerdo.style.maxWidth = '400px';
    painelEsquerdo.style.height = '100%';
    painelEsquerdo.style.overflow = 'hidden';

    const imagem = document.createElement('img');
    imagem.src = '/assets/images/banner-cadastro-empresa.png';
    imagem.alt = 'ConectaTalent - Encontre os talentos certos para sua empresa';
    imagem.style.width = '100%';
    imagem.style.height = '100%';
    imagem.style.objectFit = 'cover';
    imagem.style.objectPosition = 'center top';
    imagem.style.display = 'block';
    imagem.onerror = () => {
        if (!imagem.dataset.fallbackApplied) {
            imagem.dataset.fallbackApplied = 'true';
            imagem.src = '/assets/images/banner-cadastro.png';
        }
    };
    painelEsquerdo.appendChild(imagem);

    // ==========================================
    // PAINEL DIREITO: Navegação superior + Card
    // ==========================================
    const painelDireito = document.createElement('div');
    painelDireito.className = 'painel-direito';
    painelDireito.style.flex = '1 1 0';
    painelDireito.style.minWidth = '0';
    painelDireito.style.width = '100%';
    painelDireito.style.height = '100%';
    painelDireito.style.display = 'flex';
    painelDireito.style.flexDirection = 'column';
    painelDireito.style.padding = '12px 16px';
    painelDireito.style.overflow = 'hidden';

    const topo = document.createElement('div');
    topo.className = 'topo-cadastro';
    topo.style.width = '100%';

    const card = document.createElement('div');
    card.className = 'cadastro-card';
    card.style.flex = '1 1 auto';
    card.style.width = '100%';
    card.style.maxWidth = 'none';
    card.style.alignSelf = 'stretch';
    card.style.margin = '0';
    card.style.backgroundColor = '#ffffff';
    card.style.borderRadius = '16px';
    card.style.padding = '18px 28px';
    card.style.display = 'flex';
    card.style.flexDirection = 'column';
    card.style.justifyContent = 'center';
    card.style.alignItems = 'stretch';
    card.style.overflow = 'hidden';

    function aplicarEstiloGradeFormulario(form, isEtapa2 = false) {
        form.style.display = 'grid';
        form.style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))';
        form.style.gap = isEtapa2 ? '7px 22px' : '10px 24px';
        form.style.width = '100%';
        form.style.maxWidth = 'none';
        form.style.margin = '0';
    }

    function aplicarMascarasEtapa1(form) {
        const inputEmail = form.querySelector('input[name="email"]');
        const inputCnpj = form.querySelector('input[name="cnpj"]');
        const inputTelefone = form.querySelector('input[name="telefone"]');

        if (inputEmail) {
            inputEmail.addEventListener('input', () => {
                inputEmail.value = normalizarEmail(inputEmail.value);
            });
            inputEmail.addEventListener('blur', () => {
                inputEmail.value = normalizarEmail(inputEmail.value).trim();
            });
        }

        if (inputCnpj) {
            inputCnpj.setAttribute('inputmode', 'numeric');
            inputCnpj.setAttribute('maxlength', '18');
            inputCnpj.addEventListener('input', () => {
                inputCnpj.value = formatarCNPJ(inputCnpj.value);
            });
        }

        if (inputTelefone) {
            inputTelefone.setAttribute('inputmode', 'tel');
            inputTelefone.setAttribute('maxlength', '15');
            inputTelefone.addEventListener('input', () => {
                inputTelefone.value = formatarTelefone(inputTelefone.value);
            });
        }
    }

    function aplicarMascarasEtapa2(form) {
        const inputCep = form.querySelector('input[name="cep"]');
        if (inputCep) {
            inputCep.setAttribute('inputmode', 'numeric');
            inputCep.setAttribute('maxlength', '9');
            inputCep.addEventListener('input', () => {
                inputCep.value = formatarCEP(inputCep.value);
            });
        }
    }

    function sincronizarFormularioAtivo() {
        const formAtivo = card.querySelector('form');
        if (!formAtivo) return;

        const dados = Object.fromEntries(new FormData(formAtivo).entries());
        if (etapaAtual === 1) {
            estadoEmpresa.dadosIniciais = { ...estadoEmpresa.dadosIniciais, ...dados };
        } else {
            estadoEmpresa.complementares = { ...estadoEmpresa.complementares, ...dados };
        }
    }

    function montarCabecalhoCard() {
        const titulo = document.createElement('h1');
        titulo.className = 'titulo-cadastro';
        titulo.style.width = '100%';
        titulo.style.maxWidth = 'none';
        titulo.textContent = 'Cadastro de empresa';

        const descricao = document.createElement('p');
        descricao.className = 'descricao-cadastro';
        descricao.style.width = '100%';
        descricao.style.maxWidth = 'none';
        descricao.textContent = 'Preencha as informações abaixo para criar sua conta e começar a contratar os melhores talentos.';

        const stepperWrapper = document.createElement('div');
        stepperWrapper.className = 'stepper-container';
        stepperWrapper.style.width = '100%';
        stepperWrapper.style.maxWidth = 'none';
        const stepper = criarStepper({
            etapas: ETAPAS_EMPRESA,
            etapaAtual,
            onChange: (novaEtapa) => {
                sincronizarFormularioAtivo();
                etapaAtual = novaEtapa;
                renderizarEtapa();
            }
        });
        stepperWrapper.appendChild(stepper);

        const secaoSubtitulo = document.createElement('div');
        secaoSubtitulo.className = 'secao-subtitulo';
        secaoSubtitulo.style.width = '100%';
        secaoSubtitulo.style.maxWidth = 'none';
        secaoSubtitulo.innerHTML = `
            <div class="secao-icone">
                <img src="/assets/icons/building.svg" alt="" width="16" height="16">
            </div>
            <div>
                <h3>${etapaAtual === 1 ? 'Dados da empresa' : 'Informações complementares'}</h3>
                <p>${etapaAtual === 1 ? 'Informe os dados principais da sua empresa.' : 'Informe o endereço e o perfil da empresa.'}</p>
            </div>
        `;

        card.append(titulo, descricao, stepperWrapper, secaoSubtitulo);
    }

    // ==========================================
    // ETAPA 1: Dados iniciais da empresa
    // ==========================================
    function renderizarEtapa1() {
        const form1 = document.createElement('form');
        form1.className = 'cadastro-form grade-dois-campos';
        aplicarEstiloGradeFormulario(form1, false);
        form1.innerHTML = `
            <div class="grupo-campo">
                <label>Nome da empresa <span class="asterisco">*</span></label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/person-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="text" name="nomeEmpresa" class="campo-input" value="${estadoEmpresa.dadosIniciais.nomeEmpresa}" required>
                </div>
            </div>

            <div class="grupo-campo">
                <label>E-mail corporativo <span class="asterisco">*</span></label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/envelope-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="email" name="email" class="campo-input" placeholder="empresa@dominio.com.br" value="${estadoEmpresa.dadosIniciais.email}" required>
                </div>
            </div>

            <div class="grupo-campo">
                <label>CNPJ <span class="asterisco">*</span></label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/file-earmark-text-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="text" name="cnpj" class="campo-input" placeholder="00.000.000/0000-00" value="${formatarCNPJ(estadoEmpresa.dadosIniciais.cnpj)}" required>
                </div>
            </div>

            <div class="grupo-campo">
                <label>Telefone <span class="asterisco">*</span></label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/telephone-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="tel" name="telefone" class="campo-input" placeholder="(00) 00000-0000" value="${formatarTelefone(estadoEmpresa.dadosIniciais.telefone)}" required>
                </div>
            </div>

            <div class="grupo-campo">
                <label>Senha <span class="asterisco">*</span></label>
                <div class="campo-caixa campo-senha">
                    <span class="campo-icone"><img src="/assets/icons/lock-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="password" name="senha" class="campo-input" minlength="8" value="${estadoEmpresa.dadosIniciais.senha}" required>
                    <button type="button" class="btn-visibilidade" data-alvo="senha" aria-label="Mostrar senha">
                        <img src="/assets/icons/eye-slash.svg" alt="" width="15" height="15">
                    </button>
                </div>
            </div>

            <div class="grupo-campo">
                <label>Confirmar senha <span class="asterisco">*</span></label>
                <div class="campo-caixa campo-senha">
                    <span class="campo-icone"><img src="/assets/icons/lock-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="password" name="confirmarSenha" class="campo-input" minlength="8" placeholder="Repita a senha" value="${estadoEmpresa.dadosIniciais.confirmarSenha}" required>
                    <button type="button" class="btn-visibilidade" data-alvo="confirmarSenha" aria-label="Mostrar senha">
                        <img src="/assets/icons/eye-slash.svg" alt="" width="15" height="15">
                    </button>
                </div>
            </div>

            <div class="acoes-cadastro linha-inteira">
                <button type="submit" class="botao-enviar">Continuar</button>
            </div>
        `;

        const acoes1 = form1.querySelector('.acoes-cadastro');
        if (acoes1) {
            acoes1.style.gridColumn = '1 / -1';
            acoes1.style.display = 'flex';
            acoes1.style.justifyContent = 'flex-end';
            acoes1.style.width = '100%';
        }

        aplicarMascarasEtapa1(form1);

        form1.querySelectorAll('.btn-visibilidade').forEach((btn) => {
            btn.addEventListener('click', () => {
                const input = form1.querySelector(`input[name="${btn.dataset.alvo}"]`);
                const icone = btn.querySelector('img');
                if (!input || !icone) return;

                const mostrar = input.type === 'password';
                input.type = mostrar ? 'text' : 'password';
                icone.src = mostrar ? '/assets/icons/eye.svg' : '/assets/icons/eye-slash.svg';
                btn.setAttribute('aria-label', mostrar ? 'Ocultar senha' : 'Mostrar senha');
            });
        });

        form1.addEventListener('submit', (event) => {
            event.preventDefault();
            const dados = Object.fromEntries(new FormData(form1).entries());
            dados.email = normalizarEmail(dados.email).trim();
            dados.cnpj = formatarCNPJ(dados.cnpj);
            dados.telefone = formatarTelefone(dados.telefone);

            const erroSenha = validarSenhaForte(dados.senha);
            if (erroSenha) {
                alert(erroSenha);
                form1.querySelector('input[name="senha"]')?.focus();
                return;
            }

            if (dados.senha !== dados.confirmarSenha) {
                alert('As palavras-passe não coincidem!');
                form1.querySelector('input[name="confirmarSenha"]')?.focus();
                return;
            }

            estadoEmpresa.dadosIniciais = { ...estadoEmpresa.dadosIniciais, ...dados };
            etapaAtual = 2;
            renderizarEtapa();
        });

        card.appendChild(form1);
    }

    // ==========================================
    // ETAPA 2: Informações complementares
    // ==========================================
    function renderizarEtapa2() {
        const form2 = document.createElement('form');
        form2.className = 'cadastro-form grade-dois-campos etapa2-compacta';
        aplicarEstiloGradeFormulario(form2, true);
        form2.innerHTML = `
            <div class="grupo-campo">
                <label>Nome fantasia <span class="asterisco">*</span></label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/buildings-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="text" name="nomeFantasia" class="campo-input" value="${estadoEmpresa.complementares.nomeFantasia}" required>
                </div>
            </div>

            <div class="grupo-campo">
                <label>Porte empresa <span class="asterisco">*</span></label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/buildings-cinza.svg" alt="" width="15" height="15"></span>
                    <select name="porte" class="campo-input" required>
                        <option value="">Selecione</option>
                        <option value="MEI" ${estadoEmpresa.complementares.porte === 'MEI' ? 'selected' : ''}>MEI</option>
                        <option value="Pequena" ${estadoEmpresa.complementares.porte === 'Pequena' ? 'selected' : ''}>Pequena</option>
                        <option value="Média" ${estadoEmpresa.complementares.porte === 'Média' ? 'selected' : ''}>Média</option>
                        <option value="Grande" ${estadoEmpresa.complementares.porte === 'Grande' ? 'selected' : ''}>Grande</option>
                    </select>
                </div>
            </div>

            <div class="grupo-campo linha-inteira">
                <label>Tipo empresa <span class="asterisco">*</span></label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/buildings-cinza.svg" alt="" width="15" height="15"></span>
                    <select name="tipo" class="campo-input" required>
                        <option value="">Selecione</option>
                        <option value="Privada" ${estadoEmpresa.complementares.tipo === 'Privada' ? 'selected' : ''}>Privada</option>
                        <option value="Pública" ${estadoEmpresa.complementares.tipo === 'Pública' ? 'selected' : ''}>Pública</option>
                        <option value="ONG" ${estadoEmpresa.complementares.tipo === 'ONG' ? 'selected' : ''}>ONG</option>
                    </select>
                </div>
            </div>

            <div class="grupo-campo">
                <label>Endereço (Logradouro) <span class="asterisco">*</span></label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/geo-alt-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="text" name="endereco" class="campo-input" value="${estadoEmpresa.complementares.endereco}" required>
                </div>
            </div>

            <div class="grupo-campo">
                <label>Número <span class="asterisco">*</span></label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/geo-alt-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="text" name="numero" class="campo-input" value="${estadoEmpresa.complementares.numero}" required>
                </div>
            </div>

            <div class="grupo-campo">
                <label>Complemento</label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/geo-alt-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="text" name="complemento" class="campo-input" value="${estadoEmpresa.complementares.complemento}">
                </div>
            </div>

            <div class="grupo-campo">
                <label>Bairro <span class="asterisco">*</span></label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/geo-alt-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="text" name="bairro" class="campo-input" value="${estadoEmpresa.complementares.bairro}" required>
                </div>
            </div>

            <div class="grupo-campo">
                <label>CEP <span class="asterisco">*</span></label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/mailbox-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="text" name="cep" class="campo-input" placeholder="00000-000" value="${formatarCEP(estadoEmpresa.complementares.cep)}" required>
                </div>
            </div>

            <div class="grupo-campo">
                <label>Estado <span class="asterisco">*</span></label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/geo-alt-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="text" name="estado" class="campo-input" value="${estadoEmpresa.complementares.estado}" required>
                </div>
            </div>

            <div class="grupo-campo">
                <label>Cidade <span class="asterisco">*</span></label>
                <div class="campo-caixa">
                    <span class="campo-icone"><img src="/assets/icons/geo-alt-cinza.svg" alt="" width="15" height="15"></span>
                    <input type="text" name="cidade" class="campo-input" value="${estadoEmpresa.complementares.cidade}" required>
                </div>
            </div>

            <label class="termos-cadastro">
                <input type="checkbox" name="termos" required>
                <span>Li e concordo com os <a href="#termos" class="link-termo">Termos de uso</a> e a <a href="#privacidade" class="link-termo">Política de privacidade</a> do Conecta Talent</span>
            </label>

            <div class="acoes-cadastro entre-extremos linha-inteira">
                <button type="button" id="btn-voltar-etapa1" class="botao-secundario">Voltar</button>
                <button type="submit" class="botao-enviar">Finalizar cadastro</button>
            </div>
        `;

        aplicarMascarasEtapa2(form2);

        form2.querySelectorAll('.link-termo').forEach((link) => {
            link.addEventListener('click', (event) => event.preventDefault());
        });

        form2.querySelector('#btn-voltar-etapa1').addEventListener('click', () => {
            estadoEmpresa.complementares = {
                ...estadoEmpresa.complementares,
                ...Object.fromEntries(new FormData(form2).entries())
            };
            etapaAtual = 1;
            renderizarEtapa();
        });

        form2.addEventListener('submit', async (event) => {
            event.preventDefault();
            estadoEmpresa.complementares = {
                ...estadoEmpresa.complementares,
                ...Object.fromEntries(new FormData(form2).entries())
            };

            try {
                let token = localStorage.getItem('token');

                if (!token) {
                    const resAuth = await fetch('/autenticacao/cadastro/empresa', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            ...estadoEmpresa.dadosIniciais,
                            ...estadoEmpresa.complementares
                        })
                    });

                    const dadosAuth = await resAuth.json();

                    if (!resAuth.ok) {
                        alert(dadosAuth.erro || 'Erro ao criar conta da empresa!');
                        return;
                    }

                    token = dadosAuth.token || dadosAuth.access_token || dadosAuth.session?.access_token;
                    if (token) {
                        localStorage.setItem('token', token);
                    }
                }

                if (token) {
                    const payloadEmpresa = {
                        razao_social: estadoEmpresa.dadosIniciais.nomeEmpresa,
                        tipo_empresa: estadoEmpresa.complementares.tipo,
                        porte: estadoEmpresa.complementares.porte,
                        unidade: {
                            nome_fantasia: estadoEmpresa.complementares.nomeFantasia,
                            cnpj: estadoEmpresa.dadosIniciais.cnpj,
                            endereco: {
                                logradouro: estadoEmpresa.complementares.endereco,
                                numero: estadoEmpresa.complementares.numero,
                                complemento: estadoEmpresa.complementares.complemento || null,
                                bairro: estadoEmpresa.complementares.bairro,
                                cidade: estadoEmpresa.complementares.cidade,
                                estado: estadoEmpresa.complementares.estado,
                                cep: estadoEmpresa.complementares.cep
                            }
                        }
                    };

                    const resPerfil = await fetch('/autenticacao/empresa/completar-perfil', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`
                        },
                        body: JSON.stringify(payloadEmpresa)
                    });

                    const dadosPerfil = await resPerfil.json();

                    if (!resPerfil.ok) {
                        alert(dadosPerfil.mensagem || 'Erro ao salvar dados da empresa!');
                        return;
                    }
                }

                alert('Cadastro da empresa realizado com sucesso!');
                window.location.hash = '#login';
            } catch (erro) {
                alert('Erro ao conectar com o servidor!');
            }
        });

        card.appendChild(form2);
    }

    function renderizarEtapa() {
        card.innerHTML = '';
        montarCabecalhoCard();
        if (etapaAtual === 1) {
            renderizarEtapa1();
        } else {
            renderizarEtapa2();
        }
    }

    renderizarEtapa();

    painelDireito.append(topo, card);
    layout.append(painelEsquerdo, painelDireito);
    container.appendChild(layout);

    return container;
}

export default renderCadastroEmpresa;
