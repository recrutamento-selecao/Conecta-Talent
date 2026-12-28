import { criarSidebar } from '../components/sidebar.js';
import { nomeUsuario, escapar, opcoes, carregarCandidaturas } from '../utils/painelDados.js';
import {
  criarBlocoCurriculoCandidatura,
  criarBlocoProcessoCandidatura,
  criarBlocoAvaliacoesCandidatura,
  criarBlocoEntrevistasCandidatura
} from '../components/acoes-candidatura.js';

const ID_ESTILO_CANDIDATURAS_REC = 'ct-estilo-candidaturas-recebidas-v17-toast-etapa';
const STORAGE_KEY_ATS_CRITERIOS = 'conecta_talent_ats_criterios_v1';
const STORAGE_KEY_ATS_TEXTOS = 'conecta_talent_ats_textos_v1';

function aplicarEstiloCandidaturasRecebidas() {
  let style = document.getElementById(ID_ESTILO_CANDIDATURAS_REC);
  if (!style) {
    style = document.createElement('style');
    style.id = ID_ESTILO_CANDIDATURAS_REC;
    document.head.appendChild(style);
  }

  style.textContent = `
    .pagina-layout-dashboard .conteudo-principal.candidaturas-recebidas-page {
      flex: 1;
      min-width: 0;
      padding: 32px 40px;
      background: #f8fafc;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #1e293b;
    }

    .candidaturas-recebidas-page .cand-cabecalho {
      margin-bottom: 20px;
    }

    .candidaturas-recebidas-page .cand-titulo {
      margin: 0;
      font-size: 28px;
      line-height: 1.2;
      font-weight: 700;
      color: #0f172a;
      letter-spacing: -0.02em;
    }

    .candidaturas-recebidas-page .cand-subtitulo {
      margin: 6px 0 0;
      font-size: 14px;
      color: #64748b;
    }

    /* Barra de filtros */
    .candidaturas-recebidas-page .cand-filtros-card {
      display: grid;
      grid-template-columns: minmax(220px, 1.8fr) repeat(3, minmax(145px, 1fr)) auto;
      gap: 10px;
      align-items: center;
      padding: 12px 14px;
      margin-bottom: 16px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
    }

    .candidaturas-recebidas-page .cand-busca-box {
      position: relative;
      display: flex;
      align-items: center;
      height: 38px;
      padding: 0 12px 0 36px;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
    }

    .candidaturas-recebidas-page .cand-busca-box:focus-within,
    .candidaturas-recebidas-page .cand-select:focus {
      border-color: #1d4ed8;
      outline: none;
      box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.12);
    }

    .candidaturas-recebidas-page .cand-busca-icone {
      position: absolute;
      left: 11px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 16px;
      height: 16px;
      color: #64748b;
      pointer-events: none;
    }

    .candidaturas-recebidas-page .cand-busca-icone svg {
      width: 15px;
      height: 15px;
      display: block;
    }

    .candidaturas-recebidas-page .cand-input-busca {
      width: 100%;
      border: none;
      outline: none;
      background: transparent;
      font-size: 13.5px;
      color: #0f172a;
    }

    .candidaturas-recebidas-page .cand-input-busca::placeholder {
      color: #94a3b8;
    }

    .candidaturas-recebidas-page .cand-select {
      height: 38px;
      padding: 0 30px 0 12px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      background-color: #ffffff;
      color: #0f172a;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      appearance: none;
      -webkit-appearance: none;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%23475569' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
      background-repeat: no-repeat;
      background-position: right 10px center;
    }

    .candidaturas-recebidas-page .cand-btn-limpar {
      height: 38px;
      padding: 0 14px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      background: #f8fafc;
      color: #334155;
      font-size: 13px;
      font-weight: 600;
      white-space: nowrap;
      cursor: pointer;
    }

    .candidaturas-recebidas-page .cand-btn-limpar:hover {
      background: #f1f5f9;
      color: #0f172a;
    }

    /* Tabela em largura total */
    .candidaturas-recebidas-page .cand-tabela-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      box-shadow: 0 8px 24px rgba(15, 23, 42, 0.05);
      overflow: hidden;
    }

    .candidaturas-recebidas-page .cand-tabela-responsiva {
      width: 100%;
      overflow-x: auto;
    }

    .candidaturas-recebidas-page .cand-tabela {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }

    .candidaturas-recebidas-page .cand-tabela thead th {
      padding: 12px 16px;
      text-align: left;
      font-size: 11.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #64748b;
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
      white-space: nowrap;
    }

    .candidaturas-recebidas-page .cand-tabela tbody td {
      padding: 14px 16px;
      border-bottom: 1px solid #f1f5f9;
      vertical-align: middle;
      color: #334155;
    }

    .candidaturas-recebidas-page .cand-tabela tbody tr {
      cursor: pointer;
      transition: background-color 0.15s ease;
    }

    .candidaturas-recebidas-page .cand-tabela tbody tr:hover {
      background: #f8fafc;
    }

    .candidaturas-recebidas-page .cand-tabela tbody tr.linha-selecionada {
      background: #eff6ff;
    }

    .candidaturas-recebidas-page .col-check {
      width: 42px;
      text-align: center !important;
    }

    .candidaturas-recebidas-page .cand-pessoa {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .candidaturas-recebidas-page .cand-avatar {
      flex: 0 0 34px;
      width: 34px;
      height: 34px;
      border-radius: 999px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      color: #1d4ed8;
      font-size: 12px;
      font-weight: 700;
    }

    .candidaturas-recebidas-page .cand-pessoa-info,
    .candidaturas-recebidas-page .cand-vaga-col,
    .candidaturas-recebidas-page .cand-local-col,
    .candidaturas-recebidas-page .cand-etapa-col {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .candidaturas-recebidas-page .cand-nome,
    .candidaturas-recebidas-page .cand-vaga-titulo,
    .candidaturas-recebidas-page .cand-etapa-nome {
      font-size: 13px;
      font-weight: 600;
      color: #0f172a;
    }

    .candidaturas-recebidas-page .cand-cargo-sub,
    .candidaturas-recebidas-page .cand-vaga-area,
    .candidaturas-recebidas-page .cand-local-mod,
    .candidaturas-recebidas-page .cand-data-envio {
      font-size: 12px;
      color: #64748b;
      white-space: nowrap;
    }

    .candidaturas-recebidas-page .cand-local-cidade {
      font-size: 13px;
      color: #1e293b;
      white-space: nowrap;
    }

    .candidaturas-recebidas-page .cand-skills-lista {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }

    .candidaturas-recebidas-page .cand-skill-chip {
      display: inline-flex;
      align-items: center;
      padding: 3px 8px;
      border-radius: 6px;
      background: #eff6ff;
      border: 1px solid #dbeafe;
      color: #1d4ed8;
      font-size: 11.5px;
      font-weight: 600;
      white-space: nowrap;
    }

    .candidaturas-recebidas-page .cand-skill-chip.mais {
      background: #f1f5f9;
      border-color: #cbd5e1;
      color: #475569;
    }

    .candidaturas-recebidas-page .badge-status {
      display: inline-flex;
      align-items: center;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 700;
      white-space: nowrap;
      background: #f0fdf4;
      color: #166534;
      border: 1px solid #bbf7d0;
    }

    .candidaturas-recebidas-page .badge-nova {
      background: #eff6ff;
      color: #1d4ed8;
      border-color: #bfdbfe;
    }

    .candidaturas-recebidas-page .badge-positivo {
      background: #dcfce7;
      color: #15803d;
      border-color: #86efac;
    }

    .candidaturas-recebidas-page .cand-estado-vazio {
      padding: 32px 16px !important;
      text-align: center;
      color: #64748b;
      font-size: 13.5px;
    }

    /* Paginação */
    .candidaturas-recebidas-page .cand-rodape-paginacao {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 16px;
      background: #f8fafc;
      border-top: 1px solid #e2e8f0;
      font-size: 12.5px;
      color: #64748b;
    }

    .candidaturas-recebidas-page .cand-controles-paginacao {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .candidaturas-recebidas-page .cand-select-pagina {
      height: 32px;
      padding: 0 8px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      background: #ffffff;
      color: #0f172a;
      font-size: 12.5px;
    }

    .candidaturas-recebidas-page .cand-botoes-pagina {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .candidaturas-recebidas-page .cand-btn-pag,
    .candidaturas-recebidas-page .cand-pag-atual {
      min-width: 30px;
      height: 30px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: 6px;
      font-size: 12.5px;
      font-weight: 600;
    }

    .candidaturas-recebidas-page .cand-btn-pag {
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #334155;
      cursor: pointer;
    }

    .candidaturas-recebidas-page .cand-btn-pag:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    .candidaturas-recebidas-page .cand-pag-atual {
      background: #1d4ed8;
      color: #ffffff;
    }

    /* Modal centralizado */
    .ct-modal-cand-backdrop {
      position: fixed;
      inset: 0;
      z-index: 9999;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 24px;
      background: rgba(15, 23, 42, 0.5);
      backdrop-filter: blur(4px);
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }

    .ct-modal-cand-backdrop.aberto {
      display: flex;
    }

    .ct-modal-cand-dialog {
      width: 100%;
      max-width: 820px;
      max-height: 92vh;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      box-shadow: 0 24px 60px rgba(15, 23, 42, 0.22);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .ct-modal-cand-topo {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 18px 24px 12px;
      border-bottom: 1px solid #e2e8f0;
      background: #ffffff;
    }

    .ct-modal-cand-titulo {
      margin: 0;
      font-size: 18px;
      font-weight: 700;
      color: #0f172a;
    }

    .ct-modal-cand-sub {
      margin: 2px 0 0;
      font-size: 12.5px;
      color: #64748b;
    }

    .ct-modal-cand-fechar {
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

    .ct-modal-cand-fechar:hover {
      background: #f1f5f9;
      color: #0f172a;
    }

    /* Abas modulares do modal */
    .ct-modal-abas {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      padding: 10px 24px;
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
    }

    .ct-modal-aba {
      padding: 7px 14px;
      border-radius: 8px;
      border: 1px solid transparent;
      background: transparent;
      color: #475569;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
    }

    .ct-modal-aba:hover {
      background: #e2e8f0;
      color: #0f172a;
    }

    .ct-modal-aba.ativa {
      background: #ffffff;
      color: #1d4ed8;
      border-color: #cbd5e1;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
    }

    .ct-modal-cand-corpo {
      flex: 1;
      overflow-y: auto;
      padding: 18px 24px 24px;
      display: flex;
      flex-direction: column;
      gap: 18px;
    }

    /* Aba Dados do candidato */
    .ct-dados-wrap {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .ct-dados-status-barra {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      font-size: 12px;
      color: #64748b;
    }

    .ct-dados-btn-recarregar {
      height: 30px;
      padding: 0 10px;
      border-radius: 7px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #0f172a;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }

    .ct-dados-btn-recarregar:hover {
      background: #f1f5f9;
    }

    .ct-dados-card {
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      background: #ffffff;
      padding: 14px 16px;
    }

    .ct-dados-card-titulo {
      margin: 0 0 10px;
      font-size: 13px;
      font-weight: 700;
      color: #0f172a;
    }

    .ct-dados-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px 14px;
    }

    .ct-dados-item {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }

    .ct-dados-item.full {
      grid-column: 1 / -1;
    }

    .ct-dados-rotulo {
      font-size: 11px;
      font-weight: 600;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }

    .ct-dados-valor {
      font-size: 13px;
      color: #0f172a;
      line-height: 1.45;
      overflow-wrap: anywhere;
      white-space: pre-line;
    }

    .ct-dados-lista {
      margin: 0;
      padding-left: 18px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      font-size: 13px;
      color: #1e293b;
    }

    .ct-dados-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .ct-dados-chip {
      padding: 4px 9px;
      border-radius: 6px;
      background: #eff6ff;
      border: 1px solid #dbeafe;
      color: #1d4ed8;
      font-size: 12px;
      font-weight: 600;
    }

    .ct-dados-link {
      color: #1d4ed8;
      font-weight: 600;
      text-decoration: none;
      overflow-wrap: anywhere;
    }

    .ct-dados-link:hover {
      text-decoration: underline;
    }

    /* Bloco Mini ATS */
    .ct-ats-box {
      border: 1px solid #dbeafe;
      background: linear-gradient(180deg, #f8fbff 0%, #ffffff 100%);
      border-radius: 12px;
      padding: 16px;
    }

    .ct-ats-topo {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 10px;
    }

    .ct-ats-titulo {
      margin: 0;
      font-size: 13.5px;
      font-weight: 700;
      color: #0f172a;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .ct-ats-badge {
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 700;
      border: 1px solid transparent;
    }

    .ct-ats-badge--alta { background: #dcfce7; color: #166534; border-color: #86efac; }
    .ct-ats-badge--media { background: #eff6ff; color: #1d4ed8; border-color: #bfdbfe; }
    .ct-ats-badge--baixa { background: #fef3c7; color: #92400e; border-color: #fde68a; }

    .ct-ats-barra-fundo {
      width: 100%;
      height: 8px;
      border-radius: 999px;
      background: #e2e8f0;
      overflow: hidden;
      margin-bottom: 12px;
    }

    .ct-ats-barra-fill {
      height: 100%;
      border-radius: 999px;
      background: #1d4ed8;
      transition: width 0.25s ease;
    }

    .ct-ats-metricas {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
      margin-bottom: 12px;
    }

    .ct-ats-metrica {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 8px 10px;
    }

    .ct-ats-metrica-topo {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      margin-bottom: 4px;
    }

    .ct-ats-metrica-nome {
      font-size: 11.5px;
      font-weight: 600;
      color: #64748b;
    }

    .ct-ats-peso-tag {
      font-size: 10.5px;
      font-weight: 700;
      color: #1d4ed8;
      background: #eff6ff;
      border: 1px solid #dbeafe;
      border-radius: 999px;
      padding: 1px 6px;
      white-space: nowrap;
    }

    .ct-ats-metrica-valor {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 6px;
    }

    .ct-ats-metrica strong {
      font-size: 14px;
      color: #0f172a;
    }

    .ct-ats-metrica-pts {
      font-size: 11px;
      color: #64748b;
    }

    .ct-ats-nota-metrica {
      margin-top: 4px;
      font-size: 10.5px;
      color: #64748b;
      line-height: 1.3;
    }

    .ct-ats-colunas {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
      margin-bottom: 12px;
    }

    .ct-ats-lista-titulo {
      font-size: 11.5px;
      font-weight: 700;
      color: #475569;
      margin: 0 0 6px;
    }

    .ct-ats-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }

    .ct-ats-chip-ok {
      font-size: 11.5px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 6px;
      background: #dcfce7;
      color: #166534;
    }

    .ct-ats-chip-miss {
      font-size: 11.5px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 6px;
      background: #f1f5f9;
      color: #475569;
      border: 1px dashed #cbd5e1;
    }

    .ct-ats-config {
      display: flex;
      gap: 8px;
      align-items: center;
      margin-top: 8px;
    }

    .ct-ats-config input {
      flex: 1;
      height: 34px;
      padding: 0 10px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      background: #ffffff;
      font-size: 12.5px;
      color: #0f172a;
    }

    .ct-ats-config button {
      height: 34px;
      padding: 0 12px;
      border-radius: 8px;
      border: 1px solid #1d4ed8;
      background: #1d4ed8;
      color: #ffffff;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
    }

    /* Blocos modulares de ação */
    .ct-acoes-originais > div,
    .ct-acoes-originais > section {
      background: transparent !important;
      border: none !important;
      box-shadow: none !important;
      padding: 0 !important;
    }

    .ct-acoes-originais h3 {
      margin: 0 0 10px;
      font-size: 15px;
      font-weight: 700;
      color: #0f172a;
    }

    .ct-acoes-originais h4 {
      margin: 14px 0 8px;
      font-size: 13.5px;
      font-weight: 700;
      color: #334155;
    }

    .ct-acoes-originais label {
      display: block;
      margin: 12px 0 6px;
      font-size: 12.5px;
      font-weight: 600;
      color: #334155;
    }

    .ct-acoes-originais input,
    .ct-acoes-originais select,
    .ct-acoes-originais textarea {
      width: 100%;
      box-sizing: border-box;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      background: #f8fafc;
      color: #0f172a;
      font-family: inherit;
      font-size: 13px;
      transition: border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
    }

    .ct-acoes-originais input,
    .ct-acoes-originais select {
      height: 40px;
      padding: 0 12px;
    }

    .ct-acoes-originais textarea {
      min-height: 86px;
      padding: 10px 12px;
      resize: vertical;
    }

    .ct-acoes-originais input:focus,
    .ct-acoes-originais select:focus,
    .ct-acoes-originais textarea:focus {
      outline: none;
      background: #ffffff;
      border-color: #1d4ed8;
      box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.12);
    }

    .ct-acoes-originais button {
      width: 100%;
      height: 40px;
      margin-top: 10px;
      padding: 0 14px;
      border-radius: 10px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #0f172a;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
    }

    .ct-acoes-originais button:hover {
      background: #f1f5f9;
    }

    /* Destaque para entrevista ativa */
    .ct-acoes-originais .ct-entrevista-ativa-card {
      margin-top: 12px;
      padding: 12px 14px;
      border: 1px solid #bfdbfe !important;
      border-left: 4px solid #1d4ed8 !important;
      border-radius: 10px;
      background: #f8fbff;
    }

    .ct-acoes-originais .ct-entrevistas-canceladas {
      margin-top: 16px;
      padding: 10px 14px;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      background: #f8fafc;
    }

    .ct-acoes-originais p {
      margin: 8px 0 4px;
      color: #334155;
      font-size: 13px;
      line-height: 1.5;
      overflow-wrap: anywhere;
    }

    /* Toast de feedback */
    .ct-toast-feedback {
      position: fixed;
      top: 20px;
      right: 24px;
      z-index: 10050;
      display: flex;
      align-items: center;
      gap: 10px;
      max-width: 360px;
      padding: 12px 16px;
      border-radius: 10px;
      border: 1px solid #86efac;
      background: #f0fdf4;
      color: #166534;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 13px;
      font-weight: 600;
      box-shadow: 0 12px 30px rgba(15, 23, 42, 0.14);
      opacity: 0;
      transform: translateY(-10px);
      transition: opacity 0.2s ease, transform 0.2s ease;
      pointer-events: none;
    }

    .ct-toast-feedback.visivel {
      opacity: 1;
      transform: translateY(0);
    }

    .ct-toast-feedback.erro {
      border-color: #fecaca;
      background: #fef2f2;
      color: #991b1b;
    }

    @media (max-width: 960px) {
      .pagina-layout-dashboard .conteudo-principal.candidaturas-recebidas-page {
        padding: 20px 16px 28px;
      }

      .candidaturas-recebidas-page .cand-filtros-card {
        grid-template-columns: 1fr;
      }

      .ct-ats-metricas,
      .ct-ats-colunas,
      .ct-dados-grid {
        grid-template-columns: 1fr;
      }
    }
  `;
}

