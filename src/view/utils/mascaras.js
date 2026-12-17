import { mascararCNPJ, validarCNPJ } from './cnpj.js';
const digitos = v => String(v ?? '').replace(/\D/g, '');
export function mascararCPF(v) { return digitos(v).slice(0,11).replace(/^(\d{3})(\d)/,'$1.$2').replace(/^(\d{3}\.\d{3})(\d)/,'$1.$2').replace(/(\.\d{3})(\d)/,'$1-$2'); }
export function mascararTelefone(v) {
    let d = digitos(v); if (d.length > 11 && d.startsWith('55')) d = d.slice(2);
    d = d.slice(0,11); if (!d) return ''; if(d.length<=2) return '('+d;
    const n=d.slice(2), corte=n.length>8?5:4;
    return '('+d.slice(0,2)+') '+n.slice(0,corte)+(n.length>corte?'-'+n.slice(corte):'');
}
function tipo(el) {
    if (!(el instanceof HTMLInputElement) || !['text','tel','number'].includes(el.type)) return '';
    const k = `${el.id} ${el.name} ${el.dataset.telCampo || ''}`.toLowerCase();
    if (/busca|filtro|pesquisa/.test(k)) return '';
    if (/cnpj/.test(k)) return 'cnpj'; if (/cpf/.test(k)) return 'cpf'; if (/cep/.test(k)) return 'cep';
    if (/\bddi\b/.test(k)) return 'ddi'; if (/\bddd\b/.test(k)) return 'ddd';
    if (/numero-tel/.test(k) || el.dataset.telCampo==='numero') return 'numero';
    if (/telefone|celular|\bfone\b/.test(k) || el.type==='tel') return 'telefone'; return '';
}
function aplicar(el) {
    const t=tipo(el); if(!t) return;
    const f={cnpj:mascararCNPJ,cpf:mascararCPF,telefone:mascararTelefone,cep:v=>digitos(v).slice(0,8).replace(/^(\d{5})(\d)/,'$1-$2'),ddi:v=>digitos(v).slice(0,3),ddd:v=>digitos(v).slice(0,2),numero:v=>{const d=digitos(v).slice(0,9),c=d.length>8?5:4;return d.slice(0,c)+(d.length>c?'-'+d.slice(c):'');}}[t];
    if(el.type==='number') el.type='text'; el.inputMode=t==='cnpj'?'text':'numeric';
    const valor=f(el.value); if(el.value!==valor) el.value=valor;
    if(t==='cpf') el.setCustomValidity(el.value && digitos(el.value).length!==11?'Informe os 11 dígitos do CPF.':'');
    if(t==='telefone') el.setCustomValidity(el.value && ![10,11].includes(digitos(el.value).length)?'Informe DDD e telefone completos.':'');
    if(t==='cnpj') el.setCustomValidity(el.value && !validarCNPJ(el.value)?'Informe um CNPJ válido.':'');
}
export function iniciarMascaras() {
    document.addEventListener('input',e=>aplicar(e.target));
    document.addEventListener('focusin',e=>aplicar(e.target));
    const observar = new MutationObserver(registros=>{for(const r of registros) for(const n of r.addedNodes) if(n instanceof HTMLElement){aplicar(n);n.querySelectorAll('input').forEach(aplicar);}});
    observar.observe(document.body,{childList:true,subtree:true}); document.querySelectorAll('input').forEach(aplicar);
}
