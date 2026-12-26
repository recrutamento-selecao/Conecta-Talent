import { mostrarMensagem } from '../utils/modais.js';
import { api } from '../utils/api.js';
import { criarModal } from './modal.js';
import { perfil } from '../utils/painelDados.js';

const ID_ESTILO_CANDIDATURA_REAL = 'ct-estilo-candidatura-real-v2';

function aplicarEstiloCandidaturaReal() {
    let style = document.getElementById(ID_ESTILO_CANDIDATURA_REAL);
    if (!style) {
        style = document.createElement('style');
        style.id = ID_ESTILO_CANDIDATURA_REAL;
        document.head.appendChild(style);
    }

    style.textContent = `
        .modal-overlay.ct-candidatura-real-overlay {
            background: rgba(15, 23, 42, 0.5) !important;
            backdrop-filter: blur(4px) !important;
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
        }

        .modal-overlay.ct-candidatura-real-overlay .modal-conteudo {
            width: 100% !important;
            max-width: 480px !important;
            border-radius: 16px !important;
            border: 1px solid #e2e8f0 !important;
            box-shadow: 0 24px 60px rgba(15, 23, 42, 0.22) !important;
        }

        /* Tela de escolha: Currículo vs Manual */
        .ct-real-escolhas {
            width: 100%;
            max-width: 440px;
            margin: 6px auto 0;
            display: flex;
            flex-direction: column;
            gap: 12px;
        }

        .ct-real-opcao {
            display: flex;
            align-items: center;
            gap: 14px;
            width: 100%;
            padding: 14px 16px;
            border-radius: 12px;
            border: 1.5px solid #cbd5e1;
            background: #ffffff;
            color: #0f172a;
            text-align: left;
            cursor: pointer;
            transition: border-color 0.16s ease, background-color 0.16s ease, box-shadow 0.16s ease, transform 0.12s ease;
        }

        .ct-real-opcao:hover {
            border-color: #1d4ed8;
            background: #f8fafc;
            box-shadow: 0 6px 18px rgba(15, 23, 42, 0.06);
        }

        .ct-real-opcao:active {
            transform: scale(0.99);
        }

        .ct-real-opcao--primaria {
            border-color: #1d4ed8;
            background: #1d4ed8;
            color: #ffffff;
        }

        .ct-real-opcao--primaria:hover {
            border-color: #1e40af;
            background: #1e40af;
            box-shadow: 0 8px 20px rgba(29, 78, 216, 0.24);
        }

        .ct-real-opcao__icone {
            flex: 0 0 40px;
            width: 40px;
            height: 40px;
            border-radius: 10px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 18px;
        }

        .ct-real-opcao--primaria .ct-real-opcao__icone {
            background: rgba(255, 255, 255, 0.18);
            color: #ffffff;
        }

        .ct-real-opcao--secundaria .ct-real-opcao__icone {
            background: #eff6ff;
            border: 1px solid #dbeafe;
            color: #1d4ed8;
        }

        .ct-real-opcao__texto {
            display: flex;
            flex-direction: column;
            gap: 2px;
        }

        .ct-real-opcao__titulo {
            font-size: 14.5px;
            font-weight: 600;
            line-height: 1.25;
        }

        .ct-real-opcao__desc {
            font-size: 12.5px;
            line-height: 1.35;
            opacity: 0.88;
        }

        /* Formulários */
        .modal-overlay.ct-candidatura-real-overlay .corpo-formulario {
            width: 100% !important;
            max-width: 460px !important;
            margin: 6px auto 0 !important;
            display: flex !important;
            flex-direction: column !important;
            gap: 16px !important;
            text-align: left !important;
        }

        .ct-real-grupo {
            display: flex;
            flex-direction: column;
            gap: 6px;
        }

        .ct-real-label-row {
            display: flex;
            align-items: baseline;
            justify-content: space-between;
            gap: 8px;
        }

        .modal-overlay.ct-candidatura-real-overlay .ct-real-label {
            display: block !important;
            margin: 0 !important;
            font-size: 13px !important;
            font-weight: 600 !important;
            color: #1e293b !important;
            letter-spacing: 0.01em !important;
        }

        .ct-real-tag {
            font-size: 11.5px;
            font-weight: 500;
            color: #64748b;
        }

        .ct-real-tag--obrigatorio {
            color: #1d4ed8;
        }

        .modal-overlay.ct-candidatura-real-overlay .corpo-formulario select,
        .modal-overlay.ct-candidatura-real-overlay .corpo-formulario input,
        .modal-overlay.ct-candidatura-real-overlay .corpo-formulario textarea {
            width: 100% !important;
            padding: 0 14px !important;
            border: 1.5px solid #cbd5e1 !important;
            border-radius: 10px !important;
            background-color: #f8fafc !important;
            color: #0f172a !important;
            font-family: inherit !important;
            font-size: 14px !important;
            box-sizing: border-box !important;
            outline: none !important;
            box-shadow: none !important;
            transition: border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease !important;
        }

        .modal-overlay.ct-candidatura-real-overlay .corpo-formulario select,
        .modal-overlay.ct-candidatura-real-overlay .corpo-formulario input {
            height: 44px !important;
            min-height: 44px !important;
            line-height: 44px !important;
        }

        .modal-overlay.ct-candidatura-real-overlay .corpo-formulario textarea {
            min-height: 88px !important;
            padding: 10px 14px !important;
            line-height: 1.45 !important;
            resize: vertical !important;
        }

        .modal-overlay.ct-candidatura-real-overlay .corpo-formulario select {
            padding-right: 36px !important;
            cursor: pointer !important;
            appearance: none !important;
            -webkit-appearance: none !important;
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23475569' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E") !important;
            background-repeat: no-repeat !important;
            background-position: right 12px center !important;
            background-size: 16px !important;
        }

        .modal-overlay.ct-candidatura-real-overlay .corpo-formulario select:hover,
        .modal-overlay.ct-candidatura-real-overlay .corpo-formulario input:hover,
        .modal-overlay.ct-candidatura-real-overlay .corpo-formulario textarea:hover {
            border-color: #94a3b8 !important;
            background-color: #ffffff !important;
        }

        .modal-overlay.ct-candidatura-real-overlay .corpo-formulario select:focus,
        .modal-overlay.ct-candidatura-real-overlay .corpo-formulario input:focus,
        .modal-overlay.ct-candidatura-real-overlay .corpo-formulario textarea:focus {
            border-color: #1d4ed8 !important;
            background-color: #ffffff !important;
            box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.14) !important;
        }

        .ct-real-dica {
            font-size: 12px;
            color: #64748b;
            line-height: 1.35;
        }

        .ct-real-erro {
            padding: 10px 12px;
            border-radius: 10px;
            border: 1px solid #fecaca;
            background: #fef2f2;
            color: #b91c1c;
            font-size: 13px;
            font-weight: 500;
            line-height: 1.4;
        }

        .ct-real-acoes {
            display: flex;
            flex-direction: column;
            gap: 8px;
            margin-top: 4px;
        }

        .modal-overlay.ct-candidatura-real-overlay .corpo-formulario .btn-primario {
            width: 100% !important;
            height: 46px !important;
            padding: 0 20px !important;
            border: 1px solid #1d4ed8 !important;
            border-radius: 10px !important;
            background: #1d4ed8 !important;
            color: #ffffff !important;
            font-family: inherit !important;
            font-size: 14.5px !important;
            font-weight: 600 !important;
            cursor: pointer !important;
            box-shadow: 0 6px 16px rgba(29, 78, 216, 0.22) !important;
            transition: background-color 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease !important;
        }

        .modal-overlay.ct-candidatura-real-overlay .corpo-formulario .btn-primario:hover:not(:disabled) {
            background: #1e40af !important;
            border-color: #1e40af !important;
        }

        .modal-overlay.ct-candidatura-real-overlay .corpo-formulario .btn-primario:disabled {
            opacity: 0.65 !important;
            cursor: wait !important;
        }

        .ct-real-voltar {
            width: 100%;
            height: 38px;
            border: none;
            border-radius: 8px;
            background: transparent;
            color: #475569;
            font-family: inherit;
            font-size: 13.5px;
            font-weight: 500;
            cursor: pointer;
        }

        .ct-real-voltar:hover {
            background: #f1f5f9;
            color: #0f172a;
        }
    `;
}

