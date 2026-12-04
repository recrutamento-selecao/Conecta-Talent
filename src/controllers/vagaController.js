import conn from "../config/database.js";
import vagaService from "../services/vagaService.js";

class VagaController {
    static async listar(req, res) {
        try {
            const { data, error } = await conn
                .from("vaga")
                .select(`
                    *,
                    unidade (
                        id_unidade,
                        endereco (
                            cidade,
                            estado
                        ),
                        empresa (
                            razao_social
                        )
                    )
                `);

            if (error) {
                console.error("Erro Supabase em listar:", error);
                return res.status(400).json({ mensagem: error.message });
            }

            return res.status(200).json(data || []);
        } catch (erro) {
            return res.status(500).json({ mensagem: `Erro ao listar vagas: ${erro.message}` });
        }
    }

    static async criar(req, res) {
        try {
            const resultado = await vagaService.criarVaga(req.body, req.usuario.id);
            return res.status(201).json(resultado);
        } catch (erro) {
            return res.status(400).json({ mensagem: erro.message });
        }
    }
}

export default VagaController;