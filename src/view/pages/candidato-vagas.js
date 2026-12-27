import { api } from '../utils/api.js';
import { mostrarMensagem } from '../utils/modais.js';
import { nomeUsuario } from '../utils/painelDados.js';
import { criarSidebar } from '../components/sidebar.js';
import { criarBarraBusca } from '../components/barra-busca.js';
import { criarFiltrosVagas } from '../components/filtros-vaga.js';
import { criarListaVagas } from '../components/lista-vagas.js';
import {
    carregarPerfilCandidatoSalvo,
    validarCadastroManualCandidato
} from './meus-dados-candidato.js';

const STORAGE_KEY_PERFIL_CANDIDATO = 'conecta_talent_perfil_candidato_v1';
const STORAGE_KEY_CANDIDATURAS = 'conecta_talent_minhas_candidaturas_v1';
const STATUS_ENCERRADOS_CANDIDATURA = new Set(['desistência', 'desistencia', 'cancelada', 'cancelado', 'recusada']);

const idsVagasFavoritasEmMemoria = new Set();
const candidaturasAtivasEmMemoria = new Map(); // id_vaga -> { status, dataEnvio }

const ID_ESTILO_CANDIDATO_VAGAS = 'ct-estilo-candidato-vagas-v9';
const ID_ESTILO_MODAL_DETALHES_VAGA = 'ct-estilo-modal-detalhes-vaga-v10';
const STORAGE_KEY_PENDENCIA_CANDIDATURA = 'ct_pendencia_cadastro_manual';

function normalizarIdVaga(vagaOrId) {
    if (vagaOrId && typeof vagaOrId === 'object') {
        return Number(vagaOrId.id ?? vagaOrId.id_vaga ?? vagaOrId.vagaId ?? vagaOrId.idVaga ?? 0);
    }
    return Number(vagaOrId || 0);
}

function statusEncerrado(status = '') {
    return STATUS_ENCERRADOS_CANDIDATURA.has(String(status).trim().toLowerCase());
}

function hidratarCandidaturasDoStorage() {
    try {
        const bruto = localStorage.getItem(STORAGE_KEY_CANDIDATURAS);
        if (!bruto) return;
        const lista = JSON.parse(bruto);
        if (!Array.isArray(lista)) return;

        for (const item of lista) {
            const idVaga = Number(item?.id_vaga ?? item?.vagaId ?? item?.vaga?.id_vaga ?? item?.vaga?.id ?? 0);
            const status = item?.status_candidatura ?? item?.status ?? 'Enviada';
            if (idVaga && !statusEncerrado(status) && !candidaturasAtivasEmMemoria.has(idVaga)) {
                candidaturasAtivasEmMemoria.set(idVaga, {
                    status,
                    dataEnvio: item?.dataEnvio || item?.data_candidatura || ''
                });
            }
        }
    } catch (_) {
        // Ignora falhas de storage
    }
}

async function carregarCandidaturasAtivasDaApi() {
    try {
        const resposta = await api('/api/candidatos/candidaturas');
        const lista = Array.isArray(resposta)
            ? resposta
            : Array.isArray(resposta?.candidaturas)
                ? resposta.candidaturas
                : Array.isArray(resposta?.data)
                    ? resposta.data
                    : [];

        definirCandidaturasEnviadas(lista);
        window.dispatchEvent(new CustomEvent('candidaturasAtualizadas'));
    } catch (_) {
        // Mantém o estado já hidratado em memória/localStorage se a requisição falhar
    }
}

hidratarCandidaturasDoStorage();

export function definirCandidaturasEnviadas(registros = []) {
    candidaturasAtivasEmMemoria.clear();
    if (!Array.isArray(registros)) return;

    for (const c of registros) {
        const idVaga = Number(c?.id_vaga ?? c?.vaga?.id_vaga ?? c?.idVaga ?? 0);
        const status = c?.status_candidatura ?? c?.status ?? 'Enviada';
        if (idVaga && !statusEncerrado(status)) {
            candidaturasAtivasEmMemoria.set(idVaga, {
                status,
                dataEnvio: c?.data_candidatura || c?.dataEnvio || ''
            });
        }
    }
}

export function obterCandidaturaExistente(vagaOrId) {
    const idVaga = normalizarIdVaga(vagaOrId);
    if (!idVaga) return null;
    return candidaturasAtivasEmMemoria.get(idVaga) || null;
}

export function isVagaCandidatada(vagaOrId) {
    return Boolean(obterCandidaturaExistente(vagaOrId));
}

export function registrarCandidaturaEnviada(vagaOrId, info = {}) {
    const idVaga = normalizarIdVaga(vagaOrId);
    if (!idVaga) return;
    candidaturasAtivasEmMemoria.set(idVaga, {
        status: info.status || 'Enviada',
        dataEnvio: info.dataEnvio || new Date().toLocaleDateString('pt-BR')
    });
    window.dispatchEvent(
        new CustomEvent('candidaturasAtualizadas', {
            detail: { vagaId: idVaga, ...candidaturasAtivasEmMemoria.get(idVaga) }
        })
    );
}

function montarMensagemJaCandidatado(vaga, info) {
    const titulo = vaga?.titulo || 'esta vaga';
    const detalhes = [
        info?.status ? `Status: ${info.status}` : '',
        info?.dataEnvio ? `Enviada em: ${info.dataEnvio}` : ''
    ].filter(Boolean).join(' · ');

    return detalhes
        ? `Você já se candidatou para "${titulo}" (${detalhes}). Acompanhe o andamento em Minhas candidaturas.`
        : `Você já se candidatou para "${titulo}". Acompanhe o andamento em Minhas candidaturas.`;
}