function extrairCurriculos(resposta) {
    if (Array.isArray(resposta)) return resposta;
    if (Array.isArray(resposta?.curriculos)) return resposta.curriculos;
    if (Array.isArray(resposta?.data)) return resposta.data;
    return [];
}

function formatarRotuloCurriculo(curr) {
    const titulo = curr.nome_curriculo || curr.titulo || curr.nome_arquivo || 'Currículo';
    const area =
        curr.tipo === 'Outros' && curr.tipo_outro
            ? `Outros: ${curr.tipo_outro}`
            : curr.tipo || '';
    const sufixoPadrao = curr.padrao ? ' (Padrão)' : '';
    return area ? `${titulo} — ${area}${sufixoPadrao}` : `${titulo}${sufixoPadrao}`;
}

function criarCampo(form, id, rotulo, tagTexto, obrigatorio, input, dicaTexto = '') {
    const grupo = document.createElement('div');
    grupo.className = 'ct-real-grupo';

    const labelRow = document.createElement('div');
    labelRow.className = 'ct-real-label-row';

    const label = document.createElement('label');
    label.className = 'ct-real-label';
    label.htmlFor = id;
    label.textContent = rotulo;

    const tag = document.createElement('span');
    tag.className = obrigatorio
        ? 'ct-real-tag ct-real-tag--obrigatorio'
        : 'ct-real-tag';
    tag.textContent = tagTexto;

    labelRow.append(label, tag);
    input.id = id;
    grupo.append(labelRow, input);

    if (dicaTexto) {
        const dica = document.createElement('span');
        dica.className = 'ct-real-dica';
        dica.textContent = dicaTexto;
        grupo.append(dica);
    }

    form.append(grupo);
    return input;
}

