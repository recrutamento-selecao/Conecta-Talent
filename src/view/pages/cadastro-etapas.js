export function criarEstadoInicial() {
    return {
        dadosPessoais: {
            foto: '',
            nomeCompleto: '',
            dataNascimento: '',
            genero: '',
            estadoCivil: '',
            cpf: '',
            rg: '',
            email: '',
            celular: '',
            telefone: '',
            linkedin: '',
            portfolio: '',
            cep: '',
            logradouro: '',
            numero: '',
            complemento: '',
            bairro: '',
            cidade: '',
            estado: ''
        },
        formacaoAcademica: [],
        experienciaProfissional: [],
        cursosCertificados: [],
        idiomas: [],
        habilidades: [],
        diversidade: {
            racaCor: '',
            genero: '',
            pcd: '',
            faixaEtaria: '',
            orientacaoSexual: ''
        }
    };
}

function criarInput(label, placeholder, valor, onChange, { obrigatorio = false, tipo = 'text', prefixo = '' } = {}) {
    const grupo = document.createElement('div');
    grupo.className = 'campo-grupo';

    const lbl = document.createElement('label');
    lbl.innerHTML = `${label}${obrigatorio ? '<span class="req">*</span>' : ''}`;

    const input = document.createElement('input');
    input.type = tipo;
    input.placeholder = placeholder;
    input.value = valor || '';
    input.addEventListener('input', (e) => onChange(e.target.value));

    if (prefixo) {
        const box = document.createElement('div');
        box.className = 'input-com-icone-esq';
        const span = document.createElement('span');
        span.className = 'prefixo-icon';
        span.innerHTML = prefixo;
        box.append(span, input);
        grupo.append(lbl, box);
    } else {
        input.className = 'campo-input';
        grupo.append(lbl, input);
    }

    return grupo;
}

function criarSelect(label, opcoes, valor, onChange, { obrigatorio = false, placeholder = 'Selecione' } = {}) {
    const grupo = document.createElement('div');
    grupo.className = 'campo-grupo';

    const lbl = document.createElement('label');
    lbl.innerHTML = `${label}${obrigatorio ? '<span class="req">*</span>' : ''}`;

    const select = document.createElement('select');
    select.className = 'campo-select';

    const optPadrao = document.createElement('option');
    optPadrao.value = '';
    optPadrao.textContent = placeholder;
    select.appendChild(optPadrao);

    opcoes.forEach((op) => {
        const option = document.createElement('option');
        option.value = op;
        option.textContent = op;
        if (valor === op) option.selected = true;
        select.appendChild(option);
    });

    select.addEventListener('change', (e) => onChange(e.target.value));
    grupo.append(lbl, select);
    return grupo;
}

function criarEditorDescricao(valor, onChange) {
    const grupo = document.createElement('div');
    grupo.className = 'campo-grupo';
    grupo.style.marginTop = '14px';

    const lbl = document.createElement('label');
    lbl.textContent = 'Descrição / Observação';

    const box = document.createElement('div');
    box.className = 'editor-box';

    const toolbar = document.createElement('div');
    toolbar.className = 'editor-toolbar';
    toolbar.innerHTML = `
        <button type="button" class="editor-btn">B</button>
        <button type="button" class="editor-btn" style="font-style:italic">I</button>
        <button type="button" class="editor-btn" style="text-decoration:underline">U</button>
        <span class="editor-separador"></span>
        <button type="button" class="editor-btn">≡</button>
        <button type="button" class="editor-btn">≣</button>
    `;

    const wrap = document.createElement('div');
    wrap.className = 'editor-textarea-wrap';

    const textarea = document.createElement('textarea');
    textarea.className = 'editor-textarea';
    textarea.maxLength = 500;
    textarea.placeholder = 'Escreva aqui a descrição ou observação...';
    textarea.value = valor || '';

    const contador = document.createElement('span');
    contador.className = 'editor-contador';
    contador.textContent = `${textarea.value.length}/500`;

    textarea.addEventListener('input', (e) => {
        contador.textContent = `${e.target.value.length}/500`;
        onChange(e.target.value);
    });

    wrap.append(textarea, contador);
    box.append(toolbar, wrap);
    grupo.append(lbl, box);
    return grupo;
}

