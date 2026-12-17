import { mascararCNPJ } from '../utils/cnpj.js';
import { criarSidebar } from '../components/sidebar.js';
import { abrirModalFilial } from './modal-filial.js';
import { abrirModalExcluirFilial } from './modal-excluir-filial.js';
import { api } from '../utils/api.js';

export function renderGerenciarFiliais() {
    const layout = document.createElement('div');
    layout.className = 'pagina-layout-dashboard';
    const main = document.createElement('main');
    main.className = 'conteudo-principal';
    const titulo = document.createElement('h1');
    titulo.textContent = 'Gerenciar unidades';
    const novo = document.createElement('button');
    novo.className = 'btn-primario filial-nova';
    novo.style.cssText = 'width:auto; min-width:0; align-self:flex-start; padding:10px 16px; display:inline-flex; gap:8px; align-items:center';
    novo.textContent = 'Nova filial';
    novo.onclick = () => { window.location.hash = '#adicionar-filial'; };
    const mensagem = document.createElement('p');
    mensagem.setAttribute('role', 'status');
    const tabela = document.createElement('table');
    tabela.style.cssText = 'width:100%; border-collapse:collapse; background:white; border-radius:12px; overflow:hidden; text-align:left;';
    const estilo = document.createElement('style');
    estilo.textContent = '.filiais-lista th{background:#f1f5f9;color:#334155;font-size:12px;text-transform:uppercase}.filiais-lista th,.filiais-lista td{padding:14px 16px;border-bottom:1px solid #e2e8f0}.filiais-lista tbody tr:hover{background:#f8fafc}.filiais-lista .filial-acao{width:34px;height:34px;display:inline-flex;align-items:center;justify-content:center;border:1px solid #dbe3ed;border-radius:8px;background:white;margin-right:6px;cursor:pointer;color:#2255a4}.filiais-lista .filial-acao.perigo{color:#b91c1c}.filiais-lista .filial-acao svg{width:16px;height:16px}';
    tabela.className = 'filiais-lista';
    main.append(estilo);
    const head = document.createElement('thead');
    head.innerHTML = '<tr><th>Nome fantasia</th><th>CNPJ</th><th>Tipo</th><th>Cidade</th><th>Ações</th></tr>';
    const body = document.createElement('tbody');
    tabela.append(head, body);
    const topo = document.createElement('div'); topo.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap'; topo.append(titulo, novo);
    const caixa = document.createElement('div'); caixa.style.cssText = 'overflow-x:auto;border:1px solid #e2e8f0;border-radius:12px;'; caixa.append(tabela);
    main.append(topo, mensagem, caixa);
    layout.append(criarSidebar('empresa'), main);

    async function carregar() {
        mensagem.textContent = 'Carregando unidades...';
        try {
            const dados = await api('/api/filiais');
            body.replaceChildren();
            for (const unidade of dados) {
                const linha = document.createElement('tr');
                for (const valor of [unidade.nome_fantasia, mascararCNPJ(unidade.cnpj), unidade.tipo_estabelecimento, unidade.cidade]) {
                    const td = document.createElement('td');
                    td.textContent = valor || '';
                    linha.append(td);
                }
                const acoes = document.createElement('td');
                const editar = document.createElement('button');
                editar.type = 'button';
                editar.className = 'filial-acao'; editar.title = 'Editar unidade'; editar.setAttribute('aria-label','Editar unidade');
                editar.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20l4-1 12-12-4-4L4 15zM14 5l4 4"/></svg>'; 
                editar.onclick = () => abrirModalFilial({
                    filial: { ...unidade, nomeFantasia: unidade.nome_fantasia },
                    aoSalvar: async dados => {
                        await api(`/api/filiais/${unidade.id_filial}`, { method: 'PUT', body: JSON.stringify(dados) });
                        await carregar();
                    }
                });
                acoes.append(editar);
                if (unidade.tipo_estabelecimento === 'Filial') {
                    const excluir = document.createElement('button');
                    excluir.type = 'button';
                    excluir.className = 'filial-acao perigo'; excluir.title = 'Excluir filial'; excluir.setAttribute('aria-label','Excluir filial');
                    excluir.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V3h8v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/></svg>'; 
                    excluir.onclick = () => abrirModalExcluirFilial({ aoConfirmar: async () => {
                        await api(`/api/filiais/${unidade.id_filial}`, { method: 'DELETE' });
                        await carregar();
                    }});
                    acoes.append(excluir);
                }
                linha.append(acoes);
                body.append(linha);
            }
            mensagem.textContent = dados.length ? '' : 'Nenhuma unidade cadastrada.';
        } catch (erro) {
            mensagem.textContent = erro.message;
        }
    }
    carregar();
    return layout;
}