function aplicarEstiloPadronizado() {
    let style = document.getElementById(ID_ESTILO_CANDIDATO_VAGAS);
    if (!style) {
        style = document.createElement('style');
        style.id = ID_ESTILO_CANDIDATO_VAGAS;
        document.head.appendChild(style);
    }

    style.textContent = `
        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper {
            --cv-campo-altura: 38px;
            display: flex;
            min-height: 100vh;
            background-color: #f8fafc !important;
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
            color: #1e293b !important;
        }

        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .conteudo-principal {
            flex: 1;
            min-width: 0;
            padding: 32px 40px !important;
            background-color: #f8fafc !important;
        }

        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .cabecalho-pagina-flex {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 16px;
            margin-bottom: 24px !important;
        }

        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .titulo-pagina {
            margin: 0 !important;
            font-size: 28px !important;
            line-height: 1.2 !important;
            font-weight: 700 !important;
            color: #0f172a !important;
        }

        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .subtitulo-pagina {
            margin: 6px 0 0 !important;
            font-size: 14px !important;
            color: #64748b !important;
        }

        /* Barra de busca: campos na mesma altura compacta do botão */
        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-barra-linha-unica {
            margin-bottom: 14px;
            width: 100%;
        }

        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-barra-linha-unica > div,
        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-barra-linha-unica form {
            display: grid !important;
            grid-template-columns: minmax(220px, 1.35fr) minmax(180px, 1fr) auto !important;
            width: 100% !important;
            gap: 10px !important;
            align-items: center !important;
            background: transparent !important;
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
            margin: 0 !important;
        }

        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-barra-linha-unica > div > div,
        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-barra-linha-unica form > div {
            min-width: 0 !important;
            height: var(--cv-campo-altura) !important;
            min-height: var(--cv-campo-altura) !important;
            max-height: var(--cv-campo-altura) !important;
            display: flex !important;
            align-items: center !important;
            padding: 0 12px !important;
            margin: 0 !important;
            background: #ffffff !important;
            border: 1px solid #cbd5e1 !important;
            border-radius: 8px !important;
            box-shadow: none !important;
            overflow: hidden !important;
        }

        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-barra-linha-unica svg,
        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-barra-linha-unica label,
        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-barra-linha-unica small {
            display: none !important;
        }

        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-barra-linha-unica > div > div > div:not(:has(input)),
        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-barra-linha-unica form > div > div:not(:has(input)) {
            display: none !important;
        }

        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-barra-linha-unica > div > div > div:has(input),
        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-barra-linha-unica form > div > div:has(input) {
            width: 100% !important;
            height: var(--cv-campo-altura) !important;
            min-height: var(--cv-campo-altura) !important;
            max-height: var(--cv-campo-altura) !important;
            display: flex !important;
            align-items: center !important;
            gap: 0 !important;
            padding: 0 !important;
            margin: 0 !important;
            border: none !important;
            background: transparent !important;
        }

        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-barra-linha-unica input {
            width: 100% !important;
            min-width: 0 !important;
            height: var(--cv-campo-altura) !important;
            min-height: var(--cv-campo-altura) !important;
            max-height: var(--cv-campo-altura) !important;
            line-height: var(--cv-campo-altura) !important;
            border: none !important;
            outline: none !important;
            background: transparent !important;
            font-size: 13.5px !important;
            color: #0f172a !important;
            padding: 0 !important;
            margin: 0 !important;
            box-shadow: none !important;
        }

        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-barra-linha-unica input::placeholder {
            color: #94a3b8 !important;
        }

        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-barra-linha-unica button {
            height: var(--cv-campo-altura) !important;
            min-height: var(--cv-campo-altura) !important;
            max-height: var(--cv-campo-altura) !important;
            padding: 0 18px !important;
            margin: 0 !important;
            border-radius: 8px !important;
            border: 1px solid #1d4ed8 !important;
            background: #1d4ed8 !important;
            color: #ffffff !important;
            font-size: 13.5px !important;
            font-weight: 600 !important;
            line-height: 1 !important;
            white-space: nowrap;
            cursor: pointer;
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            gap: 8px !important;
        }

        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-barra-linha-unica button svg {
            display: inline-block !important;
            width: 15px !important;
            height: 15px !important;
        }

        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-barra-linha-unica button:hover {
            background: #1e40af !important;
        }

        /* Filtros + Lista lado a lado mais próximos do topo */
        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-card-tabela-vagas {
            display: flex !important;
            align-items: flex-start !important;
            gap: 18px !important;
            margin-top: 0 !important;
            background: transparent !important;
            border: none !important;
            box-shadow: none !important;
            overflow: visible !important;
        }

        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-coluna-filtros {
            flex: 0 0 280px !important;
            width: 280px !important;
            padding: 18px 20px !important;
            background: #ffffff !important;
            border: 1px solid #e2e8f0 !important;
            border-radius: 12px !important;
            box-shadow: 0 8px 24px rgba(15, 23, 42, 0.05) !important;
        }

        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-coluna-filtros > * {
            width: 100% !important;
            min-width: 0 !important;
            background: transparent !important;
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
        }

        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-coluna-lista {
            flex: 1 1 auto !important;
            min-width: 0 !important;
            padding: 18px 24px !important;
            background: #ffffff !important;
            border: 1px solid #e2e8f0 !important;
            border-radius: 12px !important;
            box-shadow: 0 8px 24px rgba(15, 23, 42, 0.05) !important;
        }

        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-coluna-lista select {
            height: 36px;
            padding: 0 10px;
            border: 1px solid #cbd5e1;
            border-radius: 8px;
            background: #ffffff;
            color: #0f172a;
            font-size: 13px;
        }

        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-coluna-lista article,
        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-coluna-lista .card-vaga,
        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-coluna-lista .vaga-card {
            background: #ffffff !important;
            border: 1px solid #e2e8f0 !important;
            border-radius: 10px !important;
            box-shadow: none !important;
            padding: 18px 20px !important;
            margin-bottom: 12px;
        }

        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-coluna-lista .btn-detalhes {
            height: 36px;
            padding: 0 14px;
            border-radius: 8px;
            border: 1px solid #cbd5e1;
            background: #ffffff;
            color: #1d4ed8;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
        }

        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-coluna-lista .btn-candidatar,
        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-coluna-lista .btn-primario {
            height: 36px;
            padding: 0 16px;
            border-radius: 8px;
            border: 1px solid #1d4ed8;
            background: #1d4ed8;
            color: #ffffff;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
        }

        .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-coluna-lista .ct-btn-ja-candidatado {
            background: #dcfce7 !important;
            border-color: #86efac !important;
            color: #166534 !important;
            cursor: not-allowed !important;
            opacity: 0.96;
        }

        @media (max-width: 960px) {
            .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .conteudo-principal {
                padding: 20px 16px 24px !important;
            }

            .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-barra-linha-unica > div,
            .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-barra-linha-unica form {
                grid-template-columns: 1fr !important;
            }

            .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-card-tabela-vagas {
                flex-direction: column !important;
            }

            .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-coluna-filtros,
            .pagina-layout-dashboard.pagina-candidato-vagas-wrapper .ct-coluna-lista {
                width: 100% !important;
                flex: 1 1 auto !important;
            }
        }
    `;
}