function renderEtapaDadosPessoais(estado) {
    const d = estado.dadosPessoais;
    const sec = document.createElement('div');

    sec.innerHTML = `
        <div class="etapa-cabecalho">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
            </svg>
            <h2>Dados pessoais</h2>
        </div>
    `;

    const topo = document.createElement('div');
    topo.className = 'dados-pessoais-topo';

    const fotoBox = document.createElement('div');
    fotoBox.className = 'foto-perfil-box';
    fotoBox.innerHTML = `
        <div class="foto-perfil-titulo">Foto de perfil</div>
        <div class="foto-perfil-avatar">
            ${d.foto ? `<img src="${d.foto}" alt="Foto">` : `
                <svg width="74" height="74" viewBox="0 0 24 24" fill="#111827">
                    <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z"/>
                </svg>
            `}
        </div>
    `;

    const inputFile = document.createElement('input');
    inputFile.type = 'file';
    inputFile.accept = 'image/png, image/jpeg, image/gif';
    inputFile.hidden = true;
    inputFile.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            d.foto = reader.result;
            const avatar = fotoBox.querySelector('.foto-perfil-avatar');
            avatar.innerHTML = `<img src="${d.foto}" alt="Foto">`;
        };
        reader.readAsDataURL(file);
    });

    const btnFoto = document.createElement('button');
    btnFoto.type = 'button';
    btnFoto.className = 'btn-alterar-foto';
    btnFoto.textContent = 'Alterar foto';
    btnFoto.addEventListener('click', () => inputFile.click());

    const dicaFoto = document.createElement('div');
    dicaFoto.className = 'foto-perfil-dica';
    dicaFoto.textContent = 'PNG, JPG ou GIF. Máx. 2MB.';

    fotoBox.append(inputFile, btnFoto, dicaFoto);

    const campos = document.createElement('div');
    campos.className = 'dados-pessoais-campos';

    const l1 = document.createElement('div');
    l1.className = 'linha-campos cols-3-nome';
    l1.append(
        criarInput('Nome completo', 'Digite seu nome completo', d.nomeCompleto, v => d.nomeCompleto = v, { obrigatorio: true }),
        criarInput('Data de nascimento', 'dd/mm/aaaa', d.dataNascimento, v => d.dataNascimento = v, { obrigatorio: true, tipo: 'date' }),
        criarSelect('Gênero', ['Feminino', 'Masculino', 'Não binário', 'Prefiro não informar'], d.genero, v => d.genero = v, { obrigatorio: true })
    );

    const l2 = document.createElement('div');
    l2.className = 'linha-campos cols-3';
    l2.append(
        criarSelect('Estado civil', ['Solteiro(a)', 'Casado(a)', 'Divorciado(a)', 'Viúvo(a)', 'União estável'], d.estadoCivil, v => d.estadoCivil = v, { obrigatorio: true }),
        criarInput('CPF', '000.000.000-00', d.cpf, v => d.cpf = v, { obrigatorio: true }),
        criarInput('RG', '00.000.000-0', d.rg, v => d.rg = v, { obrigatorio: true })
    );

    const l3 = document.createElement('div');
    l3.className = 'linha-campos cols-3-email';
    l3.append(
        criarInput('E-mail', 'seuemail@gmail.com', d.email, v => d.email = v, { obrigatorio: true, tipo: 'email' }),
        criarInput('Celular', '(00) 00000-0000', d.celular, v => d.celular = v, { obrigatorio: true }),
        criarInput('Telefone(opcional)', '(00) 00000-0000', d.telefone, v => d.telefone = v)
    );

    const iconeLinkedin = `<svg width="16" height="16" viewBox="0 0 24 24" fill="#0a66c2"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>`;
    const iconeLink = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>`;

    const l4 = document.createElement('div');
    l4.className = 'linha-campos cols-2';
    l4.append(
        criarInput('LinkedIn(opcional)', 'https://www.linkedin.com/in/seu-perfil', d.linkedin, v => d.linkedin = v, { prefixo: iconeLinkedin }),
        criarInput('Portfólio(opcional)', 'https://seuportifolio.com', d.portfolio, v => d.portfolio = v, { prefixo: iconeLink })
    );

    campos.append(l1, l2, l3, l4);
    topo.append(fotoBox, campos);

    const endHeader = document.createElement('div');
    endHeader.className = 'etapa-cabecalho';
    endHeader.innerHTML = `
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
            <polyline points="9 22 9 12 15 12 15 22"></polyline>
        </svg>
        <h2>Endereço</h2>
    `;

    const endL1 = document.createElement('div');
    endL1.className = 'linha-campos cols-endereco-1';
    endL1.style.marginBottom = '14px';
    endL1.append(
        criarInput('CEP', '0000-000', d.cep, v => d.cep = v, { obrigatorio: true }),
        criarInput('Logradouro', 'Rua, Avenida, etc.', d.logradouro, v => d.logradouro = v, { obrigatorio: true }),
        criarInput('Número', 'N°', d.numero, v => d.numero = v, { obrigatorio: true }),
        criarInput('Complemento', 'Apto, Bloco, Sala, etc.', d.complemento, v => d.complemento = v)
    );

    const endL2 = document.createElement('div');
    endL2.className = 'linha-campos cols-endereco-2';
    endL2.append(
        criarInput('Bairro', 'Digite o bairro...', d.bairro, v => d.bairro = v, { obrigatorio: true }),
        criarInput('Cidade', 'Digite a cidade...', d.cidade, v => d.cidade = v, { obrigatorio: true }),
        criarSelect('Estado', ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'], d.estado, v => d.estado = v, { obrigatorio: true })
    );

    sec.append(topo, endHeader, endL1, endL2);
    return sec;
}

function renderEtapaFormacao(estado) {
    const sec = document.createElement('div');
    let rascunho = { instituicao: '', curso: '', grau: '', situacao: '', inicio: '', conclusao: '', descricao: '' };

    function desenhar() {
        sec.innerHTML = `
            <div class="etapa-cabecalho">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M22 10v6M2 10l10-5 10 5-10 5z"></path>
                    <path d="M6 12v5c3 3 9 3 12 0v-5"></path>
                </svg>
                <h2>Formação Acadêmica</h2>
            </div>
        `;

        const l1 = document.createElement('div');
        l1.className = 'linha-campos cols-2';
        l1.style.marginBottom = '14px';
        l1.append(
            criarInput('Instituição de ensino', 'Nome da instituição...', rascunho.instituicao, v => rascunho.instituicao = v, { obrigatorio: true }),
            criarInput('Curso', 'Nome do curso...', rascunho.curso, v => rascunho.curso = v, { obrigatorio: true })
        );

        const l2 = document.createElement('div');
        l2.className = 'linha-campos cols-4-formacao';
        l2.append(
            criarInput('Grau acadêmico', 'Escreva aqui seu grau acadêmico...', rascunho.grau, v => rascunho.grau = v, { obrigatorio: true }),
            criarSelect('Situação', ['Concluído', 'Cursando', 'Trancado'], rascunho.situacao, v => rascunho.situacao = v, { obrigatorio: true }),
            criarInput('Data de início', 'dd/mm/aaaa', rascunho.inicio, v => rascunho.inicio = v, { obrigatorio: true, tipo: 'date' }),
            criarInput('Data de conclusão', 'dd/mm/aaaa', rascunho.conclusao, v => rascunho.conclusao = v, { tipo: 'date' })
        );

        const editor = criarEditorDescricao(rascunho.descricao, v => rascunho.descricao = v);

        const linhaBtn = document.createElement('div');
        linhaBtn.className = 'linha-btn-adicionar';
        const btnAdd = document.createElement('button');
        btnAdd.type = 'button';
        btnAdd.className = 'btn-adicionar-item';
        btnAdd.innerHTML = `<span>+</span> Adicionar formação`;
        btnAdd.addEventListener('click', () => {
            if (!rascunho.instituicao.trim() || !rascunho.curso.trim()) return;
            estado.formacaoAcademica.push({ ...rascunho });
            rascunho = { instituicao: '', curso: '', grau: '', situacao: '', inicio: '', conclusao: '', descricao: '' };
            desenhar();
        });
        linhaBtn.appendChild(btnAdd);

        sec.append(l1, l2, editor, linhaBtn);

        if (estado.formacaoAcademica.length > 0) {
            const listaCard = document.createElement('div');
            listaCard.className = 'lista-salvos-card';
            listaCard.innerHTML = `<div class="lista-salvos-topo"><h3>Suas Formações (${estado.formacaoAcademica.length})</h3></div>`;

            estado.formacaoAcademica.forEach((item, idx) => {
                const linha = document.createElement('div');
                linha.className = 'item-salvo-linha';
                linha.innerHTML = `
                    <div class="item-salvo-esq">
                        <div class="item-salvo-icone">🎓</div>
                        <div>
                            <p class="item-salvo-titulo">${item.grau ? `${item.grau} em ` : ''}${item.curso}</p>
                            <p class="item-salvo-sub">${item.instituicao}</p>
                        </div>
                    </div>
                    <div class="item-salvo-dir">
                        ${item.situacao ? `<span class="badge-concluido">${item.situacao}</span>` : ''}
                        <span class="item-salvo-data">${item.inicio || ''} ${item.conclusao ? `- ${item.conclusao}` : ''}</span>
                        <button type="button" class="btn-acao-icone btn-editar" title="Editar">✎</button>
                        <button type="button" class="btn-acao-icone btn-excluir" title="Excluir">🗑</button>
                    </div>
                `;
                linha.querySelector('.btn-editar').addEventListener('click', () => {
                    rascunho = { ...item };
                    estado.formacaoAcademica.splice(idx, 1);
                    desenhar();
                });
                linha.querySelector('.btn-excluir').addEventListener('click', () => {
                    estado.formacaoAcademica.splice(idx, 1);
                    desenhar();
                });
                listaCard.appendChild(linha);
            });
            sec.appendChild(listaCard);
        }
    }

    desenhar();
    return sec;
}

function renderEtapaExperiencia(estado) {
    const sec = document.createElement('div');
    let rascunho = { cargo: '', empresa: '', localizacao: '', contrato: '', inicio: '', conclusao: '', atual: false, descricao: '' };

    function desenhar() {
        sec.innerHTML = `
            <div class="etapa-cabecalho">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
                    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
                </svg>
                <h2>Experiência profissional</h2>
            </div>
        `;

        const l1 = document.createElement('div');
        l1.className = 'linha-campos cols-2';
        l1.style.marginBottom = '14px';
        l1.append(
            criarInput('Cargo', 'Nome do cargo...', rascunho.cargo, v => rascunho.cargo = v, { obrigatorio: true }),
            criarInput('Empresa', 'Nome da empresa...', rascunho.empresa, v => rascunho.empresa = v, { obrigatorio: true })
        );

        const l2 = document.createElement('div');
        l2.className = 'linha-campos cols-4-exp';

        const checkLabel = document.createElement('label');
        checkLabel.className = 'checkbox-inline';
        const check = document.createElement('input');
        check.type = 'checkbox';
        check.checked = rascunho.atual;
        check.addEventListener('change', (e) => rascunho.atual = e.target.checked);
        checkLabel.append(check, 'Trabalho atual');

        l2.append(
            criarSelect('Localização', ['Presencial', 'Híbrido', 'Remoto'], rascunho.localizacao, v => rascunho.localizacao = v, { obrigatorio: true }),
            criarSelect('Tipo de contrato', ['CLT', 'PJ', 'Estágio', 'Temporário', 'Jovem Aprendiz'], rascunho.contrato, v => rascunho.contrato = v, { obrigatorio: true }),
            criarInput('Data de início', 'dd/mm/aaaa', rascunho.inicio, v => rascunho.inicio = v, { obrigatorio: true, tipo: 'date' }),
            criarInput('Data de conclusão', 'dd/mm/aaaa', rascunho.conclusao, v => rascunho.conclusao = v, { tipo: 'date' }),
            checkLabel
        );

        const editor = criarEditorDescricao(rascunho.descricao, v => rascunho.descricao = v);

        const linhaBtn = document.createElement('div');
        linhaBtn.className = 'linha-btn-adicionar';
        const btnAdd = document.createElement('button');
        btnAdd.type = 'button';
        btnAdd.className = 'btn-adicionar-item';
        btnAdd.innerHTML = `<span>+</span> Adicionar Experiência`;
        btnAdd.addEventListener('click', () => {
            if (!rascunho.cargo.trim() || !rascunho.empresa.trim()) return;
            estado.experienciaProfissional.push({ ...rascunho });
            rascunho = { cargo: '', empresa: '', localizacao: '', contrato: '', inicio: '', conclusao: '', atual: false, descricao: '' };
            desenhar();
        });
        linhaBtn.appendChild(btnAdd);

        sec.append(l1, l2, editor, linhaBtn);

        if (estado.experienciaProfissional.length > 0) {
            const listaCard = document.createElement('div');
            listaCard.className = 'lista-salvos-card';
            listaCard.innerHTML = `<div class="lista-salvos-topo"><h3>Suas Experiências (${estado.experienciaProfissional.length})</h3></div>`;

            estado.experienciaProfissional.forEach((item, idx) => {
                const linha = document.createElement('div');
                linha.className = 'item-salvo-linha';
                linha.innerHTML = `
                    <div class="item-salvo-esq">
                        <div class="item-salvo-icone">💼</div>
                        <div>
                            <p class="item-salvo-titulo">${item.cargo}</p>
                            <p class="item-salvo-sub">${item.empresa}${item.localizacao ? ` • ${item.localizacao}` : ''}<br>${item.descricao || ''}</p>
                        </div>
                    </div>
                    <div class="item-salvo-dir">
                        <span class="item-salvo-data">${item.inicio || ''} - ${item.atual ? 'Atual' : (item.conclusao || '')}</span>
                        <button type="button" class="btn-acao-icone btn-editar">✎</button>
                        <button type="button" class="btn-acao-icone btn-excluir">🗑</button>
                    </div>
                `;
                linha.querySelector('.btn-editar').addEventListener('click', () => {
                    rascunho = { ...item };
                    estado.experienciaProfissional.splice(idx, 1);
                    desenhar();
                });
                linha.querySelector('.btn-excluir').addEventListener('click', () => {
                    estado.experienciaProfissional.splice(idx, 1);
                    desenhar();
                });
                listaCard.appendChild(linha);
            });
            sec.appendChild(listaCard);
        }
    }

    desenhar();
    return sec;
}

function renderEtapaCursos(estado) {
    const sec = document.createElement('div');
    let rascunho = { nome: '', instituicao: '', tipo: '', inicio: '', conclusao: '', cursando: false, descricao: '' };

    function desenhar() {
        sec.innerHTML = `
            <div class="etapa-cabecalho">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="8" r="7"></circle>
                    <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"></polyline>
                </svg>
                <h2>Cursos e Certificados</h2>
            </div>
        `;

        const l1 = document.createElement('div');
        l1.className = 'linha-campos cols-2';
        l1.style.marginBottom = '14px';
        l1.append(
            criarInput('Nome do curso/certificação', 'Nome do curso/certificado...', rascunho.nome, v => rascunho.nome = v, { obrigatorio: true }),
            criarInput('Instituição', 'Nome da instituição...', rascunho.instituicao, v => rascunho.instituicao = v, { obrigatorio: true })
        );

        const l2 = document.createElement('div');
        l2.className = 'linha-campos cols-4-curso';

        const checkLabel = document.createElement('label');
        checkLabel.className = 'checkbox-inline';
        const check = document.createElement('input');
        check.type = 'checkbox';
        check.checked = rascunho.cursando;
        check.addEventListener('change', (e) => rascunho.cursando = e.target.checked);
        checkLabel.append(check, 'Cursando');

        l2.append(
            criarSelect('Tipo', ['Curso livre', 'Curso técnico', 'Certificação', 'Bootcamp', 'Workshop'], rascunho.tipo, v => rascunho.tipo = v, { obrigatorio: true }),
            criarInput('Data de início', 'dd/mm/aaaa', rascunho.inicio, v => rascunho.inicio = v, { obrigatorio: true, tipo: 'date' }),
            criarInput('Data de conclusão', 'dd/mm/aaaa', rascunho.conclusao, v => rascunho.conclusao = v, { tipo: 'date' }),
            checkLabel
        );

        const editor = criarEditorDescricao(rascunho.descricao, v => rascunho.descricao = v);

        const linhaBtn = document.createElement('div');
        linhaBtn.className = 'linha-btn-adicionar';
        const btnAdd = document.createElement('button');
        btnAdd.type = 'button';
        btnAdd.className = 'btn-adicionar-item';
        btnAdd.innerHTML = `<span>+</span> Adicionar Curso/Certificação`;
        btnAdd.addEventListener('click', () => {
            if (!rascunho.nome.trim() || !rascunho.instituicao.trim()) return;
            estado.cursosCertificados.push({ ...rascunho });
            rascunho = { nome: '', instituicao: '', tipo: '', inicio: '', conclusao: '', cursando: false, descricao: '' };
            desenhar();
        });
        linhaBtn.appendChild(btnAdd);

        sec.append(l1, l2, editor, linhaBtn);

        if (estado.cursosCertificados.length > 0) {
            const listaCard = document.createElement('div');
            listaCard.className = 'lista-salvos-card';
            listaCard.innerHTML = `<div class="lista-salvos-topo"><h3>Seus cursos e certificado (${estado.cursosCertificados.length})</h3></div>`;

            estado.cursosCertificados.forEach((item, idx) => {
                const linha = document.createElement('div');
                linha.className = 'item-salvo-linha';
                linha.innerHTML = `
                    <div class="item-salvo-esq">
                        <div class="item-salvo-icone">🏅</div>
                        <div>
                            <p class="item-salvo-titulo">${item.nome}</p>
                            <p class="item-salvo-sub">${item.instituicao}</p>
                        </div>
                    </div>
                    <div class="item-salvo-dir">
                        <span class="item-salvo-data">${item.inicio || ''} - ${item.cursando ? 'Cursando' : (item.conclusao || '')}</span>
                        <button type="button" class="btn-acao-icone btn-editar">✎</button>
                        <button type="button" class="btn-acao-icone btn-excluir">🗑</button>
                    </div>
                `;
                linha.querySelector('.btn-editar').addEventListener('click', () => {
                    rascunho = { ...item };
                    estado.cursosCertificados.splice(idx, 1);
                    desenhar();
                });
                linha.querySelector('.btn-excluir').addEventListener('click', () => {
                    estado.cursosCertificados.splice(idx, 1);
                    desenhar();
                });
                listaCard.appendChild(linha);
            });
            sec.appendChild(listaCard);
        }
    }

    desenhar();
    return sec;
}

function renderEtapaIdiomas(estado) {
    const sec = document.createElement('div');
    let rascunho = { idioma: '', nivel: '' };

    function desenhar() {
        sec.innerHTML = `
            <div class="etapa-cabecalho">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="2" y1="12" x2="22" y2="12"></line>
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
                </svg>
                <h2>Idiomas</h2>
            </div>
        `;

        const l1 = document.createElement('div');
        l1.className = 'linha-campos cols-2';
        l1.append(
            criarSelect('Idioma', ['Inglês', 'Espanhol', 'Francês', 'Alemão', 'Italiano', 'Mandarim', 'Libras', 'Português'], rascunho.idioma, v => rascunho.idioma = v, { obrigatorio: true }),
            criarSelect('Nível de proficiência', ['Básico', 'Intermediário', 'Avançado', 'Fluente', 'Nativo'], rascunho.nivel, v => rascunho.nivel = v, { obrigatorio: true })
        );

        const linhaBtn = document.createElement('div');
        linhaBtn.className = 'linha-btn-adicionar';
        const btnAdd = document.createElement('button');
        btnAdd.type = 'button';
        btnAdd.className = 'btn-adicionar-item';
        btnAdd.innerHTML = `<span>+</span> Adicionar Idioma`;
        btnAdd.addEventListener('click', () => {
            if (!rascunho.idioma || !rascunho.nivel) return;
            estado.idiomas.push({ ...rascunho });
            rascunho = { idioma: '', nivel: '' };
            desenhar();
        });
        linhaBtn.appendChild(btnAdd);

        sec.append(l1, linhaBtn);

        if (estado.idiomas.length > 0) {
            const listaCard = document.createElement('div');
            listaCard.className = 'lista-salvos-card';
            listaCard.innerHTML = `<div class="lista-salvos-topo"><h3>Idiomas (${estado.idiomas.length})</h3></div>`;

            estado.idiomas.forEach((item, idx) => {
                const linha = document.createElement('div');
                linha.className = 'item-salvo-linha';
                linha.innerHTML = `
                    <div class="item-salvo-esq">
                        <div>
                            <p class="item-salvo-titulo">${item.idioma}</p>
                            <p class="item-salvo-sub">${item.nivel}</p>
                        </div>
                    </div>
                    <div class="item-salvo-dir">
                        <button type="button" class="btn-acao-icone btn-editar">✎</button>
                        <button type="button" class="btn-acao-icone btn-excluir">🗑</button>
                    </div>
                `;
                linha.querySelector('.btn-editar').addEventListener('click', () => {
                    rascunho = { ...item };
                    estado.idiomas.splice(idx, 1);
                    desenhar();
                });
                linha.querySelector('.btn-excluir').addEventListener('click', () => {
                    estado.idiomas.splice(idx, 1);
                    desenhar();
                });
                listaCard.appendChild(linha);
            });
            sec.appendChild(listaCard);
        }
    }

    desenhar();
    return sec;
}

function renderEtapaHabilidades(estado) {
    const sec = document.createElement('div');
    let textoHabilidade = '';

    function desenhar() {
        sec.innerHTML = `
            <div class="etapa-cabecalho">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M9 18h6"></path>
                    <path d="M10 22h4"></path>
                    <path d="M12 2a7 7 0 0 0-4 12.7c.7.6 1 1.3 1 2.3h6c0-1 .3-1.7 1-2.3A7 7 0 0 0 12 2z"></path>
                </svg>
                <h2>Habilidades</h2>
            </div>
        `;

        const campo = criarInput('Habilidade', 'Nome da habilidade..', textoHabilidade, v => textoHabilidade = v, { obrigatorio: true });

        const linhaBtn = document.createElement('div');
        linhaBtn.className = 'linha-btn-adicionar';
        const btnAdd = document.createElement('button');
        btnAdd.type = 'button';
        btnAdd.className = 'btn-adicionar-item';
        btnAdd.innerHTML = `<span>+</span> Adicionar Habilidade`;
        btnAdd.addEventListener('click', () => {
            if (!textoHabilidade.trim()) return;
            estado.habilidades.push(textoHabilidade.trim());
            textoHabilidade = '';
            desenhar();
        });
        linhaBtn.appendChild(btnAdd);

        sec.append(campo, linhaBtn);

        if (estado.habilidades.length > 0) {
            const listaCard = document.createElement('div');
            listaCard.className = 'lista-salvos-card';
            listaCard.style.marginTop = '48px';
            listaCard.innerHTML = `<div class="lista-salvos-topo"><h3>Habilidades (${estado.habilidades.length})</h3></div>`;

            estado.habilidades.forEach((hab, idx) => {
                const linha = document.createElement('div');
                linha.className = 'item-salvo-linha';
                linha.innerHTML = `
                    <p class="item-salvo-titulo">${hab}</p>
                    <div class="item-salvo-dir">
                        <button type="button" class="btn-acao-icone btn-editar">✎</button>
                        <button type="button" class="btn-acao-icone btn-excluir">🗑</button>
                    </div>
                `;
                linha.querySelector('.btn-editar').addEventListener('click', () => {
                    textoHabilidade = hab;
                    estado.habilidades.splice(idx, 1);
                    desenhar();
                });
                linha.querySelector('.btn-excluir').addEventListener('click', () => {
                    estado.habilidades.splice(idx, 1);
                    desenhar();
                });
                listaCard.appendChild(linha);
            });
            sec.appendChild(listaCard);
        }
    }

    desenhar();
    return sec;
}

function criarCardRadio(titulo, nomeGrupo, opcoes, valorAtual, onChange, cols2 = false) {
    const card = document.createElement('div');
    card.className = 'diversidade-card';

    const h3 = document.createElement('h3');
    h3.textContent = titulo;

    const grid = document.createElement('div');
    grid.className = `diversidade-opcoes ${cols2 ? 'cols-2-op' : ''}`;

    opcoes.forEach((op) => {
        const label = document.createElement('label');
        label.className = 'radio-pill';

        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = nomeGrupo;
        radio.value = op;
        radio.checked = valorAtual === op;
        radio.addEventListener('change', () => onChange(op));

        const span = document.createElement('span');
        span.textContent = op;

        label.append(radio, span);
        grid.appendChild(label);
    });

    card.append(h3, grid);
    return card;
}

function renderEtapaDiversidade(estado) {
    const d = estado.diversidade;
    const sec = document.createElement('div');

    sec.innerHTML = `
        <div class="etapa-cabecalho">
            <h2>Diversidade</h2>
        </div>
    `;

    const gradeTopo = document.createElement('div');
    gradeTopo.className = 'diversidade-grade-topo';
    gradeTopo.append(
        criarCardRadio('Como você se declara?(Raça, cor)', 'racaCor', ['Branca', 'Preta', 'Parda', 'Amarela', 'Indígena', 'Prefiro não informar'], d.racaCor, v => d.racaCor = v),
        criarCardRadio('Qual é seu gênero?', 'generoDiv', ['Feminino', 'Masculino', 'Não binário', 'Prefiro não informar'], d.genero, v => d.genero = v, true),
        criarCardRadio('Você é uma pessoa com deficiência (PCD)', 'pcd', ['Sim', 'Não', 'Prefiro não informar'], d.pcd, v => d.pcd = v)
    );

    const gradeBase = document.createElement('div');
    gradeBase.className = 'diversidade-grade-base';
    gradeBase.append(
        criarCardRadio('Qual é a sua faixa etária?', 'faixaEtaria', ['Menos de 18 anos', '18 a 24 anos', '25 a 34 anos', '35 a 44 anos', '45 a 54 anos', '55 anos ou mais'], d.faixaEtaria, v => d.faixaEtaria = v),
        criarCardRadio('Como você se declara em relação à orientação sexual?', 'orientacaoSexual', ['Heterosexual', 'Homosexual', 'Bissexual', 'Outro', 'Prefiro não informar'], d.orientacaoSexual, v => d.orientacaoSexual = v)
    );

    sec.append(gradeTopo, gradeBase);
    return sec;
}

export const ETAPAS = [
    { id: 1, titulo: 'Dados pessoais', render: renderEtapaDadosPessoais },
    { id: 2, titulo: 'Formação acadêmica', render: renderEtapaFormacao },
    { id: 3, titulo: 'Experiência profissional', render: renderEtapaExperiencia },
    { id: 4, titulo: 'Cursos /Certificados', render: renderEtapaCursos },
    { id: 5, titulo: 'Idiomas', render: renderEtapaIdiomas },
    { id: 6, titulo: 'Habilidades', render: renderEtapaHabilidades },
    { id: 7, titulo: 'Diversidade', render: renderEtapaDiversidade }
];