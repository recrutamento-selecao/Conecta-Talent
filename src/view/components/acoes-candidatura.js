import { mostrarMensagem, confirmarAcao } from '../utils/modais.js';
import { api } from '../utils/api.js';
import { perfil } from '../utils/painelDados.js';

function criarCampo(pai, rotulo, tipo = 'text', valor = '') {
  const l = document.createElement('label');
  l.style.display = 'block';
  l.style.margin = '8px 0';
  l.append(document.createTextNode(rotulo + ' '));

  const i = document.createElement(
    tipo === 'select' ? 'select' : tipo === 'textarea' ? 'textarea' : 'input'
  );
  if (!['select', 'textarea'].includes(tipo)) i.type = tipo;
  i.value = valor ?? '';
  i.style.maxWidth = '100%';
  l.append(i);
  pai.append(l);
  return i;
}

function criarBotao(pai, texto, fn) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'bt-btn-favoritar';
  b.textContent = texto;
  b.style.margin = '6px 4px';
  b.onclick = async () => {
    b.disabled = true;
    try {
      await fn();
      await atualizar?.();
    } catch (e) {
      mostrarMensagem(e.message);
    } finally {
      b.disabled = false;
    }
  };
  pai.append(b);
  return b;
}

function chamarApiCandidatura(idCandidatura, sufixo, dados, method = 'POST') {
  return api(`/api/processos/candidaturas/${idCandidatura}${sufixo}`, {
    method,
    body: JSON.stringify(dados)
  });
}

export function criarBlocoCurriculoCandidatura(item) {
  const c = item?.raw || {};
  const box = document.createElement('section');
  box.className = 'cartao ct-curriculo-candidatura';

  if (c.status_candidatura === 'Desistência') {
    const p = document.createElement('p');
    p.textContent = 'O candidato desistiu desta vaga.';
    box.append(p);
    return box;
  }

  const cv = document.createElement('button');
  cv.type = 'button';
  cv.className = 'bt-btn-favoritar';
  cv.textContent = 'Baixar currículo enviado';
  cv.onclick = async () => {
    try {
      const d = await api(`/api/processos/candidaturas/${c.id_candidatura}/curriculo`);
      const a = document.createElement('a');
      a.href = d.signedUrl;
      a.rel = 'noopener';
      a.click();
    } catch (e) {
      mostrarMensagem(e.message);
    }
  };
  box.append(cv);
  return box;
}

export function criarBlocoProcessoCandidatura(item, atualizar) {
  const c = item?.raw || {};
  const box = document.createElement('section');
  box.className = 'cartao ct-processo-candidatura';

  if (c.status_candidatura === 'Desistência') {
    const p = document.createElement('p');
    p.textContent = 'O candidato desistiu desta vaga.';
    box.append(p);
    return box;
  }

  if (c.permissoes?.processos_seletivos !== true) {
    const p = document.createElement('p');
    p.textContent = 'Você não tem permissão para alterar situação ou etapa.';
    box.append(p);
    return box;
  }

  const titulo = document.createElement('h3');
  titulo.textContent = 'Situação e etapa do processo';
  box.append(titulo);

  const status = criarCampo(box, 'Situação', 'select');
  for (const s of new Set(['Em processo', 'Aprovada', 'Reprovada', 'Contratada', c.status_candidatura])) {
    status.add(new Option(s, s));
  }
  status.value = c.status_candidatura;

  const etapa = criarCampo(box, 'Etapa', 'select');
  etapa.add(new Option('Sem etapa', ''));
  for (const e of (c.vaga?.etapa_processo || []).sort((a, b) => a.ordem_etapa - b.ordem_etapa)) {
    etapa.add(new Option(e.nome_etapa, e.id_etapa));
  }
  etapa.value = c.id_etapa || '';

  const salvar = () =>
    chamarApiCandidatura(
      c.id_candidatura,
      '',
      { status_candidatura: status.value, id_etapa: etapa.value || null },
      'PUT'
    );

  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'bt-btn-favoritar';
  b.textContent = 'Salvar situação e etapa';
  b.onclick = async () => {
    b.disabled = true;
    try {
      await salvar();
      await atualizar?.();
    } catch (e) {
      mostrarMensagem(e.message);
    } finally {
      b.disabled = false;
    }
  };
  box.append(b);

  return box;
}

