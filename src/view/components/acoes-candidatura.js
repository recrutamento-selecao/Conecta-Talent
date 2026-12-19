import { mostrarMensagem, confirmarAcao } from '../utils/modais.js';
import {api} from '../utils/api.js';
import {perfil} from '../utils/painelDados.js';
// Controles reutilizados no painel original e na listagem do recrutador.
export function criarAcoesCandidatura(item,atualizar){
 const c=item.raw, box=document.createElement('section');box.className='cartao ct-gerenciar-candidatura';
 const titulo=document.createElement('h3');titulo.textContent='Gerenciar candidatura';box.append(titulo);
 const campo=(pai,rotulo,tipo='text',valor='')=>{const l=document.createElement('label');l.style.display='block';l.style.margin='8px 0';l.append(document.createTextNode(rotulo+' '));const i=document.createElement(tipo==='select'?'select':tipo==='textarea'?'textarea':'input');if(!['select','textarea'].includes(tipo))i.type=tipo;i.value=valor??'';i.style.maxWidth='100%';l.append(i);pai.append(l);return i;};
 const botao=(pai,texto,fn)=>{const b=document.createElement('button');b.type='button';b.className='bt-btn-favoritar';b.textContent=texto;b.style.margin='6px 4px';b.onclick=async()=>{b.disabled=true;try{await fn();await atualizar();}catch(e){mostrarMensagem(e.message);}finally{b.disabled=false;}};pai.append(b);return b;};
 const chamar=(s,d,method='POST')=>api(`/api/processos/candidaturas/${c.id_candidatura}${s}`,{method,body:JSON.stringify(d)});
 const cv=document.createElement('button');cv.type='button';cv.className='bt-btn-favoritar';cv.textContent='Baixar currículo enviado';cv.onclick=async()=>{try{const d=await api(`/api/processos/candidaturas/${c.id_candidatura}/curriculo`);const a=document.createElement('a');a.href=d.signedUrl;a.rel='noopener';a.click();}catch(e){mostrarMensagem(e.message);}};box.append(cv);
 const podeProcesso=c.permissoes?.processos_seletivos===true;
 if(c.status_candidatura==='Desistência'){const p=document.createElement('p');p.textContent='O candidato desistiu desta vaga.';box.append(p);return box;}
 if(podeProcesso){
 const status=campo(box,'Situação','select');for(const s of new Set(['Em processo','Aprovada','Reprovada','Contratada',c.status_candidatura]))status.add(new Option(s,s));status.value=c.status_candidatura;
 const etapa=campo(box,'Etapa','select');etapa.add(new Option('Sem etapa',''));for(const e of (c.vaga?.etapa_processo||[]).sort((a,b)=>a.ordem_etapa-b.ordem_etapa))etapa.add(new Option(e.nome_etapa,e.id_etapa));etapa.value=c.id_etapa||'';
 botao(box,'Salvar situação e etapa',()=>chamar('',{status_candidatura:status.value,id_etapa:etapa.value||null},'PUT'));
 if(perfil()==='recrutador'){
 const h=document.createElement('h4');h.textContent='Avaliações';box.append(h);for(const a of c.avaliacao_candidatura||[]){const p=document.createElement('p');p.textContent=`Nota: ${a.nota} — ${a.comentario||''}`;box.append(p);}const nota=campo(box,'Nota (0 a 10)','number');nota.min=0;nota.max=10;nota.step='0.01';const comentario=campo(box,'Comentário','textarea');botao(box,'Registrar avaliação',()=>chamar('/avaliacoes',{nota:nota.value,comentario:comentario.value}));}
 }
 if(c.permissoes?.agenda!==true)return box;
 const h=document.createElement('h4');h.textContent='Entrevistas';box.append(h);
 let id=null;const inicio=campo(box,'Data e hora','datetime-local');const agora=new Date();inicio.min=new Date(agora.getTime()-agora.getTimezoneOffset()*60000).toISOString().slice(0,16);const duracao=campo(box,'Duração (minutos)','number','30');duracao.min=15;duracao.max=480;const tipo=campo(box,'Modalidade','select');tipo.add(new Option('Online','online'));tipo.add(new Option('Presencial','presencial'));const local=campo(box,'Local ou link');const obs=campo(box,'Observações','textarea');
 const salvar=botao(box,'Agendar entrevista',()=>{if(!inicio.value)throw new Error('Informe data e hora.');return chamar('/entrevistas',{id_entrevista:id,inicio:new Date(inicio.value).toISOString(),duracao:Number(duracao.value),tipo:tipo.value,local:local.value,observacoes:obs.value});});
 for(const e of c.entrevista||[]){const linha=document.createElement('div');linha.style.borderTop='1px solid #ddd';const p=document.createElement('p');p.textContent=`${new Date(e.inicio).toLocaleString('pt-BR')} · ${e.status} · ${e.tipo} · ${e.local}`;linha.append(p);if(e.status!=='Cancelada'){const editar=document.createElement('button');editar.type='button';editar.textContent='Editar';editar.onclick=()=>{id=e.id_entrevista;const d=new Date(e.inicio);inicio.value=new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);duracao.value=e.duracao;tipo.value=e.tipo;local.value=e.local;obs.value=e.observacoes||'';salvar.textContent='Salvar entrevista';};linha.append(editar);botao(linha,'Cancelar entrevista',async()=>{if(!await confirmarAcao('Cancelar esta entrevista?'))return;return chamar('/entrevistas',{id_entrevista:e.id_entrevista,cancelar:true});});}box.append(linha);}
 return box;
}
