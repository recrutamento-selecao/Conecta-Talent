// Componente compartilhado: diálogos não bloqueiam o navegador.
let fila = Promise.resolve();
function abrir({titulo, mensagem, campos = [], confirmar = 'Entendi', cancelar = false, salvar}) {
    return new Promise(resolve => {
        const dialog = document.createElement('dialog');
        dialog.className = 'ct-dialog';
        const form = document.createElement('form');
        const h = document.createElement('h2'); h.textContent = titulo;
        const p = document.createElement('p'); p.textContent = mensagem || '';
        form.append(h, p);
        for (const campo of campos) {
            const label = document.createElement('label'); label.textContent = campo.rotulo;
            const input = document.createElement(campo.opcoes ? 'select' : 'input');
            input.name = campo.nome;
            if (campo.opcoes) for (const [valor, texto] of campo.opcoes) input.add(new Option(texto, valor));
            else { input.type = campo.tipo || 'text'; input.required = !!campo.obrigatorio; }
            input.value = campo.valor ?? ''; label.append(input); form.append(label);
        }
        const erro = document.createElement('p'); erro.className = 'ct-dialog-erro'; erro.setAttribute('role','status'); form.append(erro);
        const rodape = document.createElement('div'); rodape.className = 'ct-dialog-acoes';
        const fechar = document.createElement('button'); fechar.type = 'button'; fechar.textContent = 'Cancelar'; fechar.className = 'ct-dialog-sec';
        const ok = document.createElement('button'); ok.type = 'submit'; ok.textContent = confirmar;
        if (cancelar) rodape.append(fechar); rodape.append(ok); form.append(rodape); dialog.append(form);
        function terminar(valor) { dialog.close(); dialog.remove(); resolve(valor); }
        fechar.onclick = () => terminar(null);
        dialog.addEventListener('cancel', e => { e.preventDefault(); if (!ok.disabled) terminar(null); });
        form.onsubmit = async e => {
            e.preventDefault(); const dados = Object.fromEntries(new FormData(form));
            ok.disabled = fechar.disabled = true; erro.textContent = '';
            try { if (salvar) await salvar(dados); terminar(campos.length ? dados : true); }
            catch (e) { erro.textContent = e.message || 'Não foi possível concluir a operação.'; }
            finally { ok.disabled = fechar.disabled = false; }
        };
        document.body.append(dialog); dialog.showModal();
    });
}
function enfileirar(opcoes) { const tarefa = fila.then(() => abrir(opcoes)); fila = tarefa.catch(() => {}); return tarefa; }
export function mostrarMensagem(mensagem) { return enfileirar({titulo:'Conecta Talent', mensagem:String(mensagem)}); }
export async function confirmarAcao(mensagem) { return !!(await enfileirar({titulo:'Confirmar operação', mensagem, confirmar:'Confirmar', cancelar:true})); }
export async function solicitarTexto(mensagem, valor) { const dados = await enfileirar({titulo:'Atualizar informação', mensagem, campos:[{nome:'valor',rotulo:'Valor',valor}], confirmar:'Salvar', cancelar:true}); return dados?.valor ?? null; }
export function editarEmModal(opcoes) { return enfileirar({...opcoes, cancelar:true, confirmar:'Salvar alterações'}); }