export function criarBlocoAvaliacoesCandidatura(item, atualizar) {
  const c = item?.raw || {};
  const box = document.createElement('section');
  box.className = 'cartao ct-avaliacoes-candidatura';

  const titulo = document.createElement('h3');
  titulo.textContent = 'Avaliações';
  box.append(titulo);

  if (c.status_candidatura === 'Desistência') {
    const p = document.createElement('p');
    p.textContent = 'O candidato desistiu desta vaga.';
    box.append(p);
    return box;
  }

  if (perfil() !== 'recrutador' || c.permissoes?.processos_seletivos !== true) {
    const p = document.createElement('p');
    p.textContent = 'Avaliações disponíveis apenas para recrutadores com permissão no processo.';
    box.append(p);
    return box;
  }

  const avaliacoes = c.avaliacao_candidatura || [];
  if (avaliacoes.length) {
    for (const a of avaliacoes) {
      const p = document.createElement('p');
      p.textContent = `Nota: ${a.nota} — ${a.comentario || ''}`;
      box.append(p);
    }
  } else {
    const p = document.createElement('p');
    p.textContent = 'Nenhuma avaliação registrada ainda.';
    box.append(p);
  }

  const nota = criarCampo(box, 'Nota (0 a 10)', 'number');
  nota.min = 0;
  nota.max = 10;
  nota.step = '0.01';

  const comentario = criarCampo(box, 'Comentário', 'textarea');

  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'bt-btn-favoritar';
  b.textContent = 'Registrar avaliação';
  b.onclick = async () => {
    b.disabled = true;
    try {
      await chamarApiCandidatura(c.id_candidatura, '/avaliacoes', {
        nota: nota.value,
        comentario: comentario.value
      });
      await atualizar?.();
    } catch (e) {
      mostrarMensagem(e.message);
    } finally {
      b.disabled = false;
    }
  };
  box.append(b);

  return box;
}

