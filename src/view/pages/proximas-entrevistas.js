import { criarSidebar } from '../components/sidebar.js';
import { criarAcoesCandidatura } from '../components/acoes-candidatura.js';
import { perfil, nomeUsuario, carregarCandidaturas, escapar } from '../utils/painelDados.js';

const ID_ESTILO_AGENDA_CAL = 'ct-estilo-proximas-entrevistas-cal-v2-padronizado';

function aplicarEstiloAgendaCalendario() {
  let style = document.getElementById(ID_ESTILO_AGENDA_CAL);
  if (!style) {
    style = document.createElement('style');
    style.id = ID_ESTILO_AGENDA_CAL;
    document.head.appendChild(style);
  }

  style.textContent = `
    .pagina-layout-dashboard .conteudo-principal.agenda-entrevistas-page {
      flex: 1;
      min-width: 0;
      padding: 32px 40px;
      background: #f8fafc;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #1e293b;
    }

    /* Reset do header para ficar igual ao candidaturas-recebidas-page */
    .agenda-entrevistas-page .agenda-cabecalho {
      display: block !important;
      margin: 0 0 20px !important;
      padding: 0 !important;
      background: transparent !important;
      border: none !important;
      border-radius: 0 !important;
      box-shadow: none !important;
      text-align: left !important;
    }

    .agenda-entrevistas-page .agenda-titulo {
      margin: 0;
      font-size: 28px;
      line-height: 1.2;
      font-weight: 700;
      color: #0f172a;
      letter-spacing: -0.02em;
    }

    .agenda-entrevistas-page .agenda-subtitulo {
      margin: 6px 0 0;
      font-size: 14px;
      color: #64748b;
    }

    /* Barra superior no mesmo padrão de .cand-filtros-card */
    .agenda-entrevistas-page .agenda-barra-topo {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 14px;
      margin-bottom: 16px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
    }

    .agenda-entrevistas-page .agenda-nav-mes {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .agenda-entrevistas-page .agenda-btn-nav,
    .agenda-entrevistas-page .agenda-btn-hoje {
      height: 38px;
      padding: 0 12px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      background: #ffffff;
      color: #0f172a;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }

    .agenda-entrevistas-page .agenda-btn-nav:hover,
    .agenda-entrevistas-page .agenda-btn-hoje:hover {
      background: #f1f5f9;
    }

    .agenda-entrevistas-page .agenda-btn-nav:focus,
    .agenda-entrevistas-page .agenda-btn-hoje:focus,
    .agenda-entrevistas-page .agenda-select:focus {
      border-color: #1d4ed8;
      outline: none;
      box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.12);
    }

    .agenda-entrevistas-page .agenda-mes-label {
      min-width: 170px;
      text-align: center;
      font-size: 15px;
      font-weight: 700;
      color: #0f172a;
      text-transform: capitalize;
    }

    .agenda-entrevistas-page .agenda-controles-dir {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
    }

    .agenda-entrevistas-page .agenda-select {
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

    .agenda-entrevistas-page .agenda-contador {
      font-size: 12.5px;
      color: #64748b;
      font-weight: 500;
    }

    /* Card do calendário (mantendo estrutura intacta) */
    .agenda-entrevistas-page .agenda-cal-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      box-shadow: 0 8px 24px rgba(15, 23, 42, 0.05);
      overflow: hidden;
      margin-bottom: 18px;
    }

    .agenda-entrevistas-page .agenda-dias-semana {
      display: grid;
      grid-template-columns: repeat(7, minmax(0, 1fr));
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
    }

    .agenda-entrevistas-page .agenda-dia-semana {
      padding: 12px 8px;
      text-align: center;
      font-size: 11.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #64748b;
    }

    .agenda-entrevistas-page .agenda-grade-dias {
      display: grid;
      grid-template-columns: repeat(7, minmax(0, 1fr));
    }

    .agenda-entrevistas-page .agenda-celula-dia {
      min-height: 108px;
      padding: 8px;
      border-right: 1px solid #f1f5f9;
      border-bottom: 1px solid #f1f5f9;
      display: flex;
      flex-direction: column;
      gap: 4px;
      cursor: pointer;
      background: #ffffff;
      transition: background-color 0.15s ease;
    }

    .agenda-entrevistas-page .agenda-celula-dia:nth-child(7n) {
      border-right: none;
    }

    .agenda-entrevistas-page .agenda-celula-dia:hover {
      background: #f8fafc;
    }

    .agenda-entrevistas-page .agenda-celula-dia.fora-mes {
      background: #f8fafc;
      color: #94a3b8;
    }

    .agenda-entrevistas-page .agenda-celula-dia.selecionada {
      background: #eff6ff;
      box-shadow: inset 0 0 0 2px #1d4ed8;
    }

    .agenda-entrevistas-page .agenda-num-dia {
      align-self: flex-start;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 24px;
      height: 24px;
      padding: 0 6px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      color: #0f172a;
    }

    .agenda-entrevistas-page .agenda-celula-dia.fora-mes .agenda-num-dia {
      color: #94a3b8;
      font-weight: 500;
    }

    .agenda-entrevistas-page .agenda-celula-dia.hoje .agenda-num-dia {
      background: #1d4ed8;
      color: #ffffff;
    }

    .agenda-entrevistas-page .agenda-evento-pill {
      display: block;
      width: 100%;
      padding: 3px 6px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      text-align: left;
    }

    .agenda-entrevistas-page .agenda-evento-pill.agendada {
      background: #dcfce7;
      color: #166534;
      border: 1px solid #86efac;
    }

    .agenda-entrevistas-page .agenda-evento-pill.cancelada {
      background: #fef2f2;
      color: #b91c1c;
      border: 1px solid #fecaca;
    }

    .agenda-entrevistas-page .agenda-dia-painel {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 18px 20px;
      box-shadow: 0 8px 24px rgba(15, 23, 42, 0.05);
    }

    .agenda-entrevistas-page .agenda-dia-cabecalho {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 12px;
      padding-bottom: 10px;
      border-bottom: 1px solid #e2e8f0;
    }

    .agenda-entrevistas-page .agenda-dia-titulo {
      margin: 0;
      font-size: 15px;
      font-weight: 700;
      color: #0f172a;
      text-transform: capitalize;
    }

    .agenda-entrevistas-page .agenda-lista {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .agenda-entrevistas-page .agenda-card {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      padding: 14px 16px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
    }

    .agenda-entrevistas-page .agenda-card.ativo {
      border-color: #1d4ed8;
      background: #eff6ff;
    }

    .agenda-entrevistas-page .agenda-card-info {
      min-width: 0;
      flex: 1;
    }

    .agenda-entrevistas-page .agenda-card-topo {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-bottom: 4px;
    }

    .agenda-entrevistas-page .agenda-card-titulo {
      font-size: 13.5px;
      font-weight: 700;
      color: #0f172a;
    }

    .agenda-entrevistas-page .agenda-badge {
      display: inline-flex;
      align-items: center;
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 700;
    }

    .agenda-entrevistas-page .agenda-badge--agendada {
      background: #dcfce7;
      color: #166534;
      border: 1px solid #86efac;
    }

    .agenda-entrevistas-page .agenda-badge--cancelada {
      background: #fef2f2;
      color: #b91c1c;
      border: 1px solid #fecaca;
    }

    .agenda-entrevistas-page .agenda-card-meta {
      margin: 0;
      font-size: 12.5px;
      color: #64748b;
      overflow-wrap: anywhere;
      word-break: break-word;
    }

    .agenda-entrevistas-page .agenda-btn-gerenciar {
      height: 36px;
      padding: 0 14px;
      border: 1px solid #1d4ed8;
      border-radius: 8px;
      background: #1d4ed8;
      color: #ffffff;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
    }

    .agenda-entrevistas-page .agenda-btn-gerenciar:hover {
      background: #1e40af;
    }

    .agenda-entrevistas-page .agenda-detalhe {
      margin-top: 18px;
    }

    .agenda-entrevistas-page .agenda-detalhe-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 20px 24px;
      box-shadow: 0 8px 24px rgba(15, 23, 42, 0.05);
    }

    .agenda-entrevistas-page .agenda-detalhe-topo {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 14px;
      padding-bottom: 12px;
      border-bottom: 1px solid #e2e8f0;
    }

    .agenda-entrevistas-page .agenda-detalhe-titulo {
      margin: 0;
      font-size: 16px;
      font-weight: 700;
      color: #0f172a;
    }

    .agenda-entrevistas-page .agenda-btn-fechar {
      height: 32px;
      padding: 0 12px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      background: #f8fafc;
      color: #334155;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
    }

    .agenda-entrevistas-page .agenda-btn-fechar:hover {
      background: #f1f5f9;
      color: #0f172a;
    }

    .agenda-entrevistas-page .agenda-vazio {
      padding: 20px 12px;
      text-align: center;
      color: #64748b;
      font-size: 13.5px;
    }

    @media (max-width: 960px) {
      .pagina-layout-dashboard .conteudo-principal.agenda-entrevistas-page {
        padding: 20px 16px 28px;
      }

      .agenda-entrevistas-page .agenda-celula-dia {
        min-height: 76px;
        padding: 6px;
      }
    }
  `;
}