function abrirFormularioComCurriculo(vagaIdNum, curriculos) {
    aplicarEstiloCandidaturaReal();
    document.querySelectorAll('.modal-overlay').forEach((el) => el.remove());

    const form = document.createElement('form');
    form.className = 'corpo-formulario';
    form.noValidate = true;

    const selectCurriculo = criarCampo(
        form,
        'ctRealCurriculo',
        'Currículo',
        'Obrigatório',
        true,
        document.createElement('select')
    );

    let indicePadrao = 0;
    curriculos.forEach((curr, idx) => {
        const id = curr.id_curriculo ?? curr.id;
        if (id === undefined || id === null) return;
        const option = new Option(formatarRotuloCurriculo(curr), String(id));
        selectCurriculo.add(option);
        if (curr.padrao) indicePadrao = idx;
    });
    selectCurriculo.selectedIndex = indicePadrao;

    const disponibilidade = criarCampo(
        form,
        'ctRealDisponibilidade',
        'Disponibilidade',
        'Obrigatório',
        true,
        document.createElement('input')
    );
    disponibilidade.type = 'text';
    disponibilidade.required = true;
    disponibilidade.maxLength = 50;
    disponibilidade.placeholder = 'Ex.: Imediata, 15 dias ou a combinar';

    const pretensao = criarCampo(
        form,
        'ctRealPretensao',
        'Pretensão salarial',
        'Opcional',
        false,
        document.createElement('input'),
        'Informe apenas números (ex.: 4500.00) ou deixe em branco.'
    );
    pretensao.type = 'number';
    pretensao.min = '0';
    pretensao.step = '0.01';
    pretensao.placeholder = 'Ex.: 4500.00';

    const erroEl = document.createElement('div');
    erroEl.className = 'ct-real-erro';
    erroEl.setAttribute('role', 'alert');
    erroEl.style.display = 'none';
    form.append(erroEl);

    const acoes = document.createElement('div');
    acoes.className = 'ct-real-acoes';

    const btn = document.createElement('button');
    btn.type = 'submit';
    btn.className = 'btn-primario';
    btn.textContent = 'Enviar candidatura';

    const btnVoltar = document.createElement('button');
    btnVoltar.type = 'button';
    btnVoltar.className = 'ct-real-voltar';
    btnVoltar.textContent = '← Voltar para opções';
    btnVoltar.onclick = () => abrirCandidaturaReal(vagaIdNum);

    acoes.append(btn, btnVoltar);
    form.append(acoes);

    const modal = criarModal({
        titulo: 'Enviar com currículo',
        subtitulo: 'Selecione um currículo cadastrado para se candidatar a esta vaga.',
        conteudoHTML: form
    });
    modal.classList.add('ct-candidatura-real-overlay');
    document.body.append(modal);

    const mostrarErro = (msg, foco = null) => {
        erroEl.textContent = msg;
        erroEl.style.display = 'block';
        foco?.focus();
    };

    let enviando = false;
    form.onsubmit = async (e) => {
        e.preventDefault();
        if (enviando) return;

        erroEl.textContent = '';
        erroEl.style.display = 'none';

        const idCurriculo = Number(selectCurriculo.value);
        if (!idCurriculo) {
            mostrarErro('Selecione um currículo válido.', selectCurriculo);
            return;
        }

        const dispLimpa = disponibilidade.value.trim();
        if (!dispLimpa) {
            mostrarErro('Informe sua disponibilidade.', disponibilidade);
            return;
        }

        const pretRaw = pretensao.value.trim();
        const pretensaoSalarial = pretRaw === '' ? null : Number(pretRaw);
        if (
            pretensaoSalarial !== null &&
            (!Number.isFinite(pretensaoSalarial) || pretensaoSalarial < 0)
        ) {
            mostrarErro('Informe uma pretensão salarial válida.', pretensao);
            return;
        }

        enviando = true;
        btn.disabled = true;
        const textoOriginal = btn.textContent;
        btn.textContent = 'Enviando...';

        try {
            await api('/api/candidatos/candidaturas', {
                method: 'POST',
                body: JSON.stringify({
                    id_vaga: vagaIdNum,
                    id_curriculo: idCurriculo,
                    disponibilidade: dispLimpa,
                    pretensao_salarial: pretensaoSalarial
                })
            });
            modal.remove();
            window.location.hash = '#minhas-candidaturas';
        } catch (err) {
            mostrarErro(err?.message || 'Não foi possível enviar a candidatura.');
        } finally {
            enviando = false;
            btn.disabled = false;
            btn.textContent = textoOriginal;
        }
    };

    disponibilidade.focus();
}