export function criarBlocoEntrevistasCandidatura(item, atualizar) {
  const c = item?.raw || {};
  const box = document.createElement('section');
  box.className = 'cartao ct-entrevistas-candidatura';

  const titulo = document.createElement('h3');
  titulo.textContent = 'Entrevistas';
  box.append(titulo);

  if (c.status_candidatura === 'Desistência') {
    const p = document.createElement('p');
    p.textContent = 'O candidato desistiu desta vaga.';
    box.append(p);
    return box;
  }

  if (c.permissoes?.agenda !== true) {
    const p = document.createElement('p');
    p.textContent = 'Você não tem permissão para gerenciar a agenda desta candidatura.';
    box.append(p);
    return box;
  }

  const entrevistas = c.entrevista || [];
  const ativas = entrevistas.filter(e => e.status !== 'Cancelada');
  const canceladas = entrevistas.filter(e => e.status === 'Cancelada');

  // Destaque apenas para agendamentos ativos
  const secAtivas = document.createElement('div');
  secAtivas.className = 'ct-entrevistas-ativas';
  const hAtivas = document.createElement('h4');
  hAtivas.textContent = 'Agendamentos ativos';
  secAtivas.append(hAtivas);

  let idEdicao = null;
  const inicio = criarCampo(secAtivas, 'Data e hora', 'datetime-local');
  const agora = new Date();
  inicio.min = new Date(agora.getTime() - agora.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

  const duracao = criarCampo(secAtivas, 'Duração (minutos)', 'number', '30');
  duracao.min = 15;
  duracao.max = 480;

  const tipo = criarCampo(secAtivas, 'Modalidade', 'select');
  tipo.add(new Option('Online', 'online'));
  tipo.add(new Option('Presencial', 'presencial'));

  const local = criarCampo(secAtivas, 'Local ou link');
  const obs = criarCampo(secAtivas, 'Observações', 'textarea');

  const salvar = document.createElement('button');
  salvar.type = 'button';
  salvar.className = 'bt-btn-favoritar';
  salvar.textContent = 'Agendar entrevista';
  salvar.onclick = async () => {
    if (!inicio.value) {
      mostrarMensagem('Informe data e hora.');
      return;
    }
    salvar.disabled = true;
    try {
      await chamarApiCandidatura(c.id_candidatura, '/entrevistas', {
        id_entrevista: idEdicao,
        inicio: new Date(inicio.value).toISOString(),
        duracao: Number(duracao.value),
        tipo: tipo.value,
        local: local.value,
        observacoes: obs.value
      });
      await atualizar?.();
    } catch (e) {
      mostrarMensagem(e.message);
    } finally {
      salvar.disabled = false;
    }
  };
  secAtivas.append(salvar);

  if (!ativas.length) {
    const vazio = document.createElement('p');
    vazio.textContent = 'Nenhum agendamento ativo no momento.';
    secAtivas.append(vazio);
  } else {
    for (const e of ativas) {
      const linha = document.createElement('div');
      linha.className = 'ct-entrevista-ativa-card';
      linha.style.borderTop = '1px solid #ddd';

      const p = document.createElement('p');
      p.textContent = `${new Date(e.inicio).toLocaleString('pt-BR')} · ${e.status} · ${e.tipo} · ${e.local}`;
      linha.append(p);

      const editar = document.createElement('button');
      editar.type = 'button';
      editar.textContent = 'Editar';
      editar.onclick = () => {
        idEdicao = e.id_entrevista;
        const d = new Date(e.inicio);
        inicio.value = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
        duracao.value = e.duracao;
        tipo.value = e.tipo;
        local.value = e.local;
        obs.value = e.observacoes || '';
        salvar.textContent = 'Salvar entrevista';
      };
      linha.append(editar);

      const cancelar = document.createElement('button');
      cancelar.type = 'button';
      cancelar.textContent = 'Cancelar entrevista';
      cancelar.onclick = async () => {
        if (!await confirmarAcao('Cancelar esta entrevista?')) return;
        cancelar.disabled = true;
        try {
          await chamarApiCandidatura(c.id_candidatura, '/entrevistas', {
            id_entrevista: e.id_entrevista,
            cancelar: true
          });
          await atualizar?.();
        } catch (err) {
          mostrarMensagem(err.message);
        } finally {
          cancelar.disabled = false;
        }
      };
      linha.append(cancelar);

      secAtivas.append(linha);
    }
  }
  box.append(secAtivas);

  // Canceladas ficam recolhidas para não competir com o agendamento ativo
  if (canceladas.length) {
    const details = document.createElement('details');
    details.className = 'ct-entrevistas-canceladas';
    details.style.marginTop = '14px';

    const summary = document.createElement('summary');
    summary.textContent = `Histórico de canceladas (${canceladas.length})`;
    summary.style.cursor = 'pointer';
    summary.style.fontSize = '12.5px';
    summary.style.color = '#64748b';
    details.append(summary);

    for (const e of canceladas) {
      const p = document.createElement('p');
      p.style.opacity = '0.75';
      p.textContent = `${new Date(e.inicio).toLocaleString('pt-BR')} · ${e.status} · ${e.tipo} · ${e.local}`;
      details.append(p);
    }
    box.append(details);
  }

  return box;
}

// Mantido por compatibilidade com outras telas
export function criarAcoesCandidatura(item, atualizar) {
  const c = item.raw;
  const box = document.createElement('section');
  box.className = 'cartao ct-gerenciar-candidatura';

  const titulo = document.createElement('h3');
  titulo.textContent = 'Gerenciar candidatura';
  box.append(titulo);

  box.append(criarBlocoCurriculoCandidatura(item));
  if (c.status_candidatura === 'Desistência') return box;

  if (c.permissoes?.processos_seletivos === true) {
    box.append(criarBlocoProcessoCandidatura(item, atualizar));
    if (perfil() === 'recrutador') {
      box.append(criarBlocoAvaliacoesCandidatura(item, atualizar));
    }
  }
  if (c.permissoes?.agenda === true) {
    box.append(criarBlocoEntrevistasCandidatura(item, atualizar));
  }
  return box;
}