import { criarModal } from '../components/modal.js';
import { api } from '../utils/api.js';
import { mostrarMensagem } from '../utils/modais.js';

const ID_ESTILO_MODAL_CANDIDATAR = 'ct-estilo-modal-candidatar-v4';

function aplicarEstiloModalCandidatura() {
    let style = document.getElementById(ID_ESTILO_MODAL_CANDIDATAR);
    if (!style) {
        style = document.createElement('style');
        style.id = ID_ESTILO_MODAL_CANDIDATAR;
        document.head.appendChild(style);
    }

    style.textContent = `
        .modal-overlay.ct-modal-candidatar-overlay {
            background: rgba(15, 23, 42, 0.5) !important;
            backdrop-filter: blur(4px) !important;
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
        }

        .modal-overlay.ct-modal-candidatar-overlay > div {
            border-radius: 16px !important;
            border: 1px solid #e2e8f0 !important;
            box-shadow: 0 24px 60px rgba(15, 23, 42, 0.22) !important;
        }

        /* Modal 1: Escolha (Já tenho conta / Quero me cadastrar) */
        .ct-modal-candidatar-box {
            width: 100%;
            max-width: 430px;
            margin: 4px auto 0;
            display: flex;
            flex-direction: column;
            gap: 12px;
        }

        .ct-modal-candidatar-opcao {
            display: flex;
            align-items: center;
            gap: 14px;
            width: 100%;
            padding: 14px 16px;
            border-radius: 12px;
            border: 1px solid #cbd5e1;
            background: #ffffff;
            color: #0f172a;
            text-align: left;
            cursor: pointer;
            transition: border-color 0.16s ease, background-color 0.16s ease, box-shadow 0.16s ease, transform 0.12s ease;
        }

        .ct-modal-candidatar-opcao:hover {
            border-color: #1d4ed8;
            background: #f8fafc;
            box-shadow: 0 6px 18px rgba(15, 23, 42, 0.06);
        }

        .ct-modal-candidatar-opcao:active {
            transform: scale(0.99);
        }

        .ct-modal-candidatar-opcao:focus-visible {
            outline: 2px solid #1d4ed8;
            outline-offset: 2px;
        }

        .ct-modal-candidatar-opcao--primaria {
            border-color: #1d4ed8;
            background: #1d4ed8;
            color: #ffffff;
        }

        .ct-modal-candidatar-opcao--primaria:hover {
            border-color: #1e40af;
            background: #1e40af;
            box-shadow: 0 8px 20px rgba(29, 78, 216, 0.24);
        }

        .ct-modal-candidatar-icone {
            flex: 0 0 40px;
            width: 40px;
            height: 40px;
            border-radius: 10px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 16px;
            font-weight: 700;
        }

        .ct-modal-candidatar-opcao--primaria .ct-modal-candidatar-icone {
            background: rgba(255, 255, 255, 0.18);
            color: #ffffff;
        }

        .ct-modal-candidatar-opcao--secundaria .ct-modal-candidatar-icone {
            background: #eff6ff;
            border: 1px solid #dbeafe;
            color: #1d4ed8;
        }

        .ct-modal-candidatar-texto {
            display: flex;
            flex-direction: column;
            gap: 2px;
            min-width: 0;
        }

        .ct-modal-candidatar-titulo {
            font-size: 14.5px;
            font-weight: 600;
            line-height: 1.25;
        }

        .ct-modal-candidatar-desc {
            font-size: 12.5px;
            line-height: 1.35;
            opacity: 0.88;
        }

        .ct-modal-candidatar-rodape-nota {
            margin: 2px 0 0;
            font-size: 12px;
            color: #64748b;
            text-align: center;
        }

        /* Modal 2: Enviar candidatura */
        .ct-form-candidatura {
            width: 100%;
            max-width: 460px;
            margin: 6px auto 0;
            display: flex;
            flex-direction: column;
            gap: 16px;
            text-align: left;
        }

        .ct-form-candidatura__grupo {
            display: flex;
            flex-direction: column;
            gap: 6px;
        }

        .ct-form-candidatura__label-row {
            display: flex;
            align-items: baseline;
            justify-content: space-between;
            gap: 8px;
        }

        .ct-modal-candidatar-overlay .ct-form-candidatura__label {
            display: block !important;
            margin: 0 !important;
            font-size: 13px !important;
            font-weight: 600 !important;
            color: #1e293b !important;
            letter-spacing: 0.01em !important;
        }

        .ct-form-candidatura__tag {
            font-size: 11.5px;
            font-weight: 500;
            color: #64748b;
        }

        .ct-form-candidatura__tag--obrigatorio {
            color: #1d4ed8;
        }

        .ct-modal-candidatar-overlay .ct-form-candidatura__campo,
        .ct-modal-candidatar-overlay #ctSelectCurriculo,
        .ct-modal-candidatar-overlay #ctInputDisponibilidade,
        .ct-modal-candidatar-overlay #ctInputPretensao {
            width: 100% !important;
            height: 44px !important;
            min-height: 44px !important;
            padding: 0 14px !important;
            border: 1.5px solid #cbd5e1 !important;
            border-radius: 10px !important;
            background-color: #f8fafc !important;
            color: #0f172a !important;
            font-family: inherit !important;
            font-size: 14px !important;
            line-height: 44px !important;
            box-sizing: border-box !important;
            outline: none !important;
            box-shadow: none !important;
            transition: border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease !important;
        }

        .ct-modal-candidatar-overlay #ctSelectCurriculo {
            padding-right: 36px !important;
            cursor: pointer !important;
            appearance: none !important;
            -webkit-appearance: none !important;
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23475569' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E") !important;
            background-repeat: no-repeat !important;
            background-position: right 12px center !important;
            background-size: 16px !important;
        }

        .ct-modal-candidatar-overlay .ct-form-candidatura__campo:hover,
        .ct-modal-candidatar-overlay #ctSelectCurriculo:hover,
        .ct-modal-candidatar-overlay #ctInputDisponibilidade:hover,
        .ct-modal-candidatar-overlay #ctInputPretensao:hover {
            border-color: #94a3b8 !important;
            background-color: #ffffff !important;
        }

        .ct-modal-candidatar-overlay .ct-form-candidatura__campo:focus,
        .ct-modal-candidatar-overlay #ctSelectCurriculo:focus,
        .ct-modal-candidatar-overlay #ctInputDisponibilidade:focus,
        .ct-modal-candidatar-overlay #ctInputPretensao:focus {
            border-color: #1d4ed8 !important;
            background-color: #ffffff !important;
            box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.14) !important;
        }

        .ct-modal-candidatar-overlay .ct-form-candidatura__campo::placeholder {
            color: #94a3b8 !important;
            opacity: 1 !important;
        }

        .ct-form-candidatura__dica {
            font-size: 12px;
            color: #64748b;
            line-height: 1.35;
        }

        .ct-form-candidatura__erro {
            padding: 10px 12px;
            border-radius: 10px;
            border: 1px solid #fecaca;
            background: #fef2f2;
            color: #b91c1c;
            font-size: 13px;
            font-weight: 500;
            line-height: 1.4;
        }

        .ct-form-candidatura__submit {
            width: 100%;
            height: 46px;
            margin-top: 4px;
            padding: 0 20px;
            border: 1px solid #1d4ed8;
            border-radius: 10px;
            background: #1d4ed8;
            color: #ffffff;
            font-family: inherit;
            font-size: 14.5px;
            font-weight: 600;
            cursor: pointer;
            box-shadow: 0 6px 16px rgba(29, 78, 216, 0.22);
            transition: background-color 0.15s ease, border-color 0.15s ease, transform 0.1s ease, box-shadow 0.15s ease;
        }

        .ct-form-candidatura__submit:hover:not(:disabled) {
            background: #1e40af;
            border-color: #1e40af;
            box-shadow: 0 8px 20px rgba(29, 78, 216, 0.28);
        }

        .ct-form-candidatura__submit:active:not(:disabled) {
            transform: translateY(1px);
        }

        .ct-form-candidatura__submit:disabled {
            opacity: 0.65;
            cursor: wait;
            box-shadow: none;
        }
    `;
}

