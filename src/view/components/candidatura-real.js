import { mostrarMensagem } from '../utils/modais.js';
import {api} from '../utils/api.js';
import {criarModal} from './modal.js';
import {perfil} from '../utils/painelDados.js';
export async function abrirCandidaturaReal(idVaga){
 if(!localStorage.getItem('token')){window.location.hash='#login';return;}
 if(perfil()!=='candidato'){mostrarMensagem('A candidatura é exclusiva de candidatos.');return;}
 try{
  const curriculos=await api('/api/candidatos/curriculos');
  if(!curriculos.length){mostrarMensagem('Nenhum currículo cadastrado no banco. Cadastre um currículo persistido antes de se candidatar.');return;}
  const form=document.createElement('form');form.className='corpo-formulario';
  const campo=(rotulo,i)=>{const l=document.createElement('label');l.style.display='block';l.style.margin='12px 0';l.append(document.createTextNode(rotulo),document.createElement('br'),i);form.append(l);return i;};
  const cv=campo('Currículo',document.createElement('select'));curriculos.forEach(c=>cv.add(new Option(c.nome_curriculo,c.id_curriculo)));
  const disponibilidade=campo('Disponibilidade',document.createElement('input'));disponibilidade.required=true;disponibilidade.maxLength=50;
  const pretensao=campo('Pretensão salarial (opcional)',document.createElement('input'));pretensao.type='number';pretensao.min=0;pretensao.step='0.01';
  const btn=document.createElement('button');btn.type='submit';btn.className='btn-primario';btn.textContent='Enviar candidatura';form.append(btn);
  const modal=criarModal({titulo:'Enviar candidatura',subtitulo:'Selecione um currículo cadastrado no banco.',conteudoHTML:form});document.body.append(modal);
  form.onsubmit=async e=>{e.preventDefault();btn.disabled=true;try{await api('/api/candidatos/candidaturas',{method:'POST',body:JSON.stringify({id_vaga:Number(idVaga),id_curriculo:Number(cv.value),disponibilidade:disponibilidade.value,pretensao_salarial:pretensao.value})});modal.remove();window.location.hash='#minhas-candidaturas';}catch(err){mostrarMensagem(err.message);}finally{btn.disabled=false;}};
 }catch(e){mostrarMensagem(e.message);}
}