function abrirFormularioManual(vagaIdNum) {
    aplicarEstiloCandidaturaReal();
    document.querySelectorAll('.modal-overlay').forEach((el) => el.remove());

    const form = document.createElement('form');
    form.className = 'corpo-formulario';
    form.noValidate = true;

    const disponibilidade = criarCampo(
        form,
        'ctManualDisponibilidade',
        'Disponibilidade',
        'Obrigatório',
        true,
        document.createElement('input')
    );
    disponibilidade.type = 'text';
    disponibilidade.required = true;
    disponibilidade.maxLength = 50;
    disponibilidade.placeholder = 'Ex.: Imediata, 15 dias ou a combinar';

    const pretensao = criarCampo(
        form,
        'ctManualPretensao',
        'Pretensão salarial',
        'Opcional',
        false,
        document.createElement('input'),
        'Informe apenas números (ex.: 4500.00) ou deixe em branco.'
    );
    pretensao.type = 'number';
    pretensao.min = '0';
    pretensao.step = '0.01';
    pretensao.placeholder = 'Ex.: 4500.00';

    const resumo = criarCampo(
        form,
        'ctManualResumo',
        'Resumo das suas experiências',
        'Opcional',
        false,
        document.createElement('textarea')
    );
    resumo.maxLength = 1000;
    resumo.placeholder = 'Descreva brevemente sua experiência para esta vaga...';

    const erroEl = document.createElement('div');
    erroEl.className = 'ct-real-erro';
    erroEl.setAttribute('role', 'alert');
    erroEl.style.display = 'none';
    form.append(erroEl);

    const acoes = document.createElement('div');
    acoes.className = 'ct-real-acoes';

    const btn = document.createElement('button');
    btn.type = 'submit';
    btn.className = 'btn-primario';
    btn.textContent = 'Enviar candidatura manual';

    const btnVoltar = document.createElement('button');
    btnVoltar.type = 'button';
    btnVoltar.className = 'ct-real-voltar';
    btnVoltar.textContent = '← Voltar para opções';
    btnVoltar.onclick = () => abrirCandidaturaReal(vagaIdNum);

    acoes.append(btn, btnVoltar);
    form.append(acoes);

    const modal = criarModal({
        titulo: 'Cadastro manual',
        subtitulo: 'Preencha suas informações diretamente para esta candidatura.',
        conteudoHTML: form
    });
    modal.classList.add('ct-candidatura-real-overlay');
    document.body.append(modal);

    const mostrarErro = (msg, foco = null) => {
        erroEl.textContent = msg;
        erroEl.style.display = 'block';
        foco?.focus();
    };

    let enviando = false;
    form.onsubmit = async (e) => {
        e.preventDefault();
        if (enviando) return;

        erroEl.textContent = '';
        erroEl.style.display = 'none';

        const dispLimpa = disponibilidade.value.trim();
        if (!dispLimpa) {
            mostrarErro('Informe sua disponibilidade.', disponibilidade);
            return;
        }

        const pretRaw = pretensao.value.trim();
        const pretensaoSalarial = pretRaw === '' ? null : Number(pretRaw);
        if (
            pretensaoSalarial !== null &&
            (!Number.isFinite(pretensaoSalarial) || pretensaoSalarial < 0)
        ) {
            mostrarErro('Informe uma pretensão salarial válida.', pretensao);
            return;
        }

        enviando = true;
        btn.disabled = true;
        const textoOriginal = btn.textContent;
        btn.textContent = 'Enviando...';

        try {
            await api('/api/candidatos/candidaturas', {
                method: 'POST',
                body: JSON.stringify({
                    id_vaga: vagaIdNum,
                    id_curriculo: null,
                    disponibilidade: dispLimpa,
                    pretensao_salarial: pretensaoSalarial,
                    resumo_manual: resumo.value.trim() || null
                })
            });
            modal.remove();
            window.location.hash = '#minhas-candidaturas';
        } catch (err) {
            mostrarErro(err?.message || 'Não foi possível enviar a candidatura.');
        } finally {
            enviando = false;
            btn.disabled = false;
            btn.textContent = textoOriginal;
        }
    };

    disponibilidade.focus();
}