function mostrarToast(mensagem, tipo = 'sucesso') {
  let toast = document.querySelector('.ct-toast-feedback');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'ct-toast-feedback';
    document.body.appendChild(toast);
  }

  toast.textContent = mensagem;
  toast.classList.toggle('erro', tipo === 'erro');
  toast.classList.add('visivel');

  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => {
    toast.classList.remove('visivel');
  }, 3200);
}

function aplicarEstiloBotoesAcoes(container) {
  const botoes = Array.from(container.querySelectorAll('button'));
  for (const btn of botoes) {
    const texto = (btn.textContent || '').trim().toLowerCase();

    btn.style.removeProperty('background');
    btn.style.removeProperty('border-color');
    btn.style.removeProperty('color');

    if (texto.includes('agendar') || texto.includes('salvar situação') || texto.includes('registrar avaliação')) {
      btn.style.setProperty('background', '#1d4ed8', 'important');
      btn.style.setProperty('border-color', '#1d4ed8', 'important');
      btn.style.setProperty('color', '#ffffff', 'important');
    } else if (texto.includes('cancelar')) {
      btn.style.setProperty('background', '#fff5f5', 'important');
      btn.style.setProperty('border-color', '#fecaca', 'important');
      btn.style.setProperty('color', '#b91c1c', 'important');
    } else if (texto.includes('editar')) {
      btn.style.setProperty('background', '#ffffff', 'important');
      btn.style.setProperty('border-color', '#cbd5e1', 'important');
      btn.style.setProperty('color', '#0f172a', 'important');
    }
  }
}

