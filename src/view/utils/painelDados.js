import {api} from './api.js';

export const escapar = v => String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
export function perfil(){try{const u=JSON.parse(localStorage.getItem('usuarioLogado')||'{}');return String(u.perfil_usuario||u.perfil||localStorage.getItem('perfilUsuario')||'').toLowerCase();}catch{return '';}}
export function nomeUsuario(){try{const u=JSON.parse(localStorage.getItem('usuarioLogado')||'{}');return u.user_metadata?.nome||u.user_metadata?.display_name||u.nome||u.email||'Minha conta';}catch{return 'Minha conta';}}
export const dataBR=v=>v?new Date(v.length===10?v+'T12:00:00':v).toLocaleDateString('pt-BR'):'—';
export const pct=(n,d)=>d?Math.round(100*n/d):0;
export const local=e=>[e?.cidade,e?.estado].filter(Boolean).join(' - ');

export function opcoes(select,valores){
  if(!select)return;
  const primeiro=select.options[0]?.cloneNode(true);
  select.replaceChildren();
  if(primeiro)select.append(primeiro);
  for(const v of [...new Set(valores)].filter(Boolean).sort())select.add(new Option(v,v));
}

export function candidatoUI(c,v=c.vaga,cur=c.curriculo){
  const f=c.formacao?.[0], x=c.experiencia_profissional||[];
  return {
    id:c.id_candidato,
    nome:c.nome||'',
    cargoInteresse:c.cargo_desejado||c.cargo_interesse||v?.titulo_vaga||'Não informado',
    cargoAtual:x[0]?.cargo||'',
    subtituloCargo:x[0]?.cargo||'',
    area:v?.area||'Não informada',
    habilidades:(c.habilidade||[]).map(h=>h.nome_habilidade),
    experiencia:x.length?`${x.length} experiência(s)`:'Não informada',
    nivelExperiencia:c.nivel_experiencia||'',
    localizacao:local(c.endereco)||'Não informada',
    modalidade:v?.modalidade||'Não informada',
    disponibilidade:c.disponibilidade||'Não informada',
    formacao:f?.curso||'Não informada',
    cursoFormacao:f?.curso||'',
    instituicao:f?.instituicao||'',
    email:c.email||'',
    telefone:c.telefone||'',
    cpf:c.cpf||'',
    dataNascimento:c.data_nascimento||'',
    genero:c.genero||'',
    sobre:cur?.resumo_profissional||'',
    experiencias:x.map(e=>({cargo:e.cargo,empresa:e.empresa,periodo:e.periodo||'',resumo:e.descricao||''})),
    curriculoResumo:cur?.resumo_profissional||'',
    favorito:!!c.favorito
  };
}

export function candidaturaUI(c){
  const x=candidatoUI(c.candidato||{},c.vaga,c.curriculo);
  const dataAtualizacaoIso = c.atualizada_em || c.data_atualizacao || '';
  return {
    ...x,
    id:c.id_candidatura,
    vagaId:c.id_vaga,
    vagaTitulo:c.vaga?.titulo_vaga||'',
    candidatoNome:x.nome,
    candidato:x.nome,
    cargoDesejado:x.cargoInteresse,
    tituloVaga:c.vaga?.titulo_vaga||'',
    disponibilidade:c.disponibilidade||x.disponibilidade||'Não informada',
    statusCandidatura:c.status_candidatura,
    status:c.status_candidatura,
    etapaAtual:c.vaga?.etapa_processo?.find(e=>e.id_etapa===c.id_etapa)?.nome_etapa||'Inscrição',
    etapa:c.vaga?.etapa_processo?.find(e=>e.id_etapa===c.id_etapa)?.nome_etapa||'Inscrição',
    dataCandidatura:dataBR(c.data_candidatura),
    dataAtualizacao:dataAtualizacaoIso ? dataBR(dataAtualizacaoIso) : '',
    raw:c
  };
}

export async function carregarTalentos(){return (await api('/api/painel/talentos')).map(c=>candidatoUI(c));}
export async function carregarCandidaturas(){return (await api('/api/processos/candidaturas')).map(candidaturaUI);}

export function relatorioVagas(d){const nomes=new Map(d.recrutadores.map(r=>[r.id_recrutador,r.nome]));return d.vagas.map(v=>{const cs=d.candidaturas.filter(c=>c.id_vaga===v.id_vaga);return {id:v.id_vaga,cargo:v.titulo_vaga,recrutador:nomes.get(v.id_recrutador)||nomeUsuario(),area:v.area||'Não informada',candidatos:cs.length,contratados:cs.filter(c=>c.status_candidatura==='Contratada').length,status:v.status_vaga==='Ativa'?'Em andamento':v.status_vaga,dataCriacao:dataBR(v.data_registro),dataIso:v.data_registro?.slice(0,10)||'',tipo:v.tipo_contrato,localizacao:local(v.unidade?.endereco)};});}
export function relatorioRecrutadores(d){return d.recrutadores.map(r=>{const vagas=d.vagas.filter(v=>v.id_recrutador===r.id_recrutador),ids=new Set(vagas.map(v=>v.id_vaga)),cs=d.candidaturas.filter(c=>ids.has(c.id_vaga)),contratados=cs.filter(c=>c.status_candidatura==='Contratada').length;return {id:r.id_recrutador,nome:r.nome,email:r.email,vagasCriadas:vagas.length,candidatos:cs.length,emAndamento:cs.filter(c=>!['Contratada','Reprovada','Desistência'].includes(c.status_candidatura)).length,contratados,taxaConversao:pct(contratados,cs.length)+'%',status:r.ativo?'Ativo':'Inativo',ultimaAtividade:dataBR(r.ultimoAcesso),area:r.cargo,localizacao:[...new Set(vagas.map(v=>local(v.unidade?.endereco)))].filter(Boolean).join(', '),data:r.dataCadastro?.slice(0,10)||''};});}