export async function abrirCandidaturaReal(idVaga) {
    if (!localStorage.getItem('token')) {
        window.location.hash = '#login';
        return;
    }

    if (perfil() !== 'candidato') {
        mostrarMensagem('A candidatura é exclusiva de candidatos.');
        return;
    }

    const vagaIdNum = Number(idVaga);
    if (!Number.isFinite(vagaIdNum) || vagaIdNum <= 0) {
        mostrarMensagem('Vaga inválida para candidatura.');
        return;
    }

    aplicarEstiloCandidaturaReal();
    document.querySelectorAll('.modal-overlay').forEach((el) => el.remove());

    const container = document.createElement('div');
    container.className = 'ct-real-escolhas';
    container.innerHTML = `
        <button type="button" id="ctBtnOpcaoCurriculo" class="ct-real-opcao ct-real-opcao--primaria">
            <span class="ct-real-opcao__icone" aria-hidden="true">📄</span>
            <span class="ct-real-opcao__texto">
                <span class="ct-real-opcao__titulo">Usar currículo cadastrado</span>
                <span class="ct-real-opcao__desc">Selecione um currículo salvo no seu perfil para enviar mais rápido.</span>
            </span>
        </button>

        <button type="button" id="ctBtnOpcaoManual" class="ct-real-opcao ct-real-opcao--secundaria">
            <span class="ct-real-opcao__icone" aria-hidden="true">✍️</span>
            <span class="ct-real-opcao__texto">
                <span class="ct-real-opcao__titulo">Fazer cadastro manual</span>
                <span class="ct-real-opcao__desc">Preencha disponibilidade, pretensão e experiência diretamente aqui.</span>
            </span>
        </button>
    `;

    const modal = criarModal({
        titulo: 'Como deseja se candidatar?',
        subtitulo: 'Escolha entre usar um currículo salvo ou preencher manualmente.',
        conteudoHTML: container
    });
    modal.classList.add('ct-candidatura-real-overlay');
    document.body.append(modal);

    const btnCurriculo = container.querySelector('#ctBtnOpcaoCurriculo');
    const btnManual = container.querySelector('#ctBtnOpcaoManual');

    btnCurriculo?.addEventListener('click', async () => {
        btnCurriculo.disabled = true;
        try {
            const resposta = await api('/api/candidatos/curriculos');
            const curriculos = extrairCurriculos(resposta);

            if (!curriculos.length) {
                modal.remove();
                mostrarMensagem(
                    'Nenhum currículo cadastrado no banco. Cadastre um currículo ou use o preenchimento manual.'
                );
                return;
            }

            abrirFormularioComCurriculo(vagaIdNum, curriculos);
        } catch (e) {
            mostrarMensagem(e?.message || 'Erro ao carregar seus currículos.');
            btnCurriculo.disabled = false;
        }
    });

    btnManual?.addEventListener('click', () => {
        abrirFormularioManual(vagaIdNum);
    });
}