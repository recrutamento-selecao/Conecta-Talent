import UnidadeModel from '../models/unidadeModel.js';
import EnderecoModel from '../models/enderecoModel.js';

class UnidadeService {
    static apresentar(unidade) {
        const { endereco, ...dados } = unidade;
        return { ...dados, ...endereco, endereco, id_filial: unidade.id_unidade, uf: endereco?.estado };
    }

    static async listar(idEmpresa) {
        const unidades = await UnidadeModel.listarComEndereco(idEmpresa);
        return unidades.map(unidade => this.apresentar(unidade));
    }

    static async criar(idEmpresa, dados) {
        const { nome_fantasia, cnpj, uf, ...endereco } = dados;
        return this.apresentar(await UnidadeModel.salvarTransacao(idEmpresa,null,{nome_fantasia,cnpj},{...endereco,estado:uf}));
    }
    static async atualizar(idEmpresa, idUnidade, dados) {
        const unidade = await UnidadeModel.buscarComEndereco(idEmpresa,idUnidade);
        if (!unidade) return null;
        const { nome_fantasia, cnpj, uf, ...endereco } = dados;
        return this.apresentar(await UnidadeModel.salvarTransacao(idEmpresa,Number(idUnidade),{nome_fantasia,cnpj},{...endereco,estado:uf}));
    }
    static async excluir(idEmpresa,idUnidade) {
        return UnidadeModel.excluirTransacao(idEmpresa,idUnidade);
    }
}
export default UnidadeService;