function lerJsonStorage(chave) {
  try {
    return JSON.parse(localStorage.getItem(chave) || '{}') || {};
  } catch {
    return {};
  }
}

function salvarJsonStorage(chave, valor) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    // Ignora falha de storage
  }
}

function chaveTextoCandidato(item) {
  return String(item?.id_candidatura ?? item?.id ?? item?.candidato ?? 'geral');
}

function lerTextoSalvoCandidato(item) {
  const mapa = lerJsonStorage(STORAGE_KEY_ATS_TEXTOS);
  return String(mapa[chaveTextoCandidato(item)] || '');
}

function normalizarTextoATS(valor = '') {
  return String(valor)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function escaparRegex(str = '') {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function contemTermoATS(textoNormalizado, termo) {
  const t = normalizarTextoATS(termo).trim();
  if (!t) return false;
  if (t.length <= 3) {
    return new RegExp(`(^|[^a-z0-9])${escaparRegex(t)}([^a-z0-9]|$)`, 'i').test(textoNormalizado);
  }
  return textoNormalizado.includes(t);
}

function extrairTextoBaseCandidato(item, textoExtra = '') {
  const habilidadesCand = Array.isArray(item?.habilidades) ? item.habilidades : [];
  const competenciasCand = Array.isArray(item?.competencias) ? item.competencias : [];
  const tecnologiasCand = Array.isArray(item?.tecnologias) ? item.tecnologias : [];

  return [
    item?.curriculoTexto,
    item?.curriculo_texto,
    item?.texto_curriculo,
    item?.curriculo?.texto,
    item?.curriculo?.conteudo_texto,
    item?.raw?.curriculo?.resumo_profissional,
    item?.resumo,
    item?.resumo_profissional,
    item?.cargoDesejado,
    ...competenciasCand,
    ...tecnologiasCand,
    ...habilidadesCand,
    textoExtra
  ]
    .filter(Boolean)
    .join('\n');
}

function calcularLocalMatch(item) {
  const cidadeCand = normalizarTextoATS(item?.localizacao || '');
  const cidadeVaga = normalizarTextoATS(
    item?.localizacaoVaga ??
      item?.cidadeVaga ??
      item?.local_vaga ??
      item?.raw?.vaga?.unidade?.endereco?.cidade ??
      item?.vaga?.localizacao ??
      item?.vaga?.local ??
      ''
  );
  const modCand = normalizarTextoATS(item?.modalidade || '');
  const modVaga = normalizarTextoATS(
    item?.modalidadeVaga ??
      item?.modalidade_vaga ??
      item?.raw?.vaga?.modalidade ??
      item?.vaga?.modalidade ??
      ''
  );

  if (!cidadeVaga && !modVaga) {
    return { score: cidadeCand ? 50 : 25, semDadosVaga: true, detalhe: 'Sem dados da vaga' };
  }

  if (modVaga.includes('remoto') || modCand.includes('remoto')) {
    return { score: 100, semDadosVaga: false, detalhe: 'Remoto compatível' };
  }

  const cidadeCompativel =
    Boolean(cidadeCand && cidadeVaga) &&
    (cidadeCand.includes(cidadeVaga) || cidadeVaga.includes(cidadeCand));

  const modalidadeCompativel =
    Boolean(modCand && modVaga) &&
    (modCand.includes(modVaga) || modVaga.includes(modCand));

  if (cidadeCompativel && (modalidadeCompativel || !modVaga)) {
    return { score: 100, semDadosVaga: false, detalhe: 'Local e modalidade OK' };
  }
  if (cidadeCompativel || modalidadeCompativel) {
    return { score: 85, semDadosVaga: false, detalhe: 'Compatibilidade parcial' };
  }
  if (cidadeCand) {
    return { score: 40, semDadosVaga: false, detalhe: 'Localidade diferente' };
  }
  return { score: 25, semDadosVaga: false, detalhe: 'Sem local do candidato' };
}

function calcularAderenciaATS(item, keywordsCustom = [], textoExtra = '') {
  const PESO_SKILLS = 0.65;
  const PESO_AREA = 0.2;
  const PESO_LOCAL = 0.15;

  const habilidadesCand = Array.isArray(item?.habilidades) ? item.habilidades : [];
  const textoCurriculo = extrairTextoBaseCandidato(item, textoExtra);
  const textoNorm = normalizarTextoATS(textoCurriculo);
  const skillsNorm = habilidadesCand.map((h) => normalizarTextoATS(h));

  const baseKeywords = Array.isArray(keywordsCustom)
    ? keywordsCustom.map((k) => String(k).trim()).filter(Boolean)
    : [];

  const encontrados = [];
  const ausentes = [];

  for (const kw of baseKeywords) {
    const match =
      skillsNorm.some((h) => contemTermoATS(h, kw)) ||
      contemTermoATS(textoNorm, kw);

    if (match) encontrados.push(kw);
    else ausentes.push(kw);
  }

  const semCriterios = baseKeywords.length === 0;
  const scoreSkills = semCriterios
    ? null
    : Math.round((encontrados.length / baseKeywords.length) * 100);

  const tituloVaga = normalizarTextoATS(item?.tituloVaga || item?.raw?.vaga?.titulo_vaga || '');
  const areaCand = normalizarTextoATS(String(item?.area || '').split(' ')[0] || '');
  const areaMatch = areaCand && tituloVaga.includes(areaCand) ? 100 : 70;

  const localInfo = calcularLocalMatch(item);
  const localMatch = localInfo.score;

  const ptsSkills = semCriterios ? 0 : Number((scoreSkills * PESO_SKILLS).toFixed(1));
  const ptsArea = Number((areaMatch * PESO_AREA).toFixed(1));
  const ptsLocal = Number((localMatch * PESO_LOCAL).toFixed(1));

  const scoreFinal = semCriterios
    ? null
    : Math.max(
        0,
        Math.min(
          100,
          Math.round(scoreSkills * PESO_SKILLS + areaMatch * PESO_AREA + localMatch * PESO_LOCAL)
        )
      );

  return {
    keywords: baseKeywords,
    semCriterios,
    encontrados,
    ausentes,
    scoreFinal,
    scoreSkills,
    areaMatch,
    localMatch,
    localSemDadosVaga: localInfo.semDadosVaga,
    localDetalhe: localInfo.detalhe || '',
    ptsSkills,
    ptsArea,
    ptsLocal,
    pesos: {
      skills: Math.round(PESO_SKILLS * 100),
      area: Math.round(PESO_AREA * 100),
      local: Math.round(PESO_LOCAL * 100)
    }
  };
}

function formatarPts(valor) {
  return `${String(valor).replace('.', ',')} pts`;
}

function criarBlocoMiniATS(item, onAtualizar) {
  const chaveVaga = String(item?.tituloVaga || item?.id || 'geral');
  const salvos = lerJsonStorage(STORAGE_KEY_ATS_CRITERIOS);
  let keywordsAtuais = Array.isArray(salvos[chaveVaga]) ? salvos[chaveVaga] : [];
  const textoExtra = lerTextoSalvoCandidato(item);

  const box = document.createElement('section');
  box.className = 'ct-ats-box';
  box.setAttribute('aria-label', 'Triagem ATS');

  const render = () => {
    const res = calcularAderenciaATS(item, keywordsAtuais, textoExtra);
    const faixa = res.semCriterios
      ? { rotulo: 'Defina as palavras-chave', cls: 'ct-ats-badge--media' }
      : res.scoreFinal >= 75
        ? { rotulo: 'Alta aderência', cls: 'ct-ats-badge--alta' }
        : res.scoreFinal >= 45
          ? { rotulo: 'Aderência moderada', cls: 'ct-ats-badge--media' }
          : { rotulo: 'Baixa aderência', cls: 'ct-ats-badge--baixa' };

    box.innerHTML = `
      <div class="ct-ats-topo">
        <h3 class="ct-ats-titulo">
          ⚡ Triagem ATS · ${res.semCriterios ? '—' : `${res.scoreFinal}%`}
        </h3>
        <span class="ct-ats-badge ${faixa.cls}">${faixa.rotulo}</span>
      </div>
      <div class="ct-ats-barra-fundo">
        <div class="ct-ats-barra-fill" style="width:${res.semCriterios ? 0 : res.scoreFinal}%"></div>
      </div>
      <div class="ct-ats-metricas">
        <div class="ct-ats-metrica">
          <div class="ct-ats-metrica-topo">
            <span class="ct-ats-metrica-nome">Skills</span>
            <span class="ct-ats-peso-tag">Peso ${res.pesos.skills}%</span>
          </div>
          <div class="ct-ats-metrica-valor">
            <strong>${res.semCriterios ? '—' : `${res.scoreSkills}%`}</strong>
            <span class="ct-ats-metrica-pts">${res.semCriterios ? 'Aguardando critérios' : formatarPts(res.ptsSkills)}</span>
          </div>
        </div>
        <div class="ct-ats-metrica">
          <div class="ct-ats-metrica-topo">
            <span class="ct-ats-metrica-nome">Área / Cargo</span>
            <span class="ct-ats-peso-tag">Peso ${res.pesos.area}%</span>
          </div>
          <div class="ct-ats-metrica-valor">
            <strong>${res.areaMatch}%</strong>
            <span class="ct-ats-metrica-pts">${formatarPts(res.ptsArea)}</span>
          </div>
        </div>
        <div class="ct-ats-metrica">
          <div class="ct-ats-metrica-topo">
            <span class="ct-ats-metrica-nome">Local / Mod.</span>
            <span class="ct-ats-peso-tag">Peso ${res.pesos.local}%</span>
          </div>
          <div class="ct-ats-metrica-valor">
            <strong>${res.localMatch}%</strong>
            <span class="ct-ats-metrica-pts">${formatarPts(res.ptsLocal)}</span>
          </div>
          <div class="ct-ats-nota-metrica">${escapar(res.localDetalhe)}</div>
        </div>
      </div>
      <div class="ct-ats-colunas">
        <div>
          <p class="ct-ats-lista-titulo">Encontradas (${res.encontrados.length})</p>
          <div class="ct-ats-chips">
            ${
              res.semCriterios
                ? '<span class="ct-ats-chip-miss">Informe os critérios abaixo</span>'
                : res.encontrados.length
                  ? res.encontrados.map((k) => `<span class="ct-ats-chip-ok">${escapar(k)}</span>`).join('')
                  : '<span class="ct-ats-chip-miss">Nenhuma</span>'
            }
          </div>
        </div>
        <div>
          <p class="ct-ats-lista-titulo">Faltando (${res.ausentes.length})</p>
          <div class="ct-ats-chips">
            ${
              res.semCriterios
                ? '<span class="ct-ats-chip-miss">—</span>'
                : res.ausentes.length
                  ? res.ausentes.map((k) => `<span class="ct-ats-chip-miss">${escapar(k)}</span>`).join('')
                  : '<span class="ct-ats-chip-ok">Tudo coberto</span>'
            }
          </div>
        </div>
      </div>
      <div class="ct-ats-config">
        <input
          type="text"
          data-ats-input
          value="${escapar(keywordsAtuais.join(', '))}"
          placeholder="Digite as palavras-chave da vaga separadas por vírgula (ex.: SQL, Power BI, DAX)"
        />
        <button type="button" data-ats-aplicar>Recalcular</button>
      </div>
    `;

    const input = box.querySelector('[data-ats-input]');
    const btn = box.querySelector('[data-ats-aplicar]');

    btn?.addEventListener('click', () => {
      const listaKw = String(input?.value || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      keywordsAtuais = listaKw;
      if (listaKw.length) {
        salvos[chaveVaga] = listaKw;
      } else {
        delete salvos[chaveVaga];
      }
      salvarJsonStorage(STORAGE_KEY_ATS_CRITERIOS, salvos);
      render();
      onAtualizar?.();
    });
  };

  render();
  return box;
}

function valorOuTraco(v) {
  if (v === null || v === undefined || v === '') return '—';
  if (Array.isArray(v)) return v.length ? v.join(', ') : '—';
  if (typeof v === 'boolean') return v ? 'Sim' : 'Não';
  return String(v);
}

function formatarDataBR(valor) {
  if (!valor) return '';
  const s = String(valor).trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  return s;
}

function ehUrlSegura(url = '') {
  return /^https?:\/\//i.test(String(url).trim());
}

function formatarPeriodo(inicio, fim, flagAtual = false, textoAtual = 'Atual') {
  const ini = inicio ? formatarDataBR(inicio) : '';
  const f = flagAtual ? textoAtual : (fim ? formatarDataBR(fim) : '');
  return [ini, f].filter(Boolean).join(' - ');
}

function obterRotuloDataEtapa(item) {
  const dataAtualizacao =
    item?.dataAtualizacao ||
    item?.data_atualizacao ||
    item?.raw?.atualizada_em ||
    item?.raw?.data_atualizacao ||
    '';

  if (dataAtualizacao) {
    return `Atualizada em ${formatarDataBR(dataAtualizacao)}`;
  }

  return `Enviada em ${formatarDataBR(item?.dataCandidatura || item?.raw?.data_candidatura || '')}`;
}

function criarBlocoMeusDadosCandidato(item, onRecarregar, metaStatus = '') {
  const wrap = document.createElement('div');
  wrap.className = 'ct-dados-wrap';

  const raw = item?.raw || {};
  const rawCand = raw?.candidato || {};
  const extra = item?.candidato_detalhes || item?.perfil || item?.dados_candidato || {};
  const fonte = { ...rawCand, ...extra };

  const nome = fonte.nome || fonte.nome_completo || item.candidato || '—';
  const email = fonte.email || item.email || '—';
  const telefone = fonte.telefone || fonte.celular || fonte.whatsapp || item.telefone || '—';
  const cpf = fonte.cpf || item.cpf || '—';
  const nascimento = formatarDataBR(fonte.data_nascimento || fonte.nascimento || item.dataNascimento || item.data_nascimento) || '—';

  const linkedin = fonte.linkedin || item.linkedin || '';
  const portfolio = fonte.url_portfolio || fonte.portfolio || fonte.github || fonte.site || item.portfolio || '';
  const curriculoUrl = fonte.curriculo_url || fonte.url_curriculo || item.curriculo_url || '';

  const end = fonte.endereco || {};
  const local = [
    typeof end === 'string'
      ? end
      : [
          [end.logradouro, end.numero].filter(Boolean).join(', '),
          end.complemento,
          end.bairro,
          [end.cidade, end.estado].filter(Boolean).join(' - '),
          end.cep ? `CEP ${String(end.cep).trim()}` : ''
        ].filter(Boolean).join(' · '),
    !fonte.endereco ? item.localizacao : ''
  ].filter(Boolean).join(' · ') || '—';

  const disponibilidade =
    raw.disponibilidade ||
    (item.disponibilidade && item.disponibilidade !== 'Não informada' ? item.disponibilidade : '') ||
    fonte.disponibilidade ||
    'Não informada';

  const pretensao = raw.pretensao_salarial ?? fonte.pretensao_salarial ?? item.pretensao_salarial ?? '—';
  const nomeCurriculo = raw.curriculo?.nome_curriculo || '—';
  const resumo = raw.curriculo?.resumo_profissional || fonte.resumo || fonte.resumo_profissional || item.sobre || '—';

  const habilidades = Array.isArray(rawCand.habilidade) && rawCand.habilidade.length
    ? rawCand.habilidade.map(h => h?.nome_habilidade || h?.nome || h).filter(Boolean)
    : Array.isArray(item.habilidades) ? item.habilidades : [];

  const idiomas = Array.isArray(rawCand.idioma) && rawCand.idioma.length
    ? rawCand.idioma
        .map(i => ({ nome: i?.nome || i?.idioma || '', nivel: i?.proficiencia || i?.nivel || '' }))
        .filter(i => i.nome || i.nivel)
    : [];

  const experiencias = Array.isArray(rawCand.experiencia_profissional) && rawCand.experiencia_profissional.length
    ? rawCand.experiencia_profissional
    : Array.isArray(item.experiencias) ? item.experiencias : [];

  const formacoes = Array.isArray(rawCand.formacao) && rawCand.formacao.length
    ? rawCand.formacao
    : [];

  const cursos = Array.isArray(rawCand.certificado) && rawCand.certificado.length
    ? rawCand.certificado
    : [];

  const barras = document.createElement('div');
  barras.className = 'ct-dados-status-barra';
  barras.innerHTML = `<span>${escapar(metaStatus || 'Dados carregados da candidatura')}</span>`;
  const btnRecarregar = document.createElement('button');
  btnRecarregar.type = 'button';
  btnRecarregar.className = 'ct-dados-btn-recarregar';
  btnRecarregar.textContent = '↻ Atualizar dados';
  btnRecarregar.addEventListener('click', onRecarregar);
  barras.appendChild(btnRecarregar);
  wrap.appendChild(barras);

  const cardPessoal = document.createElement('section');
  cardPessoal.className = 'ct-dados-card';
  cardPessoal.innerHTML = `
    <h3 class="ct-dados-card-titulo">Dados pessoais e contato</h3>
    <div class="ct-dados-grid">
      <div class="ct-dados-item"><span class="ct-dados-rotulo">Nome</span><span class="ct-dados-valor">${escapar(valorOuTraco(nome))}</span></div>
      <div class="ct-dados-item"><span class="ct-dados-rotulo">E-mail</span><span class="ct-dados-valor">${escapar(valorOuTraco(email))}</span></div>
      <div class="ct-dados-item"><span class="ct-dados-rotulo">Telefone</span><span class="ct-dados-valor">${escapar(valorOuTraco(telefone))}</span></div>
      <div class="ct-dados-item"><span class="ct-dados-rotulo">CPF</span><span class="ct-dados-valor">${escapar(valorOuTraco(cpf))}</span></div>
      <div class="ct-dados-item"><span class="ct-dados-rotulo">Nascimento</span><span class="ct-dados-valor">${escapar(valorOuTraco(nascimento))}</span></div>
      <div class="ct-dados-item full"><span class="ct-dados-rotulo">Endereço completo</span><span class="ct-dados-valor">${escapar(local)}</span></div>
    </div>
  `;
  wrap.appendChild(cardPessoal);

  const cardProf = document.createElement('section');
  cardProf.className = 'ct-dados-card';
  cardProf.innerHTML = `
    <h3 class="ct-dados-card-titulo">Perfil profissional e candidatura</h3>
    <div class="ct-dados-grid">
      <div class="ct-dados-item"><span class="ct-dados-rotulo">Currículo enviado</span><span class="ct-dados-valor">${escapar(valorOuTraco(nomeCurriculo))}</span></div>
      <div class="ct-dados-item"><span class="ct-dados-rotulo">Modalidade da vaga</span><span class="ct-dados-valor">${escapar(valorOuTraco(raw.vaga?.modalidade || item.modalidade))}</span></div>
      <div class="ct-dados-item"><span class="ct-dados-rotulo">Pretensão salarial</span><span class="ct-dados-valor">${escapar(valorOuTraco(pretensao))}</span></div>
      <div class="ct-dados-item"><span class="ct-dados-rotulo">Disponibilidade</span><span class="ct-dados-valor">${escapar(valorOuTraco(disponibilidade))}</span></div>
      <div class="ct-dados-item full"><span class="ct-dados-rotulo">Resumo profissional</span><span class="ct-dados-valor">${escapar(valorOuTraco(resumo))}</span></div>
    </div>
  `;
  wrap.appendChild(cardProf);

  const cardSkills = document.createElement('section');
  cardSkills.className = 'ct-dados-card';
  cardSkills.innerHTML = `
    <h3 class="ct-dados-card-titulo">Habilidades e idiomas</h3>
    <div class="ct-dados-grid">
      <div class="ct-dados-item full">
        <span class="ct-dados-rotulo">Habilidades</span>
        <div class="ct-dados-chips">
          ${habilidades.length ? habilidades.map(h => `<span class="ct-dados-chip">${escapar(String(h))}</span>`).join('') : '<span class="ct-dados-valor">—</span>'}
        </div>
      </div>
      <div class="ct-dados-item full">
        <span class="ct-dados-rotulo">Idiomas</span>
        ${idiomas.length
          ? `<ul class="ct-dados-lista">${idiomas.map(i => `<li><strong>${escapar(i.nome)}</strong>${i.nivel ? ` — ${escapar(i.nivel)}` : ''}</li>`).join('')}</ul>`
          : '<span class="ct-dados-valor">—</span>'}
      </div>
    </div>
  `;
  wrap.appendChild(cardSkills);

  const cardHist = document.createElement('section');
  cardHist.className = 'ct-dados-card';
  cardHist.innerHTML = `
    <h3 class="ct-dados-card-titulo">Experiências profissionais, formação e cursos</h3>
    <div class="ct-dados-grid">
      <div class="ct-dados-item full">
        <span class="ct-dados-rotulo">Experiências</span>
        ${experiencias.length
          ? `<ul class="ct-dados-lista">${experiencias.map(e => {
              const periodo = formatarPeriodo(e.data_inicio, e.data_fim, Boolean(e.emprego_atual), 'Trabalho atual');
              const desc = e.descricao_experiencia || e.descricao || e.resumo || '';
              return `<li><strong>${escapar(e.cargo || '')}</strong>${e.empresa ? ` · ${escapar(e.empresa)}` : ''}${e.tipo_contrato ? ` (${escapar(e.tipo_contrato)})` : ''}${periodo ? ` — ${escapar(periodo)}` : ''}${desc ? `<div style="margin-top:2px;color:#475569;">${escapar(desc)}</div>` : ''}</li>`;
            }).join('')}</ul>`
          : '<span class="ct-dados-valor">—</span>'}
      </div>
      <div class="ct-dados-item full">
        <span class="ct-dados-rotulo">Formação acadêmica</span>
        ${formacoes.length
          ? `<ul class="ct-dados-lista">${formacoes.map(f => {
              const periodo = formatarPeriodo(f.data_inicio, f.data_fim, String(f.status_formacao || '').toLowerCase() === 'em andamento' && !f.data_fim, 'Cursando');
              return `<li><strong>${escapar(f.curso || '')}</strong>${f.nivel ? ` (${escapar(f.nivel)})` : ''}${f.instituicao ? ` · ${escapar(f.instituicao)}` : ''}${f.status_formacao ? ` — ${escapar(f.status_formacao)}` : ''}${periodo ? ` (${escapar(periodo)})` : ''}</li>`;
            }).join('')}</ul>`
          : '<span class="ct-dados-valor">—</span>'}
      </div>
      <div class="ct-dados-item full">
        <span class="ct-dados-rotulo">Cursos e certificados</span>
        ${cursos.length
          ? `<ul class="ct-dados-lista">${cursos.map(c => {
              const titulo = c.nome_certificado || c.nome || c.titulo || '';
              const periodo = formatarPeriodo(c.data_inicio, c.data_fim, Boolean(c.data_inicio && !c.data_fim), 'Cursando');
              return `<li><strong>${escapar(titulo)}</strong>${c.tipo ? ` (${escapar(c.tipo)})` : ''}${c.instituicao ? ` · ${escapar(c.instituicao)}` : ''}${periodo ? ` — ${escapar(periodo)}` : ''}</li>`;
            }).join('')}</ul>`
          : '<span class="ct-dados-valor">—</span>'}
      </div>
    </div>
  `;
  wrap.appendChild(cardHist);

  const links = [
    { rotulo: 'LinkedIn', url: linkedin },
    { rotulo: 'Portfólio / GitHub', url: portfolio },
    { rotulo: 'Currículo', url: curriculoUrl }
  ].filter(l => ehUrlSegura(l.url));

  const cardLinks = document.createElement('section');
  cardLinks.className = 'ct-dados-card';
  cardLinks.innerHTML = `
    <h3 class="ct-dados-card-titulo">Links e arquivos</h3>
    <div class="ct-dados-grid">
      ${links.length
        ? links.map(l => `
          <div class="ct-dados-item">
            <span class="ct-dados-rotulo">${escapar(l.rotulo)}</span>
            <a class="ct-dados-link" href="${escapar(l.url)}" target="_blank" rel="noopener noreferrer">${escapar(l.url)}</a>
          </div>
        `).join('')
        : '<div class="ct-dados-item full"><span class="ct-dados-valor">Nenhum link externo informado.</span></div>'}
    </div>
  `;
  wrap.appendChild(cardLinks);

  return wrap;
}

function obterIniciais(nome = '') {
  return nome
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase() || '')
    .join('');
}

function classeBadgeStatus(status) {
  switch (status) {
    case 'Nova':
      return 'badge-status badge-nova';
    case 'Aprovado na etapa':
    case 'Agendada':
      return 'badge-status badge-positivo';
    default:
      return 'badge-status';
  }
}

export function renderCandidaturasRecebidasRecrutador(lista = []) {
  aplicarEstiloCandidaturasRecebidas();

  const wrapper = document.createElement('div');
  wrapper.className = 'pagina-layout-dashboard';

  const sidebar =
    typeof criarSidebar === 'function'
      ? criarSidebar('recrutador', nomeUsuario())
      : document.createElement('aside');

  if (typeof criarSidebar !== 'function') {
    sidebar.className = 'sidebar';
    sidebar.innerHTML = `
      <div class="sidebar-topo">
        <span class="logo-marca">Conecta <strong>Talent</strong></span>
      </div>
      <nav class="sidebar-menu">
        <a href="#dashboard-recrutador" class="sidebar-link">Dashboard</a>
        <a href="#vagas" class="sidebar-link">Vagas</a>
        <a href="#banco-de-talentos" class="sidebar-link">Banco de Talentos</a>
        <a href="#candidaturas-recebidas" class="sidebar-link ativo">Candidaturas — Recebidas</a>
        <a href="#perfil" class="sidebar-link">Perfil</a>
      </nav>
    `;
  }

  const main = document.createElement('main');
  main.className = 'conteudo-principal candidaturas-recebidas-page';

  main.innerHTML = `
    <header class="cand-cabecalho">
      <div>
        <h1 class="cand-titulo">Candidaturas recebidas</h1>
        <p class="cand-subtitulo">Acompanhe os candidatos inscritos nas vagas sob sua responsabilidade.</p>
      </div>
    </header>

    <section class="cand-filtros-card" aria-label="Filtros de candidaturas">
      <div class="cand-busca-box">
        <span class="cand-busca-icone" aria-hidden="true">
          <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="7"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
        </span>
        <input
          type="search"
          id="filtroBuscaCandidatura"
          class="cand-input-busca"
          placeholder="Buscar por candidato, título da vaga ou habilidade..."
        />
      </div>

      <select id="filtroVaga" class="cand-select" aria-label="Filtrar por vaga">
        <option value="todas">Vaga: Todas</option>
      </select>

      <select id="filtroEtapa" class="cand-select" aria-label="Filtrar por etapa">
        <option value="todas">Etapa: Todas</option>
      </select>

      <select id="filtroStatus" class="cand-select" aria-label="Filtrar por status">
        <option value="todos">Status: Todos</option>
      </select>

      <button type="button" id="btnLimparFiltrosCand" class="cand-btn-limpar">
        ↻ Limpar
      </button>
    </section>

    <section class="cand-tabela-card">
      <div class="cand-tabela-responsiva">
        <table class="cand-tabela">
          <thead>
            <tr>
              <th class="col-check"><input type="checkbox" id="selecionarTodasCand" aria-label="Selecionar todas as candidaturas" /></th>
              <th>Candidato</th>
              <th>Título da vaga</th>
              <th>Localização</th>
              <th>Habilidades</th>
              <th>Etapa / Data</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody id="corpoTabelaCandidaturas"></tbody>
        </table>
      </div>

      <footer class="cand-rodape-paginacao">
        <span id="textoResumoPaginacao" class="cand-resumo-paginacao"></span>

        <div class="cand-controles-paginacao">
          <label for="itensPorPaginaCand" class="cand-label-por-pagina">Itens por página:</label>
          <select id="itensPorPaginaCand" class="cand-select-pagina">
            <option value="6" selected>6</option>
            <option value="10">10</option>
            <option value="20">20</option>
          </select>

          <div class="cand-botoes-pagina">
            <button type="button" id="btnPaginaAnteriorCand" class="cand-btn-pag" aria-label="Página anterior">&lt;</button>
            <span id="indicadorPaginaCand" class="cand-pag-atual">1</span>
            <button type="button" id="btnProximaPaginaCand" class="cand-btn-pag" aria-label="Próxima página">&gt;</button>
          </div>
        </div>
      </footer>
    </section>
  `;

  const modalBackdrop = document.createElement('div');
  modalBackdrop.className = 'ct-modal-cand-backdrop';
  modalBackdrop.innerHTML = `
    <div class="ct-modal-cand-dialog" role="dialog" aria-modal="true" aria-label="Gerenciar candidatura">
      <div class="ct-modal-cand-topo">
        <div>
          <h2 class="ct-modal-cand-titulo" data-modal-titulo>Gerenciar candidatura</h2>
          <p class="ct-modal-cand-sub" data-modal-sub></p>
        </div>
        <button type="button" class="ct-modal-cand-fechar" aria-label="Fechar">&times;</button>
      </div>
      <div class="ct-modal-abas" role="tablist">
        <button type="button" class="ct-modal-aba ativa" role="tab" data-aba="triagem">Triagem ATS</button>
        <button type="button" class="ct-modal-aba" role="tab" data-aba="processo">Processo</button>
        <button type="button" class="ct-modal-aba" role="tab" data-aba="avaliacao">Avaliação</button>
        <button type="button" class="ct-modal-aba" role="tab" data-aba="entrevistas">Entrevistas</button>
        <button type="button" class="ct-modal-aba" role="tab" data-aba="dados">Dados do Candidato</button>
      </div>
      <div class="ct-modal-cand-corpo" data-modal-corpo></div>
    </div>
  `;

  wrapper.append(sidebar, main, modalBackdrop);

  const estado = {
    busca: '',
    vaga: 'todas',
    etapa: 'todas',
    status: 'todos',
    paginaAtual: 1,
    itensPorPagina: 6,
    selecionadaId: null,
    abaAtiva: 'triagem'
  };

  const inputBusca = main.querySelector('#filtroBuscaCandidatura');
  const selectVaga = main.querySelector('#filtroVaga');
  const selectEtapa = main.querySelector('#filtroEtapa');
  const selectStatus = main.querySelector('#filtroStatus');
  const btnLimpar = main.querySelector('#btnLimparFiltrosCand');
  const selectPorPagina = main.querySelector('#itensPorPaginaCand');
  const btnAnterior = main.querySelector('#btnPaginaAnteriorCand');
  const btnProxima = main.querySelector('#btnProximaPaginaCand');
  const indicadorPagina = main.querySelector('#indicadorPaginaCand');
  const textoResumo = main.querySelector('#textoResumoPaginacao');
  const tbody = main.querySelector('#corpoTabelaCandidaturas');
  const modalTitulo = modalBackdrop.querySelector('[data-modal-titulo]');
  const modalSub = modalBackdrop.querySelector('[data-modal-sub]');
  const modalCorpo = modalBackdrop.querySelector('[data-modal-corpo]');
  const abasModal = Array.from(modalBackdrop.querySelectorAll('[data-aba]'));

  const fecharModal = () => {
    modalBackdrop.classList.remove('aberto');
    estado.selecionadaId = null;
    renderizarTabela();
  };

  const onKeyDownModal = (e) => {
    if (e.key === 'Escape' && modalBackdrop.classList.contains('aberto')) {
      fecharModal();
    }
  };
  document.addEventListener('keydown', onKeyDownModal);

  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop || e.target.closest('.ct-modal-cand-fechar')) {
      fecharModal();
    }
  });

  function filtrarCandidaturas() {
    const termo = estado.busca.trim().toLowerCase();

    return lista.filter((item) => {
      const correspondeBusca =
        !termo ||
        String(item.candidato || '').toLowerCase().includes(termo) ||
        String(item.cargoDesejado || '').toLowerCase().includes(termo) ||
        String(item.tituloVaga || '').toLowerCase().includes(termo) ||
        (Array.isArray(item.habilidades) && item.habilidades.some((h) => h.toLowerCase().includes(termo)));

      const correspondeVaga = estado.vaga === 'todas' || item.tituloVaga === estado.vaga;
      const correspondeEtapa = estado.etapa === 'todas' || item.etapa === estado.etapa;
      const correspondeStatus = estado.status === 'todos' || item.status === estado.status;

      return correspondeBusca && correspondeVaga && correspondeEtapa && correspondeStatus;
    });
  }

  function renderizarTabela() {
    const filtrados = filtrarCandidaturas();
    const totalItens = filtrados.length;
    const totalPaginas = Math.max(1, Math.ceil(totalItens / estado.itensPorPagina));

    if (estado.paginaAtual > totalPaginas) {
      estado.paginaAtual = totalPaginas;
    }

    const inicio = (estado.paginaAtual - 1) * estado.itensPorPagina;
    const fim = inicio + estado.itensPorPagina;
    const paginaItens = filtrados.slice(inicio, fim);

    if (paginaItens.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" class="cand-estado-vazio">
            Nenhuma candidatura encontrada com os filtros selecionados.
          </td>
        </tr>
      `;
    } else {
      tbody.innerHTML = paginaItens
        .map((item) => {
          const skills = Array.isArray(item.habilidades) ? item.habilidades : [];
          const visiveis = skills.slice(0, 3);
          const extras = skills.length - visiveis.length;
          const selecionada = Number(item.id) === Number(estado.selecionadaId);

          return `
            <tr data-candidatura-id="${item.id}" class="${selecionada ? 'linha-selecionada' : ''}">
              <td class="col-check">
                <input type="checkbox" class="check-candidatura" aria-label="Selecionar ${escapar(item.candidato)}" />
              </td>
              <td>
                <div class="cand-pessoa">
                  <span class="cand-avatar">${escapar(obterIniciais(item.candidato))}</span>
                  <div class="cand-pessoa-info">
                    <strong class="cand-nome">${escapar(item.candidato)}</strong>
                    <span class="cand-cargo-sub">${escapar(item.cargoDesejado || '')}</span>
                  </div>
                </div>
              </td>
              <td>
                <div class="cand-vaga-col">
                  <strong class="cand-vaga-titulo">${escapar(item.tituloVaga)}</strong>
                  <span class="cand-vaga-area">${escapar(item.area || '')}</span>
                </div>
              </td>
              <td>
                <div class="cand-local-col">
                  <span class="cand-local-cidade">${escapar(item.localizacao || '')}</span>
                  <span class="cand-local-mod">${escapar(item.modalidade || '')}</span>
                </div>
              </td>
              <td>
                <div class="cand-skills-lista">
                  ${visiveis.map((skill) => `<span class="cand-skill-chip">${escapar(skill)}</span>`).join('')}
                  ${extras > 0 ? `<span class="cand-skill-chip mais">+${extras}</span>` : ''}
                </div>
              </td>
              <td>
                <div class="cand-etapa-col">
                  <strong class="cand-etapa-nome">${escapar(item.etapa)}</strong>
                  <span class="cand-data-envio">${escapar(obterRotuloDataEtapa(item))}</span>
                </div>
              </td>
              <td>
                <span class="${classeBadgeStatus(item.status)}">${escapar(item.status)}</span>
              </td>
            </tr>
          `;
        })
        .join('');
    }

    const exibindoInicio = totalItens === 0 ? 0 : inicio + 1;
    const exibindoFim = Math.min(fim, totalItens);
    textoResumo.textContent = `Mostrando ${exibindoInicio} a ${exibindoFim} de ${totalItens} candidaturas`;
    indicadorPagina.textContent = String(estado.paginaAtual);
    btnAnterior.disabled = estado.paginaAtual <= 1;
    btnProxima.disabled = estado.paginaAtual >= totalPaginas;
  }

  const recarregarListaEAtualizar = async (id, mensagem = '') => {
    lista.splice(0, lista.length, ...await carregarCandidaturas());
    renderizarTabela();
    const atualizado = lista.find(c => Number(c.id) === Number(id));
    if (atualizado && modalBackdrop.classList.contains('aberto')) {
      renderizarModalAba(atualizado, id);
    }
    if (mensagem) {
      mostrarToast(mensagem);
    }
  };

  function montarAcaoIsolada(criarBlocoFn, item, id, mensagemSucesso = '') {
    const wrap = document.createElement('div');
    wrap.className = 'ct-acoes-originais';
    wrap.append(criarBlocoFn(item, () => recarregarListaEAtualizar(id, mensagemSucesso)));
    aplicarEstiloBotoesAcoes(wrap);
    return wrap;
  }

  function renderizarModalAba(item, id, statusTexto = '') {
    abasModal.forEach(btn => {
      btn.classList.toggle('ativa', btn.dataset.aba === estado.abaAtiva);
    });

    if (estado.abaAtiva === 'dados') {
      const blocoDados = criarBlocoMeusDadosCandidato(
        item,
        async () => {
          await recarregarListaEAtualizar(id, 'Dados do candidato atualizados!');
        },
        statusTexto || 'Exibindo dados completos do candidato'
      );
      modalCorpo.replaceChildren(blocoDados);
      return;
    }

    if (estado.abaAtiva === 'processo') {
      modalCorpo.replaceChildren(
        montarAcaoIsolada(
          criarBlocoProcessoCandidatura,
          item,
          id,
          'Situação e etapa atualizadas com sucesso!'
        )
      );
      return;
    }

    if (estado.abaAtiva === 'avaliacao') {
      modalCorpo.replaceChildren(
        montarAcaoIsolada(
          criarBlocoAvaliacoesCandidatura,
          item,
          id,
          'Avaliação registrada com sucesso!'
        )
      );
      return;
    }

    if (estado.abaAtiva === 'entrevistas') {
      modalCorpo.replaceChildren(
        montarAcaoIsolada(
          criarBlocoEntrevistasCandidatura,
          item,
          id,
          'Agenda de entrevista atualizada!'
        )
      );
      return;
    }

    const atsBox = criarBlocoMiniATS(item);
    const cvWrap = document.createElement('div');
    cvWrap.className = 'ct-acoes-originais';
    cvWrap.append(criarBlocoCurriculoCandidatura(item));
    aplicarEstiloBotoesAcoes(cvWrap);
    modalCorpo.replaceChildren(atsBox, cvWrap);
  }

  abasModal.forEach(btn => {
    btn.addEventListener('click', () => {
      estado.abaAtiva = btn.dataset.aba;
      const item = lista.find(c => Number(c.id) === Number(estado.selecionadaId));
      if (!item) return;
      renderizarModalAba(item, item.id);
    });
  });

  inputBusca.addEventListener('input', (e) => {
    estado.busca = e.target.value;
    estado.paginaAtual = 1;
    renderizarTabela();
  });

  selectVaga.addEventListener('change', (e) => {
    estado.vaga = e.target.value;
    estado.paginaAtual = 1;
    renderizarTabela();
  });

  selectEtapa.addEventListener('change', (e) => {
    estado.etapa = e.target.value;
    estado.paginaAtual = 1;
    renderizarTabela();
  });

  selectStatus.addEventListener('change', (e) => {
    estado.status = e.target.value;
    estado.paginaAtual = 1;
    renderizarTabela();
  });

  btnLimpar.addEventListener('click', () => {
    estado.busca = '';
    estado.vaga = 'todas';
    estado.etapa = 'todas';
    estado.status = 'todos';
    estado.paginaAtual = 1;

    inputBusca.value = '';
    selectVaga.value = 'todas';
    selectEtapa.value = 'todas';
    selectStatus.value = 'todos';
    renderizarTabela();
  });

  selectPorPagina.addEventListener('change', (e) => {
    estado.itensPorPagina = Number(e.target.value) || 6;
    estado.paginaAtual = 1;
    renderizarTabela();
  });

  btnAnterior.addEventListener('click', () => {
    if (estado.paginaAtual > 1) {
      estado.paginaAtual -= 1;
      renderizarTabela();
    }
  });

  btnProxima.addEventListener('click', () => {
    const totalPaginas = Math.max(
      1,
      Math.ceil(filtrarCandidaturas().length / estado.itensPorPagina)
    );
    if (estado.paginaAtual < totalPaginas) {
      estado.paginaAtual += 1;
      renderizarTabela();
    }
  });

  opcoes(selectVaga, lista.map(c => c.tituloVaga));
  opcoes(selectEtapa, lista.map(c => c.etapa));
  opcoes(selectStatus, lista.map(c => c.status));

  tbody.addEventListener('click', e => {
    if (e.target.closest('input')) return;
    const id = Number(e.target.closest('tr')?.dataset.candidaturaId);
    const item = lista.find(c => c.id === id);
    if (!item) return;

    estado.selecionadaId = id;
    estado.abaAtiva = 'triagem';
    modalTitulo.textContent = `Gerenciar · ${item.candidato}`;
    modalSub.textContent = `${item.tituloVaga}${item.localizacao ? ` · ${item.localizacao}` : ''}`;
    renderizarModalAba(item, id);
    modalBackdrop.classList.add('aberto');
    renderizarTabela();
  });

  renderizarTabela();
  return wrapper;
}