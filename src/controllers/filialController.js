import { lerCorpo } from '../validators/filialValidator.js';
import UnidadeService from '../services/unidadeService.js';

class FilialController {
    static async listar(req, res) {
        try {
            return res.json(await UnidadeService.listar(req.idEmpresa));
        } catch (erro) {
            return res.status(500).json({ erro: 'Não foi possível listar unidades.' });
        }
    }

    static async criar(req, res) {
        const { dados, campos } = lerCorpo(req.body);
        if (Object.keys(campos).length) return res.status(400).json({ erro: Object.values(campos).join(' '), campos });
        try {
            return res.status(201).json(await UnidadeService.criar(req.idEmpresa, dados));
        } catch (erro) {
            return res.status(erro.code === '23505' ? 409 : 400).json({ erro: erro.code === '23505' ? 'CNPJ já cadastrado.' : 'Não foi possível criar filial.' });
        }
    }

    static async atualizar(req, res) {
        const { dados, campos } = lerCorpo(req.body);
        if (Object.keys(campos).length) return res.status(400).json({ erro: Object.values(campos).join(' '), campos });
        try {
            const filial = await UnidadeService.atualizar(req.idEmpresa, req.params.id, dados);
            if (!filial) return res.status(404).json({ erro: 'Unidade não encontrada.' });
            return res.json(filial);
        } catch (erro) {
            return res.status(erro.code === '23505' ? 409 : 400).json({ erro: erro.code === '23505' ? 'CNPJ já cadastrado.' : 'Não foi possível atualizar unidade.' });
        }
    }

    static async excluir(req, res) {
        try {
            const filial = await UnidadeService.excluir(req.idEmpresa, req.params.id);
            if (!filial) return res.status(404).json({ erro: 'Filial não encontrada ou unidade matriz.' });
            return res.status(204).end();
        } catch (erro) {
            return res.status(409).json({ erro: 'Filial possui vínculos ou não pode ser excluída.' });
        }
    }
}

export default FilialController;
