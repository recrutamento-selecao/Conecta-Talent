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
            const body = req.body || {};
            const payload = {
                ...body,
                ...(body.quantidade_vagas !== undefined && body.quantidade_vagas !== ""
                    ? { quantidade_vagas: Number(body.quantidade_vagas) }
                    : {}),
                ...(body.id_unidade !== undefined && body.id_unidade !== ""
                    ? { id_unidade: Number(body.id_unidade) }
                    : {}),
            };

            const resultado = await vagaService.criarVaga(req.usuario.id, payload);
            return res.status(201).json(resultado);
        } catch (erro) {
            return res.status(400).json({ mensagem: erro.message });
        }
    }
}

export default VagaController;