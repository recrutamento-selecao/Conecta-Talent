import {criarSidebar} from '../components/sidebar.js';
import {criarAcoesCandidatura} from '../components/acoes-candidatura.js';
import {perfil,nomeUsuario,carregarCandidaturas} from '../utils/painelDados.js';
export function renderProximasEntrevistas(lista){
    const pagina=document.createElement('div');pagina.className='pagina-layout-dashboard';pagina.append(criarSidebar(perfil(),nomeUsuario()));
    const main=document.createElement('main');main.className='conteudo-principal';pagina.append(main);
    const titulo=document.createElement('h1');titulo.className='titulo-pagina';titulo.textContent='Agenda de entrevistas';main.append(titulo);
    const descricao=document.createElement('p');descricao.textContent='Acompanhe as entrevistas cadastradas nas vagas sob sua responsabilidade.';main.append(descricao);
    const filtro=document.createElement('select');for(const s of ['Todas','Agendada','Cancelada'])filtro.add(new Option(s,s));main.append(filtro);
    const corpo=document.createElement('div');main.append(corpo);const detalhe=document.createElement('aside');main.append(detalhe);
    function render(){corpo.replaceChildren();const rows=lista.flatMap(c=>(c.raw.entrevista||[]).map(e=>({c,e}))).filter(({e})=>filtro.value==='Todas'||e.status===filtro.value).sort((a,b)=>new Date(a.e.inicio)-new Date(b.e.inicio));
        if(!rows.length){const p=document.createElement('p');p.textContent='Nenhuma entrevista encontrada.';corpo.append(p);return;}
        for(const {c,e} of rows){const card=document.createElement('article');card.className='cartao';card.style.cssText='padding:14px;margin:12px 0;border:1px solid #ddd;border-radius:8px';const nome=document.createElement('strong');nome.textContent=c.candidatoNome+' — '+c.vagaTitulo;card.append(nome);const linha=document.createElement('p');linha.textContent=new Date(e.inicio).toLocaleString('pt-BR')+' · '+e.duracao+' min · '+e.status+' · '+e.local;card.append(linha);const b=document.createElement('button');b.type='button';b.className='btn-primario';b.textContent='Gerenciar';b.onclick=()=>detalhe.replaceChildren(criarAcoesCandidatura(c,async()=>{lista=await carregarCandidaturas();detalhe.replaceChildren();render();}));card.append(b);corpo.append(card);}}
    filtro.onchange=render;render();return pagina;
}