function aplicarEstiloModalDetalhesVaga() {
    let style = document.getElementById(ID_ESTILO_MODAL_DETALHES_VAGA);
    if (!style) {
        style = document.createElement('style');
        style.id = ID_ESTILO_MODAL_DETALHES_VAGA;
        document.head.appendChild(style);
    }

    style.textContent = `
        .ct-modal-vaga-backdrop {
            position: fixed;
            inset: 0;
            z-index: 9999;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 24px;
            background: rgba(15, 23, 42, 0.5);
            backdrop-filter: blur(4px);
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        .ct-modal-vaga-dialog {
            width: 100%;
            max-width: 680px;
            max-height: 92vh;
            display: flex;
            flex-direction: column;
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 16px;
            box-shadow: 0 24px 60px rgba(15, 23, 42, 0.22);
            overflow: hidden;
        }

        .ct-modal-vaga-dialog--escolha {
            max-width: 500px;
        }

        .ct-modal-vaga-header {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 14px;
            padding: 18px 24px 14px;
            border-bottom: 1px solid #e2e8f0;
        }

        .ct-modal-vaga-identidade {
            display: flex;
            align-items: center;
            gap: 14px;
            min-width: 0;
        }

        .ct-modal-vaga-avatar {
            flex: 0 0 46px;
            width: 46px;
            height: 46px;
            border-radius: 12px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            background: #eff6ff;
            border: 1px solid #bfdbfe;
            color: #1d4ed8;
            font-weight: 700;
            font-size: 14px;
            letter-spacing: 0.03em;
        }

        .ct-modal-vaga-titulo {
            margin: 0;
            font-size: 20px;
            line-height: 1.25;
            font-weight: 700;
            color: #0f172a;
        }

        .ct-modal-vaga-empresa {
            margin: 4px 0 0;
            font-size: 13.5px;
            color: #64748b;
            font-weight: 500;
        }

        .ct-modal-vaga-fechar {
            flex: 0 0 34px;
            width: 34px;
            height: 34px;
            border: 1px solid transparent;
            border-radius: 8px;
            background: transparent;
            color: #64748b;
            font-size: 22px;
            line-height: 1;
            cursor: pointer;
        }

        .ct-modal-vaga-fechar:hover {
            background: #f1f5f9;
            color: #0f172a;
        }

        .ct-modal-vaga-body {
            padding: 12px 24px 16px;
            overflow-y: auto;
            color: #1e293b;
        }

        .ct-modal-vaga-meta {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            margin-bottom: 18px;
        }

        .ct-modal-vaga-pill {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 5px 11px;
            border-radius: 999px;
            font-size: 12.5px;
            font-weight: 600;
            background: #eff6ff;
            border: 1px solid #dbeafe;
            color: #1e40af;
        }

        .ct-modal-vaga-pill--destaque {
            background: #f0fdf4;
            border-color: #bbf7d0;
            color: #166534;
        }

        .ct-modal-vaga-secao {
            padding: 14px 0;
            border-bottom: 1px solid #f1f5f9;
        }

        .ct-modal-vaga-secao:last-child {
            border-bottom: none;
            padding-bottom: 4px;
        }

        .ct-modal-vaga-secao-titulo {
            margin: 0 0 8px;
            font-size: 14px;
            font-weight: 700;
            color: #0f172a;
        }

        .ct-modal-vaga-texto {
            margin: 0;
            font-size: 13.5px;
            line-height: 1.55;
            color: #334155;
            white-space: pre-line;
        }

        .ct-modal-vaga-texto--compacto {
            margin: 0;
            font-size: 13px;
            line-height: 1.4;
            color: #475569;
        }

        .ct-modal-vaga-lista {
            margin: 0;
            padding-left: 18px;
            font-size: 13.5px;
            line-height: 1.6;
            color: #334155;
        }

        .ct-modal-vaga-lista li + li {
            margin-top: 4px;
        }

        .ct-modal-vaga-etapas {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 8px;
            margin-top: 4px;
        }

        .ct-modal-vaga-etapa {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 6px 12px;
            border-radius: 8px;
            background: #f8fafc;
            border: 1px solid #cbd5e1;
            font-size: 12.5px;
            font-weight: 600;
            color: #0f172a;
        }

        .ct-modal-vaga-etapa-num {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 18px;
            height: 18px;
            border-radius: 999px;
            background: #1d4ed8;
            color: #ffffff;
            font-size: 11px;
            font-weight: 700;
        }

        .ct-modal-vaga-campo-troca {
            margin-top: 10px;
            display: flex;
            flex-direction: column;
            gap: 5px;
        }

        .ct-modal-vaga-campo-label {
            font-size: 13px;
            font-weight: 600;
            color: #1e293b;
        }

        .ct-modal-vaga-select {
            width: 100%;
            height: 40px;
            padding: 0 13px;
            border-radius: 10px;
            border: 1.5px solid #cbd5e1;
            background-color: #f8fafc;
            color: #0f172a;
            font-family: inherit;
            font-size: 13.5px;
            box-sizing: border-box;
            outline: none;
            transition: border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;
        }

        select.ct-modal-vaga-select {
            padding-right: 36px;
            cursor: pointer;
            appearance: none;
            -webkit-appearance: none;
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23475569' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
            background-repeat: no-repeat;
            background-position: right 12px center;
            background-size: 16px;
        }

        .ct-modal-vaga-select:hover {
            border-color: #94a3b8;
            background-color: #ffffff;
        }

        .ct-modal-vaga-select:focus {
            border-color: #1d4ed8;
            background-color: #ffffff;
            box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.14);
        }

        .ct-modal-vaga-resumo-card {
            margin-top: 10px;
            padding: 10px 14px;
            border-radius: 12px;
            border: 1.5px solid #cbd5e1;
            background: #f8fafc;
            font-size: 13px;
            color: #0f172a;
        }

        .ct-modal-vaga-resumo-card strong {
            color: #0f172a;
        }

        .ct-modal-vaga-resumo-meta {
            margin-top: 4px;
            font-size: 12.5px;
            color: #64748b;
        }

        .ct-modal-vaga-badge {
            display: inline-flex;
            align-items: center;
            margin-left: 8px;
            padding: 2px 8px;
            border-radius: 999px;
            font-size: 11px;
            font-weight: 700;
            background: #dcfce7;
            color: #166534;
        }

        .ct-modal-vaga-alerta-erro {
            margin-top: 12px;
            padding: 10px 12px;
            border-radius: 10px;
            border: 1px solid #fecaca;
            background: #fef2f2;
            color: #b91c1c;
            font-size: 13px;
            font-weight: 500;
            line-height: 1.45;
        }

        .ct-modal-vaga-alerta-info {
            padding: 12px 14px;
            border-radius: 12px;
            border: 1px solid #86efac;
            background: #f0fdf4;
            color: #166534;
            font-size: 13.5px;
            line-height: 1.5;
        }

        .ct-modal-vaga-footer {
            display: flex;
            align-items: center;
            justify-content: flex-end;
            gap: 10px;
            padding: 14px 24px;
            border-top: 1px solid #e2e8f0;
            background: #f8fafc;
        }

        .ct-modal-vaga-btn-secundario {
            height: 40px;
            padding: 0 16px;
            border-radius: 10px;
            border: 1px solid #cbd5e1;
            background: #ffffff;
            color: #334155;
            font-size: 13.5px;
            font-weight: 600;
            cursor: pointer;
            transition: background-color 0.15s ease, border-color 0.15s ease;
        }

        .ct-modal-vaga-btn-secundario:hover:not(:disabled) {
            background: #f1f5f9;
            border-color: #94a3b8;
        }

        .ct-modal-vaga-btn-secundario:disabled {
            opacity: 0.65;
            cursor: wait;
        }

        .ct-modal-vaga-btn-secundario.ct-btn-ja-candidatado {
            background: #dcfce7;
            border-color: #86efac;
            color: #166534;
        }

        .ct-modal-vaga-btn-primario {
            height: 40px;
            padding: 0 18px;
            border-radius: 10px;
            border: 1px solid #1d4ed8;
            background: #1d4ed8;
            color: #ffffff;
            font-size: 13.5px;
            font-weight: 600;
            cursor: pointer;
            box-shadow: 0 6px 16px rgba(29, 78, 216, 0.2);
            transition: background-color 0.15s ease, border-color 0.15s ease;
        }

        .ct-modal-vaga-btn-primario:hover:not(:disabled) {
            background: #1e40af;
            border-color: #1e40af;
        }

        .ct-modal-vaga-btn-primario:disabled {
            opacity: 0.7;
            cursor: wait;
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

function formatarDataBR(valor) {
    if (!valor) return '';
    const str = String(valor).trim();
    const matchIso = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (matchIso) {
        return `${matchIso[3]}/${matchIso[2]}/${matchIso[1]}`;
    }
    const data = new Date(str);
    return Number.isFinite(data.getTime()) ? data.toLocaleDateString('pt-BR') : str;
}

function formatarBytes(bytes) {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n <= 0) return '';
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1).replace('.', ',')} KB`;
    return `${(n / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
}

function formatarRemuneracao(valor) {
    if (valor === null || valor === undefined || valor === '') return '';
    if (typeof valor === 'string' && valor.includes('R$')) return valor;
    const limpo = typeof valor === 'string'
        ? Number(valor.replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, ''))
        : Number(valor);
    if (!Number.isFinite(limpo) || limpo <= 0) return '';
    return limpo.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function normalizarLista(valor) {
    if (Array.isArray(valor)) {
        return valor
            .map(item => (typeof item === 'string' ? item : item?.descricao || item?.texto || item?.nome || ''))
            .map(item => String(item).trim())
            .filter(Boolean);
    }
    if (!valor) return [];
    return String(valor)
        .split(/\r?\n|;|•/g)
        .map(item => item.replace(/^[-*\d.)\s]+/, '').trim())
        .filter(Boolean);
}

function extrairBlocoPorRotulo(texto = '', rotulos = []) {
    if (!texto) return '';
    const raw = String(texto);
    for (const rotulo of rotulos) {
        const regex = new RegExp(
            `(?:^|\\n)\\s*${rotulo}\\s*:?\\s*([\\s\\S]*?)(?=\\n\\s*(?:Descri[çc][ãa]o(?: da vaga)?|Principais responsabilidades|Responsabilidades|Requisitos(?: obrigat[óo]rios)?|Diferenciais(?:\\/Benef[íi]cios)?|Diferenciais|Benef[íi]cios|Processo seletivo)\\s*:?|$)`,
            'i'
        );
        const match = raw.match(regex);
        if (match && match[1]?.trim()) {
            return match[1].trim();
        }
    }
    return '';
}

function extrairEtapasProcesso(vaga) {
    const bruto = vaga.etapasProcesso || vaga.processoSeletivo || vaga.etapas || [];
    const itens = Array.isArray(bruto)
        ? bruto.map(e => (typeof e === 'string' ? e : e?.nome_etapa || e?.nome || e?.titulo || e?.etapa || ''))
        : normalizarLista(bruto);

    const etapasLimpas = itens
        .map(etapa => etapa.replace(/^\d+[\s.)-]+/, '').replace(/\(obrigat[óo]ria\)/gi, '').trim())
        .filter(etapa => etapa && !etapa.includes('?') && etapa.length <= 48);

    if (etapasLimpas.length > 0) return etapasLimpas;
    return ['Inscrição', 'Triagem', 'Teste', 'Entrevista', 'Contratação'];
}

function iniciaisEmpresa(nome = '') {
    const partes = String(nome).trim().split(/\s+/).filter(Boolean);
    if (partes.length === 0) return 'CT';
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return (partes[0][0] + partes[1][0]).toUpperCase();
}

function navegarParaRota(rota, hash) {
    if (window.location.hash !== hash) {
        window.location.hash = hash;
    }
    window.dispatchEvent(
        new CustomEvent('navegarRota', {
            detail: { rota, hash }
        })
    );
}

function irParaMeusDadosCandidato(validacao = null) {
    try {
        const estadoSalvo = carregarPerfilCandidatoSalvo();
        const etapaAlvo = Number(validacao?.primeiraEtapaPendente || 1);
        estadoSalvo.etapaAtual = etapaAlvo;
        window.perfilCandidatoState = estadoSalvo;
        localStorage.setItem(STORAGE_KEY_PERFIL_CANDIDATO, JSON.stringify(estadoSalvo));

        const pendencias = Array.isArray(validacao?.pendenciasPorEtapa)
            ? validacao.pendenciasPorEtapa
            : [];
        const resumoPendencias = pendencias
            .map(p => `${p.titulo} (${p.campos.join(', ')})`)
            .join(' | ');

        sessionStorage.setItem(
            STORAGE_KEY_PENDENCIA_CANDIDATURA,
            JSON.stringify({
                etapa: etapaAlvo,
                mensagem: resumoPendencias
                    ? `Cadastro manual incompleto (${validacao.percentualPreenchimento}%). Preencha: ${resumoPendencias}`
                    : 'Complete todas as etapas do seu cadastro manual antes de se candidatar.'
            })
        );
    } catch (_) {
        // Ignora falhas de storage
    }

    navegarParaRota('meus-dados-candidato', '#meus-dados-candidato');
}

function extrairListaCurriculos(resposta) {
    const bruto = Array.isArray(resposta)
        ? resposta
        : Array.isArray(resposta?.curriculos)
            ? resposta.curriculos
            : Array.isArray(resposta?.data)
                ? resposta.data
                : (resposta?.curriculo || resposta?.data || resposta);

    if (!bruto) return [];
    if (Array.isArray(bruto)) {
        return bruto.filter(c => c && (c.id_curriculo || c.id || c.caminho_arquivo || c.nome_arquivo));
    }
    if (typeof bruto === 'object' && (bruto.id_curriculo || bruto.id || bruto.caminho_arquivo || bruto.nome_arquivo)) {
        return [bruto];
    }
    return [];
}

function selecionarCurriculoPrincipal(resposta) {
    const lista = extrairListaCurriculos(resposta);
    if (lista.length === 0) return null;
    return lista.find(c => c?.padrao === true) || lista[0];
}

async function buscarCurriculosCandidato() {
    try {
        const resposta = await api('/api/candidatos/curriculos');
        return extrairListaCurriculos(resposta);
    } catch {
        try {
            const legado = await api('/api/candidatos/curriculo');
            return extrairListaCurriculos(legado);
        } catch {
            return [];
        }
    }
}

async function buscarPerfilCandidato() {
    try {
        const resposta = await api('/api/candidatos/perfil');
        return resposta?.perfil || resposta?.candidato || resposta?.data || resposta || null;
    } catch {
        return null;
    }
}

function mesclarPerfilCandidato(perfilApi) {
    const perfilLocal = carregarPerfilCandidatoSalvo();
    const apiData = perfilApi || {};
    const dpLocal = perfilLocal?.dadosPessoais || {};

    return {
        ...perfilLocal,
        ...apiData,
        dadosPessoais: {
            ...dpLocal,
            nome: dpLocal.nome || apiData.nome || '',
            nascimento: dpLocal.nascimento || apiData.data_nascimento || apiData.nascimento || '',
            cpf: dpLocal.cpf || apiData.cpf || '',
            email: dpLocal.email || apiData.email || '',
            celular: dpLocal.celular || apiData.celular || apiData.telefone || '',
            linkedin: dpLocal.linkedin || apiData.linkedin || '',
            portfolio: dpLocal.portfolio || apiData.url_portfolio || apiData.portfolio || ''
        },
        diversidade: {
            ...(perfilLocal?.diversidade || {}),
            ...(apiData.diversidade || {})
        }
    };
}

function obterRotuloAreaCurriculo(curr) {
    if (!curr) return '';
    return curr.tipo === 'Outros' && curr.tipo_outro
        ? `Outros: ${curr.tipo_outro}`
        : curr.tipo || '';
}

function montarResumoCurriculoHtml(curr) {
    const titulo = curr?.nome_curriculo || curr?.titulo || curr?.nome_arquivo || 'Currículo cadastrado';
    const nomeArquivo = curr?.nome_arquivo || '';
    const rotuloArea = obterRotuloAreaCurriculo(curr);
    const atualizadoEm = formatarDataBR(curr?.data_atualizacao || curr?.data_criacao);
    const tamanhoFmt = formatarBytes(curr?.tamanho_bytes);
    const meta = [
        rotuloArea,
        nomeArquivo && nomeArquivo !== titulo ? nomeArquivo : '',
        tamanhoFmt,
        atualizadoEm ? `Atualizado em ${atualizadoEm}` : ''
    ].filter(Boolean).join(' · ');

    return `
        <div>
            📄 <strong>${escaparHtml(titulo)}</strong>
            ${curr?.padrao ? '<span class="ct-modal-vaga-badge">Padrão</span>' : ''}
        </div>
        ${meta ? `<div class="ct-modal-vaga-resumo-meta">${escaparHtml(meta)}</div>` : ''}
        ${curr?.resumo_profissional ? `<div class="ct-modal-vaga-resumo-meta" style="margin-top:8px;">${escaparHtml(curr.resumo_profissional)}</div>` : ''}
    `;
}

export function abrirModalStatusCurriculo(vaga, curriculoOuLista, { onConfirmar, onIrParaCurriculo } = {}) {
    aplicarEstiloModalDetalhesVaga();
    document.querySelector('.ct-modal-validacao-backdrop')?.remove();

    const listaCurriculos = Array.isArray(curriculoOuLista)
        ? curriculoOuLista.filter(Boolean)
        : (curriculoOuLista ? [curriculoOuLista] : []);

    const curriculoInicial = selecionarCurriculoPrincipal(listaCurriculos);
    const temCurriculo = Boolean(
        curriculoInicial && (curriculoInicial.caminho_arquivo || curriculoInicial.nome_arquivo || curriculoInicial.id_curriculo || curriculoInicial.id)
    );
    const permiteTrocar = listaCurriculos.length > 1;
    let curriculoSelecionado = curriculoInicial;
    let enviando = false;

    const backdrop = document.createElement('div');
    backdrop.className = 'ct-modal-vaga-backdrop ct-modal-validacao-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    const opcoesSelectHtml = listaCurriculos.map((curr, idx) => {
        const idVal = String(curr.id_curriculo ?? curr.id ?? idx);
        const titulo = curr.nome_curriculo || curr.titulo || curr.nome_arquivo || 'Currículo';
        const area = obterRotuloAreaCurriculo(curr);
        const sufixo = [area, curr.padrao ? 'Padrão' : ''].filter(Boolean).join(' · ');
        const selected = curr === curriculoInicial ? 'selected' : '';
        return `<option value="${escaparHtml(idVal)}" ${selected}>${escaparHtml(sufixo ? `${titulo} (${sufixo})` : titulo)}</option>`;
    }).join('');

    backdrop.innerHTML = `
        <div class="ct-modal-vaga-dialog ct-modal-vaga-dialog--escolha">
            <div class="ct-modal-vaga-header">
                <div>
                    <h2 class="ct-modal-vaga-titulo">
                        ${temCurriculo ? 'Confirmar envio do currículo' : 'Nenhum currículo cadastrado'}
                    </h2>
                    <p class="ct-modal-vaga-empresa">${escaparHtml(vaga.titulo || 'Vaga')}</p>
                </div>
                <button type="button" class="ct-modal-vaga-fechar" aria-label="Fechar">&times;</button>
            </div>

            <div class="ct-modal-vaga-body">
                ${temCurriculo ? `
                    <p class="ct-modal-vaga-texto ct-modal-vaga-texto--compacto">
                        ${permiteTrocar
                            ? 'Seu cadastro está completo! Escolha qual currículo deseja enviar e informe sua disponibilidade e pretensão salarial:'
                            : 'Seu cadastro está completo! Confira o currículo abaixo e informe sua disponibilidade e pretensão salarial:'}
                    </p>
                    ${permiteTrocar ? `
                        <div class="ct-modal-vaga-campo-troca">
                            <label for="ct-select-curriculo-candidatura" class="ct-modal-vaga-campo-label">
                                Escolher currículo para esta vaga
                            </label>
                            <select id="ct-select-curriculo-candidatura" class="ct-modal-vaga-select">
                                ${opcoesSelectHtml}
                            </select>
                        </div>
                    ` : ''}
                    <div class="ct-modal-vaga-resumo-card" data-resumo-curriculo>
                        ${montarResumoCurriculoHtml(curriculoSelecionado)}
                    </div>
                    <div class="ct-modal-vaga-campo-troca">
                        <label for="ct-disponibilidade-candidatura" class="ct-modal-vaga-campo-label">
                            Disponibilidade *
                        </label>
                        <input
                            id="ct-disponibilidade-candidatura"
                            type="text"
                            maxlength="50"
                            class="ct-modal-vaga-select"
                            placeholder="Ex.: Imediata, 15 dias ou a combinar"
                        />
                    </div>
                    <div class="ct-modal-vaga-campo-troca">
                        <label for="ct-pretensao-candidatura" class="ct-modal-vaga-campo-label">
                            Pretensão salarial (opcional)
                        </label>
                        <input
                            id="ct-pretensao-candidatura"
                            type="number"
                            min="0"
                            step="0.01"
                            class="ct-modal-vaga-select"
                            placeholder="Ex.: 4500.00"
                        />
                    </div>
                ` : `
                    <p class="ct-modal-vaga-texto ct-modal-vaga-texto--compacto">
                        Seu cadastro manual está 100% preenchido, mas você ainda não carregou nenhum currículo na sua conta. Envie um arquivo na aba <strong>Currículo</strong> para concluir a candidatura.
                    </p>
                `}
            </div>

            <div class="ct-modal-vaga-footer">
                <button type="button" class="ct-modal-vaga-btn-secundario" data-secundario>
                    ${temCurriculo ? 'Atualizar currículo' : 'Cancelar'}
                </button>
                <button type="button" class="ct-modal-vaga-btn-primario" data-primario>
                    ${temCurriculo ? 'Confirmar e candidatar-se' : 'Ir para Currículo'}
                </button>
            </div>
        </div>
    `;

    const fechar = () => {
        document.removeEventListener('keydown', onKeyDown);
        backdrop.remove();
    };
    const onKeyDown = (ev) => {
        if (ev.key === 'Escape' && !enviando) fechar();
    };

    const mostrarErroInline = (mensagem, focoEl = null) => {
        backdrop.querySelector('[data-feedback-candidatura]')?.remove();
        const aviso = document.createElement('div');
        aviso.setAttribute('data-feedback-candidatura', '');
        aviso.className = 'ct-modal-vaga-alerta-erro';
        aviso.textContent = mensagem;
        backdrop.querySelector('.ct-modal-vaga-body')?.appendChild(aviso);
        focoEl?.focus();
    };

    const selectCurriculo = backdrop.querySelector('#ct-select-curriculo-candidatura');
    const resumoCard = backdrop.querySelector('[data-resumo-curriculo]');
    selectCurriculo?.addEventListener('change', (ev) => {
        const valor = String(ev.target.value);
        const encontrado = listaCurriculos.find((c, idx) => String(c.id_curriculo ?? c.id ?? idx) === valor);
        if (encontrado) {
            curriculoSelecionado = encontrado;
            if (resumoCard) {
                resumoCard.innerHTML = montarResumoCurriculoHtml(curriculoSelecionado);
            }
        }
    });

    backdrop.addEventListener('click', async (ev) => {
        if (ev.target === backdrop || ev.target.closest('.ct-modal-vaga-fechar')) {
            if (!enviando) fechar();
            return;
        }
        if (ev.target.closest('[data-secundario]')) {
            if (enviando) return;
            fechar();
            if (temCurriculo) {
                if (typeof onIrParaCurriculo === 'function') onIrParaCurriculo();
                else navegarParaRota('curriculo-candidato', '#curriculo-candidato');
            }
            return;
        }
        const btnPrimario = ev.target.closest('[data-primario]');
        if (btnPrimario) {
            if (!temCurriculo) {
                fechar();
                if (typeof onIrParaCurriculo === 'function') onIrParaCurriculo();
                else navegarParaRota('curriculo-candidato', '#curriculo-candidato');
                return;
            }
            if (enviando) return;

            const existente = obterCandidaturaExistente(vaga);
            if (existente) {
                fechar();
                mostrarMensagem(montarMensagemJaCandidatado(vaga, existente));
                return;
            }

            const dispInput = backdrop.querySelector('#ct-disponibilidade-candidatura');
            const pretInput = backdrop.querySelector('#ct-pretensao-candidatura');
            const disponibilidade = String(dispInput?.value || '').trim();
            const pretensaoRaw = String(pretInput?.value ?? '').trim();

            if (!disponibilidade) {
                mostrarErroInline('Informe sua disponibilidade antes de confirmar.', dispInput);
                return;
            }

            const pretensaoSalarial = pretensaoRaw === '' ? null : Number(pretensaoRaw);
            if (pretensaoSalarial !== null && (!Number.isFinite(pretensaoSalarial) || pretensaoSalarial < 0)) {
                mostrarErroInline('Informe uma pretensão salarial válida.', pretInput);
                return;
            }

            const btnSecundario = backdrop.querySelector('[data-secundario]');
            const idEscolhido = Number(curriculoSelecionado?.id_curriculo ?? curriculoSelecionado?.id);
            const idVagaNum = normalizarIdVaga(vaga);

            enviando = true;
            btnPrimario.disabled = true;
            if (btnSecundario) btnSecundario.disabled = true;
            const textoOriginal = btnPrimario.textContent;
            btnPrimario.textContent = 'Enviando...';
            backdrop.querySelector('[data-feedback-candidatura]')?.remove();

            try {
                await api('/api/candidatos/candidaturas', {
                    method: 'POST',
                    body: JSON.stringify({
                        id_vaga: idVagaNum,
                        id_curriculo: idEscolhido,
                        disponibilidade,
                        pretensao_salarial: pretensaoSalarial
                    })
                });

                registrarCandidaturaEnviada(idVagaNum, { status: 'Enviada' });
                fechar();
                onConfirmar?.(vaga, 'completo', {
                    curriculo: curriculoSelecionado,
                    disponibilidade,
                    pretensao_salarial: pretensaoSalarial
                });
                mostrarMensagem(
                    `Candidatura enviada com sucesso para "${vaga.titulo || 'vaga'}" usando o currículo "${curriculoSelecionado?.nome_curriculo || curriculoSelecionado?.nome_arquivo || 'selecionado'}".`
                );
            } catch (err) {
                const msg = err?.message || 'Não foi possível enviar sua candidatura. Tente novamente.';
                if (/j[áa]\s+(se\s+)?candidat|duplicad|existente/i.test(msg)) {
                    registrarCandidaturaEnviada(idVagaNum, { status: 'Enviada' });
                }
                mostrarErroInline(msg);
                enviando = false;
                btnPrimario.disabled = false;
                if (btnSecundario) btnSecundario.disabled = false;
                btnPrimario.textContent = textoOriginal;
            }
        }
    });

    document.addEventListener('keydown', onKeyDown);
    document.body.appendChild(backdrop);
}

export function abrirModalConfirmarCadastroManual(vaga, validacaoOuCandidato, camposFaltantes = [], { onConfirmar, onIrParaPerfil } = {}) {
    aplicarEstiloModalDetalhesVaga();
    document.querySelector('.ct-modal-validacao-backdrop')?.remove();

    const temObjetoValidacao = Boolean(validacaoOuCandidato && Array.isArray(validacaoOuCandidato.pendenciasPorEtapa));
    const validacao = temObjetoValidacao
        ? validacaoOuCandidato
        : validarCadastroManualCandidato(validacaoOuCandidato);

    const candidato = validacao?.perfil?.dadosPessoais || validacaoOuCandidato || {};
    const pendenciasPorEtapa = Array.isArray(validacao?.pendenciasPorEtapa)
        ? validacao.pendenciasPorEtapa
        : [];
    const completo = Boolean(validacao?.completo) && camposFaltantes.length === 0;
    const percentual = Number.isFinite(validacao?.percentualPreenchimento)
        ? validacao.percentualPreenchimento
        : (completo ? 100 : 0);

    const dataNascFmt = formatarDataBR(candidato?.nascimento || candidato?.data_nascimento);

    const pendenciasHtml = pendenciasPorEtapa.length
        ? pendenciasPorEtapa.map((item) => `
            <li style="margin-bottom:8px;">
                <strong>${escaparHtml(item.titulo)}</strong>
                ${Array.isArray(item.campos) && item.campos.length
                    ? `<div class="ct-modal-vaga-resumo-meta">Falta: ${escaparHtml(item.campos.join(', '))}</div>`
                    : ''}
            </li>
        `).join('')
        : camposFaltantes.map(c => `<li>${escaparHtml(c)}</li>`).join('');

    const backdrop = document.createElement('div');
    backdrop.className = 'ct-modal-vaga-backdrop ct-modal-validacao-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    backdrop.innerHTML = `
        <div class="ct-modal-vaga-dialog ct-modal-vaga-dialog--escolha">
            <div class="ct-modal-vaga-header">
                <div>
                    <h2 class="ct-modal-vaga-titulo">
                        ${completo ? 'Confirmar dados do cadastro' : `Complete seu cadastro (${percentual}%)`}
                    </h2>
                    <p class="ct-modal-vaga-empresa">${escaparHtml(vaga.titulo || 'Vaga')}</p>
                </div>
                <button type="button" class="ct-modal-vaga-fechar" aria-label="Fechar">&times;</button>
            </div>

            <div class="ct-modal-vaga-body">
                ${completo ? `
                    <p class="ct-modal-vaga-texto ct-modal-vaga-texto--compacto">Confira suas informações cadastrais antes de continuar:</p>
                    <div class="ct-modal-vaga-resumo-card">
                        <ul class="ct-modal-vaga-lista" style="padding-left:16px;">
                            <li><strong>Nome:</strong> ${escaparHtml(candidato.nome)}</li>
                            <li><strong>CPF:</strong> ${escaparHtml(candidato.cpf)}</li>
                            <li><strong>Data de nascimento:</strong> ${escaparHtml(dataNascFmt || candidato.nascimento || candidato.data_nascimento)}</li>
                            ${candidato.linkedin ? `<li><strong>LinkedIn:</strong> ${escaparHtml(candidato.linkedin)}</li>` : ''}
                            ${(candidato.portfolio || candidato.url_portfolio) ? `<li><strong>Portfólio:</strong> ${escaparHtml(candidato.portfolio || candidato.url_portfolio)}</li>` : ''}
                        </ul>
                    </div>
                ` : `
                    <p class="ct-modal-vaga-texto ct-modal-vaga-texto--compacto" style="margin-bottom:10px;">
                        Para se candidatar a uma vaga, 100% das etapas de <strong>Meus dados</strong> precisam estar preenchidas. Veja o que falta:
                    </p>
                    <div class="ct-modal-vaga-resumo-card">
                        <ul class="ct-modal-vaga-lista" style="padding-left:16px;">
                            ${pendenciasHtml}
                        </ul>
                    </div>
                `}
            </div>

            <div class="ct-modal-vaga-footer">
                <button type="button" class="ct-modal-vaga-btn-secundario" data-secundario>
                    ${completo ? 'Editar perfil' : 'Cancelar'}
                </button>
                <button type="button" class="ct-modal-vaga-btn-primario" data-primario>
                    ${completo ? 'Continuar' : 'Completar perfil'}
                </button>
            </div>
        </div>
    `;

    const fechar = () => {
        document.removeEventListener('keydown', onKeyDown);
        backdrop.remove();
    };
    const onKeyDown = (ev) => {
        if (ev.key === 'Escape') fechar();
    };

    backdrop.addEventListener('click', (ev) => {
        if (ev.target === backdrop || ev.target.closest('.ct-modal-vaga-fechar')) {
            fechar();
            return;
        }
        if (ev.target.closest('[data-secundario]')) {
            fechar();
            if (completo) {
                if (typeof onIrParaPerfil === 'function') onIrParaPerfil(validacao);
                else irParaMeusDadosCandidato(validacao);
            }
            return;
        }
        if (ev.target.closest('[data-primario]')) {
            fechar();
            if (completo) {
                onConfirmar?.(vaga, 'cadastro_manual', { candidato, validacao });
            } else if (typeof onIrParaPerfil === 'function') {
                onIrParaPerfil(validacao);
            } else {
                irParaMeusDadosCandidato(validacao);
            }
        }
    });

    document.addEventListener('keydown', onKeyDown);
    document.body.appendChild(backdrop);
}

export async function iniciarFluxoCandidatura(vaga, { onConfirmar } = {}) {
    const existente = obterCandidaturaExistente(vaga);
    if (existente) {
        mostrarMensagem(montarMensagemJaCandidatado(vaga, existente));
        return;
    }

    aplicarEstiloModalDetalhesVaga();

    const finalizar = (vagaSel, tipo, extras = {}) => {
        registrarCandidaturaEnviada(vagaSel, { status: 'Enviada' });
        if (typeof onConfirmar === 'function') {
            onConfirmar(vagaSel, tipo, extras);
        } else {
            window.dispatchEvent(
                new CustomEvent('candidatarVagaSolicitado', {
                    detail: { vagaId: vagaSel.id, vaga: vagaSel, tipoCandidatura: tipo, ...extras }
                })
            );
        }
    };

    try {
        const perfilApi = await buscarPerfilCandidato();
        const perfilMesclado = mesclarPerfilCandidato(perfilApi);
        const validacao = validarCadastroManualCandidato(perfilMesclado);

        if (!validacao?.completo) {
            abrirModalConfirmarCadastroManual(vaga, validacao, [], {
                onIrParaPerfil: (pendencia) => irParaMeusDadosCandidato(pendencia)
            });
            return;
        }

        const curriculos = await buscarCurriculosCandidato();
        abrirModalStatusCurriculo(vaga, curriculos, {
            onConfirmar: (vagaSel, _tipo, extras = {}) => {
                finalizar(vagaSel, 'completo', {
                    ...extras,
                    candidato: validacao?.perfil?.dadosPessoais || {},
                    validacao
                });
            },
            onIrParaCurriculo: () => navegarParaRota('curriculo-candidato', '#curriculo-candidato')
        });
    } catch (err) {
        mostrarMensagem(err?.message || 'Não foi possível validar seus dados. Tente novamente.');
    }
}

export function abrirModalEscolhaCandidatura(vaga, opcoes = {}) {
    return iniciarFluxoCandidatura(vaga, opcoes);
}

export function abrirModalDetalhesVaga(vaga, { onCandidatar } = {}) {
    aplicarEstiloModalDetalhesVaga();

    document.querySelector('.ct-modal-vaga-backdrop:not(.ct-modal-escolha-backdrop):not(.ct-modal-validacao-backdrop)')?.remove();

    const candidaturaExistente = obterCandidaturaExistente(vaga);
    const jaCandidatado = Boolean(candidaturaExistente);

    const textoBase = [vaga.descricao, vaga.requisito].filter(Boolean).join('\n');

    const responsabilidades = normalizarLista(
        vaga.responsabilidades ||
        vaga.principaisResponsabilidades ||
        extrairBlocoPorRotulo(textoBase, ['Principais responsabilidades', 'Responsabilidades'])
    );

    const requisitos = normalizarLista(
        vaga.requisitosObrigatorios ||
        extrairBlocoPorRotulo(textoBase, ['Requisitos obrigatórios', 'Requisitos obrigatorios', 'Requisitos']) ||
        vaga.requisito
    );

    const diferenciais = normalizarLista(
        vaga.diferenciais ||
        extrairBlocoPorRotulo(textoBase, ['Diferenciais', 'Diferenciais/Benefícios', 'Diferenciais/Beneficios'])
    );

    const etapas = extrairEtapasProcesso(vaga);

    const qtdVagas = Number(vaga.quantidadeVagas ?? vaga.quantidade_vagas);
    const inscricoesAteFmt = formatarDataBR(vaga.dataEncerramento ?? vaga.data_encerramento);
    const remuneracaoFmt = formatarRemuneracao(vaga.salario ?? vaga.remuneracao);

    const pills = [
        vaga.localizacao && { texto: `📍 ${vaga.localizacao}`, destaque: false },
        vaga.contrato && { texto: `💼 ${vaga.contrato}`, destaque: false },
        vaga.modelo && { texto: `🏠 ${vaga.modelo}`, destaque: false },
        vaga.area && { texto: `📁 ${vaga.area}`, destaque: false },
        remuneracaoFmt && { texto: `💰 ${remuneracaoFmt}`, destaque: true },
        Number.isFinite(qtdVagas) && qtdVagas > 0 && {
            texto: `👥 ${qtdVagas} ${qtdVagas === 1 ? 'vaga' : 'vagas'}`,
            destaque: false
        },
        inscricoesAteFmt && { texto: `⏳ Inscrições até: ${inscricoesAteFmt}`, destaque: false }
    ].filter(Boolean);

    const backdrop = document.createElement('div');
    backdrop.className = 'ct-modal-vaga-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    backdrop.innerHTML = `
        <div class="ct-modal-vaga-dialog">
            <div class="ct-modal-vaga-header">
                <div class="ct-modal-vaga-identidade">
                    <div class="ct-modal-vaga-avatar">${escaparHtml(iniciaisEmpresa(vaga.empresa))}</div>
                    <div>
                        <h2 class="ct-modal-vaga-titulo">${escaparHtml(vaga.titulo || 'Vaga')}</h2>
                        <p class="ct-modal-vaga-empresa">${escaparHtml(vaga.empresa || 'Empresa confidencial')}</p>
                    </div>
                </div>
                <button type="button" class="ct-modal-vaga-fechar" aria-label="Fechar detalhes">&times;</button>
            </div>

            <div class="ct-modal-vaga-body">
                ${jaCandidatado ? `
                    <div class="ct-modal-vaga-alerta-info" style="margin-bottom:14px;">
                        ✓ <strong>Você já se candidatou a esta vaga.</strong>
                    </div>
                ` : ''}

                ${pills.length ? `
                    <div class="ct-modal-vaga-meta">
                        ${pills.map(p => `
                            <span class="ct-modal-vaga-pill${p.destaque ? ' ct-modal-vaga-pill--destaque' : ''}">${escaparHtml(p.texto)}</span>
                        `).join('')}
                    </div>
                ` : ''}

                <section class="ct-modal-vaga-secao">
                    <h3 class="ct-modal-vaga-secao-titulo">Descrição da vaga</h3>
                    <p class="ct-modal-vaga-texto">${escaparHtml(vaga.descricao || 'Não informada.')}</p>
                </section>

                ${responsabilidades.length ? `
                    <section class="ct-modal-vaga-secao">
                        <h3 class="ct-modal-vaga-secao-titulo">Principais responsabilidades</h3>
                        <ul class="ct-modal-vaga-lista">
                            ${responsabilidades.map(item => `<li>${escaparHtml(item)}</li>`).join('')}
                        </ul>
                    </section>
                ` : ''}

                <section class="ct-modal-vaga-secao">
                    <h3 class="ct-modal-vaga-secao-titulo">Requisitos obrigatórios</h3>
                    ${requisitos.length ? `
                        <ul class="ct-modal-vaga-lista">
                            ${requisitos.map(item => `<li>${escaparHtml(item)}</li>`).join('')}
                        </ul>
                    ` : `<p class="ct-modal-vaga-texto">Não informados.</p>`}
                </section>

                <section class="ct-modal-vaga-secao">
                    <h3 class="ct-modal-vaga-secao-titulo">Diferenciais</h3>
                    ${diferenciais.length ? `
                        <ul class="ct-modal-vaga-lista">
                            ${diferenciais.map(item => `<li>${escaparHtml(item)}</li>`).join('')}
                        </ul>
                    ` : `<p class="ct-modal-vaga-texto">Não informados.</p>`}
                </section>

                <section class="ct-modal-vaga-secao">
                    <h3 class="ct-modal-vaga-secao-titulo">Processo seletivo</h3>
                    <div class="ct-modal-vaga-etapas">
                        ${etapas.map((etapa, idx) => `
                            <span class="ct-modal-vaga-etapa">
                                <span class="ct-modal-vaga-etapa-num">${idx + 1}</span>
                                ${escaparHtml(etapa)}
                            </span>
                        `).join('')}
                    </div>
                </section>
            </div>

            <div class="ct-modal-vaga-footer">
                <button type="button" class="ct-modal-vaga-btn-secundario" data-fechar>Fechar</button>
                ${jaCandidatado
                    ? `<button type="button" class="ct-modal-vaga-btn-secundario ct-btn-ja-candidatado" data-ver-candidaturas>Ver minhas candidaturas</button>`
                    : `<button type="button" class="ct-modal-vaga-btn-primario" data-candidatar>Candidatar-se</button>`
                }
            </div>
        </div>
    `;

    const fechar = () => {
        document.removeEventListener('keydown', onKeyDown);
        backdrop.remove();
    };

    const onKeyDown = (ev) => {
        if (ev.key === 'Escape') fechar();
    };

    backdrop.addEventListener('click', (ev) => {
        if (ev.target === backdrop || ev.target.closest('[data-fechar], .ct-modal-vaga-fechar')) {
            fechar();
            return;
        }
        if (ev.target.closest('[data-ver-candidaturas]')) {
            fechar();
            navegarParaRota('minhas-candidaturas', '#minhas-candidaturas');
            return;
        }
        if (ev.target.closest('[data-candidatar]')) {
            fechar();
            iniciarFluxoCandidatura(vaga, {
                onConfirmar: (vagaSelecionada, tipoCandidatura, extras = {}) => {
                    if (typeof onCandidatar === 'function') {
                        onCandidatar(vagaSelecionada, tipoCandidatura, extras);
                    } else {
                        window.dispatchEvent(
                            new CustomEvent('candidatarVagaSolicitado', {
                                detail: { vagaId: vagaSelecionada.id, vaga: vagaSelecionada, tipoCandidatura, ...extras }
                            })
                        );
                    }
                }
            });
        }
    });

    document.addEventListener('keydown', onKeyDown);
    document.body.appendChild(backdrop);
}

export function obterIdsVagasFavoritadas() {
    return Array.from(idsVagasFavoritasEmMemoria);
}

export function isVagaFavoritada(vagaId) {
    return idsVagasFavoritasEmMemoria.has(Number(vagaId));
}

export async function alternarFavoritoVaga(vagaId) {
    const idNum = Number(vagaId);
    if (!idNum) return false;

    const jaFavoritada = idsVagasFavoritasEmMemoria.has(idNum);
    await api('/api/candidatos/favoritos/' + idNum, { method: jaFavoritada ? 'DELETE' : 'PUT' });
    if (jaFavoritada) {
        idsVagasFavoritasEmMemoria.delete(idNum);
    } else {
        idsVagasFavoritasEmMemoria.add(idNum);
    }

    const favoritadaAgora = !jaFavoritada;

    window.dispatchEvent(
        new CustomEvent('vagasFavoritasAlteradas', {
            detail: {
                vagaId: idNum,
                favoritada: favoritadaAgora,
                favoritos: obterIdsVagasFavoritadas()
            }
        })
    );

    return favoritadaAgora;
}

export const TODAS_AS_VAGAS = [];

const FILTROS_DO_BANCO = [
    {
        chave: 'localizacao',
        titulo: 'Localização',
        opcoes: [
            { rotulo: 'São Paulo, SP', valor: 'São Paulo, SP', selecionado: true },
            { rotulo: 'Sorocaba, SP', valor: 'Sorocaba, SP', selecionado: true },
            { rotulo: 'Porto Feliz, SP', valor: 'Porto Feliz, SP', selecionado: true }
        ]
    },
    {
        chave: 'modelo',
        titulo: 'Modelo de trabalho',
        opcoes: [
            { rotulo: 'Híbrido', valor: 'Híbrido', selecionado: true },
            { rotulo: 'Presencial', valor: 'Presencial', selecionado: false },
            { rotulo: 'Remoto', valor: 'Remoto', selecionado: false }
        ]
    },
    {
        chave: 'contrato',
        titulo: 'Tipo de contrato',
        opcoes: [
            { rotulo: 'CLT', valor: 'CLT', selecionado: true },
            { rotulo: 'PJ', valor: 'PJ', selecionado: true }
        ]
    },
    {
        chave: 'nivel',
        titulo: 'Nível de experiência',
        opcoes: [
            { rotulo: 'Júnior', valor: 'Júnior', selecionado: true },
            { rotulo: 'Pleno', valor: 'Pleno', selecionado: true },
            { rotulo: 'Sênior', valor: 'Sênior', selecionado: false }
        ]
    }
];

export function definirFavoritos(registros) {
    idsVagasFavoritasEmMemoria.clear();
    for (const f of registros) idsVagasFavoritasEmMemoria.add(Number(f.id_vaga));
}

export function mapearVagas(registros) {
    return registros.map(v => ({
        id: v.id_vaga,
        titulo: v.titulo_vaga,
        empresa: v.unidade?.nome_fantasia || '',
        area: v.area || '',
        localizacao:
            [v.unidade?.endereco?.cidade, v.unidade?.endereco?.estado].filter(Boolean).join(', ') ||
            v.localizacao ||
            '',
        modelo: v.modalidade === 'Hibrido' ? 'Híbrido' : v.modalidade,
        contrato: v.tipo_contrato,
        nivel: '',
        salario: Number(v.remuneracao).toLocaleString('pt-BR'),
        remuneracao: v.remuneracao,
        quantidadeVagas: v.quantidade_vagas,
        dataAbertura: v.data_abertura,
        dataEncerramento: v.data_encerramento,
        dias: Math.max(0, Math.floor((Date.now() - new Date(v.data_abertura)) / 86400000)),
        descricao: v.descricao,
        requisito: v.requisito,
        responsabilidades: v.responsabilidades || v.principais_responsabilidades || '',
        requisitosObrigatorios: v.requisitos_obrigatorios || v.requisito || '',
        diferenciais: v.diferenciais || v.diferencial || v.beneficios_diferenciais || v.vaga?.diferenciais || '',
        etapasProcesso: Array.isArray(v.etapa_processo) && v.etapa_processo.length
            ? [...v.etapa_processo]
                .sort((a, b) => (a.ordem_etapa ?? 0) - (b.ordem_etapa ?? 0))
                .map(e => e.nome_etapa)
            : (v.etapas_processo || v.processo_seletivo || v.etapas || [])
    }));
}

export function renderCandidatoVagas(registros = []) {
    aplicarEstiloPadronizado();

    const vagasBanco = mapearVagas(registros);
    let filtroTextoBusca = { cargo: '', local: '' };
    let filtrosCheckbox = {};
    let vagasFiltradasAtuais = [...vagasBanco];

    const containerPrincipal = document.createElement('div');
    containerPrincipal.className = 'pagina-layout-dashboard pagina-candidato-vagas-wrapper';

    const sidebar = criarSidebar('candidato', nomeUsuario());
    containerPrincipal.appendChild(sidebar);

    const main = document.createElement('main');
    main.className = 'conteudo-principal';

    main.innerHTML = `
        <div class="cabecalho-pagina-flex">
            <div>
                <h1 class="titulo-pagina">Buscar Vagas</h1>
                <p class="subtitulo-pagina">Encontre oportunidades abertas de acordo com seu perfil.</p>
            </div>
        </div>
    `;

    const barraBuscaWrap = document.createElement('div');
    barraBuscaWrap.className = 'ct-barra-linha-unica';
    const barraBuscaComponente = criarBarraBusca((cargo, local) => {
        filtroTextoBusca = { cargo, local };
        atualizarVagasExibidas();
    });
    barraBuscaComponente.querySelectorAll('input').forEach((input, idx) => {
        input.value = '';
        input.placeholder = idx === 0
            ? 'Buscar por cargo, palavra-chave ou empresa...'
            : 'Cidade, estado ou remoto...';
    });
    barraBuscaWrap.appendChild(barraBuscaComponente);
    main.appendChild(barraBuscaWrap);

    const painelVagas = document.createElement('div');
    painelVagas.className = 'ct-card-tabela-vagas';

    const colunaFiltros = document.createElement('div');
    colunaFiltros.className = 'ct-coluna-filtros';

    const containerListaVagasWrapper = document.createElement('div');
    containerListaVagasWrapper.className = 'ct-coluna-lista';

    const resolverIdCard = (card, indice) => {
        const btn = card.querySelector('[data-vaga-id], [data-id]');
        const id = Number(
            btn?.dataset?.vagaId ||
            btn?.dataset?.id ||
            card.dataset?.vagaId ||
            card.dataset?.id ||
            0
        );
        if (id) return id;
        const textoCard = (card.textContent || '').toLowerCase();
        const encontrada = vagasFiltradasAtuais.find((v) =>
            v.titulo && textoCard.includes(v.titulo.toLowerCase())
        );
        return encontrada ? Number(encontrada.id) : Number(vagasFiltradasAtuais[indice]?.id || 0);
    };

    const sincronizarVisualFavoritos = () => {
        containerListaVagasWrapper
            .querySelectorAll('[data-vaga-id], [data-id], .card-vaga, .vaga-card, article, li')
            .forEach((card, indice) => {
                const btnFav = card.querySelector('.btn-favoritar, .btn-favoritar-vaga, [data-acao="favoritar"]');
                if (!btnFav) return;

                const id = resolverIdCard(card, indice);
                if (!id) return;

                const ativa = isVagaFavoritada(id);
                btnFav.classList.toggle('ativa', ativa);
                btnFav.classList.toggle('favoritada', ativa);
                btnFav.classList.toggle('salvo', ativa);
                btnFav.setAttribute('aria-pressed', String(ativa));
                btnFav.title = ativa ? 'Remover dos favoritos' : 'Favoritar vaga';
            });
    };

    const sincronizarVisualCandidaturas = () => {
        containerListaVagasWrapper
            .querySelectorAll('[data-vaga-id], [data-id], .card-vaga, .vaga-card, article, li')
            .forEach((card, indice) => {
                const btnCand = card.querySelector('.btn-candidatar, .btn-primario');
                if (!btnCand) return;

                const id = resolverIdCard(card, indice);
                if (!id) return;

                const info = obterCandidaturaExistente(id);
                if (info) {
                    const rotuloStatus = info.status ? ` · ${info.status}` : '';
                    btnCand.textContent = `✓ Já candidatado${rotuloStatus}`;
                    btnCand.classList.add('ct-btn-ja-candidatado');
                    btnCand.dataset.jaCandidatado = 'true';
                    btnCand.dataset.vagaId = String(id);
                    btnCand.setAttribute('aria-disabled', 'true');
                    btnCand.title = 'Você já se candidatou a esta vaga.';
                } else {
                    if (btnCand.dataset.jaCandidatado === 'true') {
                        btnCand.textContent = 'Candidatar-se';
                    }
                    btnCand.classList.remove('ct-btn-ja-candidatado');
                    delete btnCand.dataset.jaCandidatado;
                    btnCand.removeAttribute('aria-disabled');
                    btnCand.removeAttribute('title');
                }
            });
    };

    const atualizarVagasExibidas = () => {
        vagasFiltradasAtuais = vagasBanco.filter((vaga) => {
            const atendeCargo = !filtroTextoBusca.cargo ||
                vaga.titulo.toLowerCase().includes(filtroTextoBusca.cargo.toLowerCase()) ||
                (vaga.empresa || '').toLowerCase().includes(filtroTextoBusca.cargo.toLowerCase());

            const atendeLocalTexto = !filtroTextoBusca.local ||
                vaga.localizacao.toLowerCase().includes(filtroTextoBusca.local.split('-')[0].trim().toLowerCase());

            const atendeLocal = !filtrosCheckbox.localizacao || filtrosCheckbox.localizacao.length === 0 || filtrosCheckbox.localizacao.includes(vaga.localizacao);
            const atendeModelo = !filtrosCheckbox.modelo || filtrosCheckbox.modelo.length === 0 || filtrosCheckbox.modelo.includes(vaga.modelo);
            const atendeContrato = !filtrosCheckbox.contrato || filtrosCheckbox.contrato.length === 0 || filtrosCheckbox.contrato.includes(vaga.contrato);
            const atendeNivel = !filtrosCheckbox.nivel || filtrosCheckbox.nivel.length === 0 || filtrosCheckbox.nivel.includes(vaga.nivel);

            return atendeCargo && atendeLocalTexto && atendeLocal && atendeModelo && atendeContrato && atendeNivel;
        });

        containerListaVagasWrapper.innerHTML = '';
        containerListaVagasWrapper.appendChild(criarListaVagas(vagasFiltradasAtuais));
        sincronizarVisualFavoritos();
        sincronizarVisualCandidaturas();
    };

    containerListaVagasWrapper.addEventListener('click', e => {
        const btnCand = e.target.closest('.btn-candidatar, .btn-primario');
        if (btnCand) {
            const idVaga = Number(btnCand.dataset.vagaId || btnCand.closest('[data-vaga-id]')?.dataset?.vagaId || 0);
            const existente = obterCandidaturaExistente(idVaga);
            if (existente || btnCand.dataset.jaCandidatado === 'true') {
                e.preventDefault();
                e.stopImmediatePropagation();
                const vaga = vagasBanco.find(x => Number(x.id) === idVaga) || { id: idVaga, titulo: 'esta vaga' };
                mostrarMensagem(montarMensagemJaCandidatado(vaga, existente || { status: 'Enviada' }));
                return;
            }
        }

        const b = e.target.closest('.btn-detalhes');
        if (b) {
            const v = vagasBanco.find(x => x.id === Number(b.dataset.vagaId));
            if (v) {
                abrirModalDetalhesVaga(v, {
                    onCandidatar: (vagaSelecionada, tipoCandidatura, extras = {}) => {
                        registrarCandidaturaEnviada(vagaSelecionada, { status: 'Enviada' });
                        sincronizarVisualCandidaturas();
                        window.dispatchEvent(
                            new CustomEvent('candidatarVagaSolicitado', {
                                detail: { vagaId: vagaSelecionada.id, vaga: vagaSelecionada, tipoCandidatura, ...extras }
                            })
                        );
                    }
                });
            }
        }
    }, true);

    const aoAtualizarCandidaturas = () => sincronizarVisualCandidaturas();
    window.addEventListener('candidaturasAtualizadas', aoAtualizarCandidaturas);

    containerListaVagasWrapper.addEventListener('favoritarVagaSolicitado', async e => {
        e.stopPropagation();
        const btn = e.target;
        btn.disabled = true;
        try {
            await alternarFavoritoVaga(e.detail.vagaId);
        } catch (err) {
            mostrarMensagem(err.message);
        } finally {
            sincronizarVisualFavoritos();
            btn.disabled = false;
        }
    });

    const filtrosComponente = criarFiltrosVagas(
        FILTROS_DO_BANCO.filter(c => c.chave !== 'nivel').map(c => ({
            ...c,
            opcoes: [...new Set(vagasBanco.map(v => v[c.chave]))].filter(Boolean).map(v => ({
                rotulo: v,
                valor: v,
                selecionado: false
            }))
        })),
        (filtrosAtivos) => {
            filtrosCheckbox = filtrosAtivos;
            atualizarVagasExibidas();
        }
    );

    colunaFiltros.appendChild(filtrosComponente);
    painelVagas.appendChild(colunaFiltros);
    painelVagas.appendChild(containerListaVagasWrapper);
    main.appendChild(painelVagas);
    containerPrincipal.appendChild(main);

    setTimeout(() => {
        atualizarVagasExibidas();
        carregarCandidaturasAtivasDaApi();
    }, 0);

    return containerPrincipal;
}