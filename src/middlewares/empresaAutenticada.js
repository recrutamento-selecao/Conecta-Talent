import conn from '../config/database.js';

/**
 * Exige um token de sessão do Supabase no cabeçalho "Authorization: Bearer <token>"
 * e descobre a empresa do usuário logado. Preenche req.usuario e req.idEmpresa.
 *
 * PREMISSA: a empresa do usuário é a linha de public.empresa cujo id_usuario
 * é o id do usuário autenticado. Se o vínculo no seu banco for outro, ajuste
 * apenas a consulta marcada abaixo; as rotas de filial usam só req.idEmpresa.
 */
export default async function empresaAutenticada(req, res, next) {
    try {
        const [tipo, token] = (req.headers.authorization || '').split(' ');
        if (tipo !== 'Bearer' || !token) {
            return res.status(401).json({ error: 'Não autenticado.' });
        }

        const { data, error } = await conn.auth.getUser(token);
        if (error || !data?.user) {
            return res.status(401).json({ error: 'Sessão inválida ou expirada.' });
        }

        // --- Ajuste aqui se o vínculo usuário -> empresa for diferente ---
        const { data: empresa, error: erroEmpresa } = await conn
            .from('empresa')
            .select('id_empresa')
            .eq('id_usuario', data.user.id)
            .maybeSingle();
        // ------------------------------------------------------------------

        if (erroEmpresa) {
            console.error('Erro ao buscar a empresa do usuário:', erroEmpresa);
            return res.status(500).json({ error: 'Erro interno no servidor.' });
        }
        if (!empresa) {
            return res.status(403).json({ error: 'Apenas contas de empresa podem gerenciar filiais.' });
        }

        req.usuario = data.user;
        req.idEmpresa = empresa.id_empresa;
        return next();
    } catch (err) {
        console.error('Erro interno no middleware de empresa:', err);
        return res.status(500).json({ error: 'Erro interno no servidor.' });
    }
}