function aplicarEstiloBotoesAcoes(container) {
  const botoes = Array.from(container.querySelectorAll('button'));
  for (const btn of botoes) {
    const texto = (btn.textContent || '').trim().toLowerCase();

    btn.style.removeProperty('background');
    btn.style.removeProperty('border-color');
    btn.style.removeProperty('color');

    if (texto.includes('agendar')) {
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

function chaveDataLocal(data) {
  const d = data instanceof Date ? data : new Date(data);
  if (Number.isNaN(d.getTime())) return '';
  const ano = d.getFullYear();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

export function renderProximasEntrevistas(lista = []) {
  aplicarEstiloAgendaCalendario();

  let dados = Array.isArray(lista) ? [...lista] : [];
  const hoje = new Date();
  let anoAtual = hoje.getFullYear();
  let mesAtual = hoje.getMonth();
  let diaSelecionadoChave = chaveDataLocal(hoje);
  let candidaturaSelecionadaId = null;

  const pagina = document.createElement('div');
  pagina.className = 'pagina-layout-dashboard';
  pagina.append(criarSidebar(perfil(), nomeUsuario()));

  const main = document.createElement('main');
  main.className = 'conteudo-principal agenda-entrevistas-page';
  pagina.append(main);

  const cabecalho = document.createElement('header');
  cabecalho.className = 'agenda-cabecalho';
  cabecalho.innerHTML = `
    <h1 class="agenda-titulo">Agenda de entrevistas</h1>
    <p class="agenda-subtitulo">Acompanhe suas entrevistas agendadas</p>
  `;
  main.append(cabecalho);

  const barraTopo = document.createElement('section');
  barraTopo.className = 'agenda-barra-topo';
  barraTopo.setAttribute('aria-label', 'Navegação e filtros do calendário');

  const navMes = document.createElement('div');
  navMes.className = 'agenda-nav-mes';

  const btnPrev = document.createElement('button');
  btnPrev.type = 'button';
  btnPrev.className = 'agenda-btn-nav';
  btnPrev.textContent = '<';
  btnPrev.setAttribute('aria-label', 'Mês anterior');

  const mesLabel = document.createElement('span');
  mesLabel.className = 'agenda-mes-label';

  const btnNext = document.createElement('button');
  btnNext.type = 'button';
  btnNext.className = 'agenda-btn-nav';
  btnNext.textContent = '>';
  btnNext.setAttribute('aria-label', 'Próximo mês');

  const btnHoje = document.createElement('button');
  btnHoje.type = 'button';
  btnHoje.className = 'agenda-btn-hoje';
  btnHoje.textContent = 'Hoje';

  navMes.append(btnPrev, mesLabel, btnNext, btnHoje);

  const controlesDir = document.createElement('div');
  controlesDir.className = 'agenda-controles-dir';

  const filtro = document.createElement('select');
  filtro.className = 'agenda-select';
  filtro.setAttribute('aria-label', 'Filtrar entrevistas por status');
  for (const s of ['Todas', 'Agendada', 'Cancelada']) {
    filtro.add(new Option(s, s));
  }

  const contador = document.createElement('span');
  contador.className = 'agenda-contador';

  controlesDir.append(filtro, contador);
  barraTopo.append(navMes, controlesDir);
  main.append(barraTopo);

  const calCard = document.createElement('section');
  calCard.className = 'agenda-cal-card';
  calCard.setAttribute('aria-label', 'Calendário de entrevistas');

  const diasSemana = document.createElement('div');
  diasSemana.className = 'agenda-dias-semana';
  for (const nomeDia of ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']) {
    const el = document.createElement('div');
    el.className = 'agenda-dia-semana';
    el.textContent = nomeDia;
    diasSemana.append(el);
  }

  const gradeDias = document.createElement('div');
  gradeDias.className = 'agenda-grade-dias';
  calCard.append(diasSemana, gradeDias);
  main.append(calCard);

  const diaPainel = document.createElement('section');
  diaPainel.className = 'agenda-dia-painel';

  const diaCabecalho = document.createElement('div');
  diaCabecalho.className = 'agenda-dia-cabecalho';

  const diaTitulo = document.createElement('h2');
  diaTitulo.className = 'agenda-dia-titulo';

  const diaContador = document.createElement('span');
  diaContador.className = 'agenda-contador';

  diaCabecalho.append(diaTitulo, diaContador);

  const corpo = document.createElement('div');
  corpo.className = 'agenda-lista';

  diaPainel.append(diaCabecalho, corpo);
  main.append(diaPainel);

  const detalhe = document.createElement('aside');
  detalhe.className = 'agenda-detalhe';
  main.append(detalhe);

  function montarDetalhe(candidatura) {
    const cardDetalhe = document.createElement('div');
    cardDetalhe.className = 'agenda-detalhe-card';

    const topo = document.createElement('div');
    topo.className = 'agenda-detalhe-topo';

    const tituloDetalhe = document.createElement('h2');
    tituloDetalhe.className = 'agenda-detalhe-titulo';
    tituloDetalhe.textContent = `Gerenciar · ${candidatura.candidatoNome || candidatura.candidato || 'Candidato'}`;

    const btnFechar = document.createElement('button');
    btnFechar.type = 'button';
    btnFechar.className = 'agenda-btn-fechar';
    btnFechar.textContent = 'Fechar';
    btnFechar.addEventListener('click', () => {
      candidaturaSelecionadaId = null;
      detalhe.replaceChildren();
      render();
    });

    topo.append(tituloDetalhe, btnFechar);

    const acoesWrap = document.createElement('div');
    acoesWrap.className = 'ct-acoes-originais';
    acoesWrap.append(
      criarAcoesCandidatura(candidatura, async () => {
        dados = await carregarCandidaturas();
        const atualizada = dados.find(
          (c) => String(c.id ?? c.id_candidatura) === String(candidaturaSelecionadaId)
        );
        render();
        if (atualizada) {
          detalhe.replaceChildren(montarDetalhe(atualizada));
        } else {
          candidaturaSelecionadaId = null;
          detalhe.replaceChildren();
        }
      })
    );
    aplicarEstiloBotoesAcoes(acoesWrap);

    cardDetalhe.append(topo, acoesWrap);
    return cardDetalhe;
  }

  function render() {
    const rows = dados
      .flatMap((c) => (c.raw?.entrevista || []).map((e) => ({ c, e })))
      .filter(({ e }) => filtro.value === 'Todas' || e.status === filtro.value)
      .sort((a, b) => new Date(a.e.inicio) - new Date(b.e.inicio));

    const porDia = new Map();
    for (const row of rows) {
      const chave = chaveDataLocal(row.e.inicio);
      if (!chave) continue;
      if (!porDia.has(chave)) porDia.set(chave, []);
      porDia.get(chave).push(row);
    }

    mesLabel.textContent = new Date(anoAtual, mesAtual, 1).toLocaleDateString('pt-BR', {
      month: 'long',
      year: 'numeric'
    });

    const eventosNoMes = rows.filter(({ e }) => {
      const d = new Date(e.inicio);
      return d.getFullYear() === anoAtual && d.getMonth() === mesAtual;
    });
    contador.textContent = `${eventosNoMes.length} ${eventosNoMes.length === 1 ? 'entrevista no mês' : 'entrevistas no mês'}`;

    gradeDias.replaceChildren();
    const primeiroDiaSemana = new Date(anoAtual, mesAtual, 1).getDay();
    const inicioGrade = new Date(anoAtual, mesAtual, 1 - primeiroDiaSemana);
    const chaveHoje = chaveDataLocal(hoje);

    for (let i = 0; i < 42; i++) {
      const dataCelula = new Date(
        inicioGrade.getFullYear(),
        inicioGrade.getMonth(),
        inicioGrade.getDate() + i
      );
      const chave = chaveDataLocal(dataCelula);
      const foraMes = dataCelula.getMonth() !== mesAtual;
      const selecionada = chave === diaSelecionadoChave;
      const isHoje = chave === chaveHoje;
      const eventosDia = porDia.get(chave) || [];

      const celula = document.createElement('div');
      celula.className = [
        'agenda-celula-dia',
        foraMes ? 'fora-mes' : '',
        selecionada ? 'selecionada' : '',
        isHoje ? 'hoje' : ''
      ].filter(Boolean).join(' ');

      const num = document.createElement('span');
      num.className = 'agenda-num-dia';
      num.textContent = String(dataCelula.getDate());
      celula.append(num);

      for (const { c, e } of eventosDia.slice(0, 3)) {
        const pill = document.createElement('span');
        const statusCancelada = String(e.status || '').toLowerCase() === 'cancelada';
        pill.className = `agenda-evento-pill ${statusCancelada ? 'cancelada' : 'agendada'}`;
        const hora = new Date(e.inicio).toLocaleTimeString('pt-BR', {
          hour: '2-digit',
          minute: '2-digit'
        });
        pill.textContent = `${hora} · ${c.candidatoNome || 'Candidato'}`;
        celula.append(pill);
      }

      if (eventosDia.length > 3) {
        const mais = document.createElement('span');
        mais.className = 'agenda-card-meta';
        mais.textContent = `+${eventosDia.length - 3} mais`;
        celula.append(mais);
      }

      celula.onclick = () => {
        diaSelecionadoChave = chave;
        anoAtual = dataCelula.getFullYear();
        mesAtual = dataCelula.getMonth();
        render();
      };

      gradeDias.append(celula);
    }

    const [anoSel, mesSel, diaSel] = diaSelecionadoChave.split('-').map(Number);
    const dataSel = new Date(anoSel, (mesSel || 1) - 1, diaSel || 1);
    diaTitulo.textContent = dataSel.toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });

    const rowsDia = porDia.get(diaSelecionadoChave) || [];
    diaContador.textContent = `${rowsDia.length} ${rowsDia.length === 1 ? 'entrevista' : 'entrevistas'}`;

    corpo.replaceChildren();
    if (!rowsDia.length) {
      const vazio = document.createElement('div');
      vazio.className = 'agenda-vazio';
      vazio.textContent = 'Nenhuma entrevista neste dia.';
      corpo.append(vazio);
      return;
    }

    for (const { c, e } of rowsDia) {
      const idCand = c.id ?? c.id_candidatura ?? c.candidatoNome;
      const ativa =
        candidaturaSelecionadaId !== null &&
        String(candidaturaSelecionadaId) === String(idCand);

      const card = document.createElement('article');
      card.className = `agenda-card${ativa ? ' ativo' : ''}`;

      const info = document.createElement('div');
      info.className = 'agenda-card-info';

      const statusCancelada = String(e.status || '').toLowerCase() === 'cancelada';
      const statusClasse = statusCancelada
        ? 'agenda-badge--cancelada'
        : 'agenda-badge--agendada';

      const topo = document.createElement('div');
      topo.className = 'agenda-card-topo';
      topo.innerHTML = `
        <strong class="agenda-card-titulo">${escapar(c.candidatoNome || '')} — ${escapar(c.vagaTitulo || '')}</strong>
        <span class="agenda-badge ${statusClasse}">${escapar(e.status || 'Agendada')}</span>
      `;

      const dataFmt = e.inicio ? new Date(e.inicio).toLocaleString('pt-BR') : 'Data não informada';
      const linha = document.createElement('p');
      linha.className = 'agenda-card-meta';
      linha.textContent = `${dataFmt} · ${e.duracao ?? ''} min · ${e.local || ''}`;

      info.append(topo, linha);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'agenda-btn-gerenciar';
      btn.textContent = 'Gerenciar';
      btn.onclick = () => {
        candidaturaSelecionadaId = idCand;
        detalhe.replaceChildren(montarDetalhe(c));
        render();
        detalhe.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      };

      card.append(info, btn);
      corpo.append(card);
    }
  }

  btnPrev.onclick = () => {
    mesAtual -= 1;
    if (mesAtual < 0) {
      mesAtual = 11;
      anoAtual -= 1;
    }
    render();
  };

  btnNext.onclick = () => {
    mesAtual += 1;
    if (mesAtual > 11) {
      mesAtual = 0;
      anoAtual += 1;
    }
    render();
  };

  btnHoje.onclick = () => {
    const agora = new Date();
    anoAtual = agora.getFullYear();
    mesAtual = agora.getMonth();
    diaSelecionadoChave = chaveDataLocal(agora);
    render();
  };

  filtro.onchange = render;
  render();
  return pagina;
}