function escaparHtml(valor = '') {
    return String(valor)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

export function abrirModalCandidatar({ onFechar } = {}) {
    aplicarEstiloModalCandidatura();

    document.querySelectorAll('.modal-overlay').forEach((el) => el.remove());

    const conteudoDiv = document.createElement('div');
    conteudoDiv.className = 'ct-modal-candidatar-box';
    conteudoDiv.innerHTML = `
        <button type="button" id="modalBtnEntrar" class="ct-modal-candidatar-opcao ct-modal-candidatar-opcao--primaria">
            <span class="ct-modal-candidatar-icone" aria-hidden="true">→</span>
            <span class="ct-modal-candidatar-texto">
                <span class="ct-modal-candidatar-titulo">Sim, já tenho conta</span>
                <span class="ct-modal-candidatar-desc">Entrar e enviar candidatura com meu perfil ou currículo.</span>
            </span>
        </button>

        <button type="button" id="modalBtnCadastro" class="ct-modal-candidatar-opcao ct-modal-candidatar-opcao--secundaria">
            <span class="ct-modal-candidatar-icone" aria-hidden="true">+</span>
            <span class="ct-modal-candidatar-texto">
                <span class="ct-modal-candidatar-titulo">Não, quero me cadastrar</span>
                <span class="ct-modal-candidatar-desc">Criar conta gratuita na Conecta Talent em poucos passos.</span>
            </span>
        </button>

        <p class="ct-modal-candidatar-rodape-nota">Seus dados ficam salvos para próximas candidaturas.</p>
    `;

    let encerrado = false;
    let modalElemento = null;

    const fecharModal = () => {
        if (encerrado) return;
        encerrado = true;
        document.removeEventListener('keydown', aoPressionarEsc);
        modalElemento?.remove();
        onFechar?.();
    };

    const aoPressionarEsc = (event) => {
        if (event.key === 'Escape') {
            fecharModal();
        }
    };

    modalElemento = criarModal({
        titulo: 'Quase lá!',
        subtitulo: 'Para se candidatar a esta vaga, você já possui uma conta na Conecta Talent?',
        conteudoHTML: conteudoDiv,
        aoFechar: fecharModal
    });

    modalElemento.classList.add('ct-modal-candidatar-overlay');

    modalElemento.addEventListener('click', (event) => {
        if (event.target === modalElemento) {
            fecharModal();
        }
    });

    const btnEntrar = modalElemento.querySelector('#modalBtnEntrar');
    const btnCadastro = modalElemento.querySelector('#modalBtnCadastro');

    btnEntrar?.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        fecharModal();
        window.location.hash = '#login';
    });

    btnCadastro?.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        fecharModal();
        window.location.hash = '#tipo-cadastro';
    });

    document.addEventListener('keydown', aoPressionarEsc);
    document.body.appendChild(modalElemento);
    btnEntrar?.focus();
}

