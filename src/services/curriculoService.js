import {randomUUID} from 'node:crypto';
import CurriculoModel from '../models/curriculoModel.js';
function erro(status,mensagem){return Object.assign(new Error(mensagem),{status});}
const formatos={pdf:'application/pdf',doc:'application/msword',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
export default class CurriculoService {
    static id(valor){const id=Number(valor);if(!Number.isSafeInteger(id)||id<1)throw erro(400,'Identificador inválido.');return id;}
    static async listar(candidato){return (await CurriculoModel.listar(candidato)).map(({caminho_arquivo,...r})=>r);}
    static async criar(candidato,dados){
        const titulo=String(dados.titulo||'').trim(),tipo=String(dados.tipo||'').trim(),nome=String(dados.nome_arquivo||'').replace(/[\\/\x00-\x1f]/g,'_').trim(),ext=nome.split('.').pop().toLowerCase();
        if(!titulo||titulo.length>150||!tipo||tipo.length>100||!nome||nome.length>255||!formatos[ext])throw erro(400,'Informe título, área e um arquivo PDF, DOC ou DOCX.');
        const base64=dados.arquivo;
        if(typeof base64!=='string'||base64.length>7_000_000||base64.length%4!==0||!/^[A-Za-z0-9+/]*={0,2}$/.test(base64))throw erro(400,'Arquivo inválido ou acima de 5 MB.');
        const bytes=Buffer.from(base64,'base64');
        if(!bytes.length||bytes.length>5*1024*1024)throw erro(400,'Arquivo inválido ou acima de 5 MB.');
        const assinatura=bytes.subarray(0,8).toString('hex');
        if((ext==='pdf'&&!bytes.subarray(0,5).equals(Buffer.from('%PDF-')))||(ext==='doc'&&assinatura!=='d0cf11e0a1b11ae1')||(ext==='docx'&&!assinatura.startsWith('504b0304')))throw erro(400,'O conteúdo não corresponde ao formato selecionado.');
        const caminho=`${candidato}/${randomUUID()}.${ext}`;
        await CurriculoModel.upload(caminho,bytes,formatos[ext]);
        try{return await CurriculoModel.salvar(candidato,{titulo,tipo,nome_arquivo:nome,caminho_arquivo:caminho,tamanho_bytes:bytes.length,padrao:dados.padrao===true});}
        catch(e){await CurriculoModel.removerArquivo(caminho).catch(()=>{});throw e;}
    }
    static async padrao(candidato,id){return CurriculoModel.padrao(this.id(id),candidato);}
    static async excluir(candidato,id){const caminho=await CurriculoModel.excluir(this.id(id),candidato);if(caminho&&caminho.startsWith(candidato+'/'))await CurriculoModel.removerArquivo(caminho);return {ok:true};}
    static async link(candidato,id){const cv=await CurriculoModel.buscar(this.id(id),candidato);if(!cv)throw erro(404,'Currículo não encontrado.');if(!cv.caminho_arquivo.startsWith(candidato+'/'))throw erro(400,'Arquivo legado: confirme o bucket de origem.');return CurriculoModel.link(cv.caminho_arquivo,cv.nome_arquivo);}
}