export function abrirModalEnviarCandidatura(vaga, curriculos = [], { onSucesso, onFechar } = {}) {
    aplicarEstiloModalCandidatura();

    document.querySelectorAll('.modal-overlay').forEach((el) => el.remove());

    const lista = Array.isArray(curriculos) ? curriculos.filter(Boolean) : [];
    const padrao = lista.find((c) => c?.padrao === true) || lista[0] || null;

    const opcoesHtml = lista.length
        ? lista.map((curr, idx) => {
            const id = String(curr.id_curriculo ?? curr.id ?? idx);
            const titulo = curr.nome_curriculo || curr.titulo || curr.nome_arquivo || 'Currículo';
            const area = curr.tipo === 'Outros' && curr.tipo_outro
                ? `Outros: ${curr.tipo_outro}`
                : curr.tipo || '';
            const sufixo = [area, curr.padrao ? 'Padrão' : ''].filter(Boolean).join(' · ');
            const selected = curr === padrao ? 'selected' : '';
            return `<option value="${escaparHtml(id)}" ${selected}>${escaparHtml(sufixo ? `${titulo} — ${sufixo}` : titulo)}</option>`;
        }).join('')
        : '<option value="">Nenhum currículo encontrado</option>';

    const form = document.createElement('form');
    form.className = 'ct-form-candidatura';
    form.noValidate = true;
    form.innerHTML = `
        <div class="ct-form-candidatura__grupo">
            <div class="ct-form-candidatura__label-row">
                <label for="ctSelectCurriculo" class="ct-form-candidatura__label">Currículo</label>
                <span class="ct-form-candidatura__tag ct-form-candidatura__tag--obrigatorio">Obrigatório</span>
            </div>
            <select id="ctSelectCurriculo" class="ct-form-candidatura__campo" ${lista.length ? '' : 'disabled'}>
                ${opcoesHtml}
            </select>
        </div>

        <div class="ct-form-candidatura__grupo">
            <div class="ct-form-candidatura__label-row">
                <label for="ctInputDisponibilidade" class="ct-form-candidatura__label">Disponibilidade</label>
                <span class="ct-form-candidatura__tag ct-form-candidatura__tag--obrigatorio">Obrigatório</span>
            </div>
            <input
                id="ctInputDisponibilidade"
                type="text"
                maxlength="50"
                class="ct-form-candidatura__campo"
                placeholder="Ex.: Imediata, 15 dias ou a combinar"
            />
        </div>

        <div class="ct-form-candidatura__grupo">
            <div class="ct-form-candidatura__label-row">
                <label for="ctInputPretensao" class="ct-form-candidatura__label">Pretensão salarial</label>
                <span class="ct-form-candidatura__tag">Opcional</span>
            </div>
            <input
                id="ctInputPretensao"
                type="number"
                min="0"
                step="0.01"
                class="ct-form-candidatura__campo"
                placeholder="Ex.: 4500.00"
            />
            <span class="ct-form-candidatura__dica">Informe apenas números (ex.: 4500.00) ou deixe em branco.</span>
        </div>

        <div id="ctErroCandidatura" class="ct-form-candidatura__erro" style="display:none;" role="alert"></div>

        <button type="submit" id="ctBtnEnviarCandidatura" class="ct-form-candidatura__submit">
            Enviar candidatura
        </button>
    `;

    let encerrado = false;
    let enviando = false;
    let modalElemento = null;

    const fecharModal = () => {
        if (encerrado || enviando) return;
        encerrado = true;
        document.removeEventListener('keydown', aoPressionarEsc);
        modalElemento?.remove();
        onFechar?.();
    };

    const aoPressionarEsc = (event) => {
        if (event.key === 'Escape') fecharModal();
    };

    modalElemento = criarModal({
        titulo: 'Enviar candidatura',
        subtitulo: 'Selecione um currículo cadastrado para se candidatar a esta vaga.',
        conteudoHTML: form,
        aoFechar: fecharModal
    });

    modalElemento.classList.add('ct-modal-candidatar-overlay');

    modalElemento.addEventListener('click', (event) => {
        if (event.target === modalElemento) fecharModal();
    });

    const selectEl = form.querySelector('#ctSelectCurriculo');
    const dispEl = form.querySelector('#ctInputDisponibilidade');
    const pretEl = form.querySelector('#ctInputPretensao');
    const erroEl = form.querySelector('#ctErroCandidatura');
    const btnSubmit = form.querySelector('#ctBtnEnviarCandidatura');

    const mostrarErro = (msg, foco = null) => {
        if (!erroEl) return;
        erroEl.textContent = msg;
        erroEl.style.display = 'block';
        foco?.focus();
    };

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (enviando) return;

        if (erroEl) {
            erroEl.textContent = '';
            erroEl.style.display = 'none';
        }

        const idCurriculo = Number(selectEl?.value);
        const idVaga = Number(vaga?.id ?? vaga?.id_vaga);
        const disponibilidade = String(dispEl?.value || '').trim();
        const pretRaw = String(pretEl?.value ?? '').trim();

        if (!idVaga || !idCurriculo) {
            mostrarErro('Selecione um currículo válido antes de enviar.', selectEl);
            return;
        }
        if (!disponibilidade) {
            mostrarErro('Informe sua disponibilidade antes de enviar.', dispEl);
            return;
        }

        const pretensaoSalarial = pretRaw === '' ? null : Number(pretRaw);
        if (pretensaoSalarial !== null && (!Number.isFinite(pretensaoSalarial) || pretensaoSalarial < 0)) {
            mostrarErro('Informe uma pretensão salarial válida.', pretEl);
            return;
        }

        enviando = true;
        btnSubmit.disabled = true;
        const textoOriginal = btnSubmit.textContent;
        btnSubmit.textContent = 'Enviando...';

        try {
            await api('/api/candidatos/candidaturas', {
                method: 'POST',
                body: JSON.stringify({
                    id_vaga: idVaga,
                    id_curriculo: idCurriculo,
                    disponibilidade,
                    pretensao_salarial: pretensaoSalarial
                })
            });

            enviando = false;
            encerrado = true;
            document.removeEventListener('keydown', aoPressionarEsc);
            modalElemento?.remove();

            mostrarMensagem(`Candidatura enviada para "${vaga?.titulo || 'a vaga'}".`);
            onSucesso?.({
                id_vaga: idVaga,
                id_curriculo: idCurriculo,
                disponibilidade,
                pretensao_salarial: pretensaoSalarial
            });
        } catch (err) {
            mostrarErro(err?.message || 'Não foi possível enviar sua candidatura.');
            enviando = false;
            btnSubmit.disabled = false;
            btnSubmit.textContent = textoOriginal;
        }
    });

    document.addEventListener('keydown', aoPressionarEsc);
    document.body.appendChild(modalElemento);
    dispEl?.focus();
}