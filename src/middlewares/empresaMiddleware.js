import jwt from 'jsonwebtoken';
import pool from '../config/database.js';

const JWT_SECRET = process.env.JWT_SECRET || 'chave-secreta-desenvolvimento';

export default async function empresaAutenticada(req, res, next) {
    try {
        const authHeader = req.headers.authorization || '';
        const token = authHeader.startsWith('Bearer ')
            ? authHeader.slice(7).trim()
            : (req.cookies?.token || req.headers['x-access-token'] || '');

        if (!token) {
            return res.status(401).json({ mensagem: 'Token de autenticação não informado.' });
        }

        const payload = jwt.verify(token, JWT_SECRET);
        const idUsuario = payload.id_usuario ?? payload.sub ?? payload.id ?? null;

        if (!idUsuario) {
            return res.status(401).json({ mensagem: 'Token sem identificação de usuário.' });
        }

        const { rows: userRows } = await pool.query(
            `SELECT id_usuario, perfil_usuario, ativo
             FROM public.usuario
             WHERE id_usuario = $1
             LIMIT 1`,
            [idUsuario]
        );

        const usuarioDb = userRows[0];
        if (!usuarioDb || usuarioDb.ativo === false) {
            return res.status(401).json({ mensagem: 'Usuário não encontrado ou inativo.' });
        }

        if (usuarioDb.perfil_usuario !== 'Empresa') {
            return res.status(403).json({ mensagem: 'Acesso restrito a contas de Empresa.' });
        }

        const { rows: empRows } = await pool.query(
            `SELECT id_empresa, id_usuario, razao_social, tipo_empresa, porte
             FROM public.empresa
             WHERE id_usuario = $1
             LIMIT 1`,
            [idUsuario]
        );

        const empresaDb = empRows[0] ?? null;

        req.usuario = {
            id_usuario: usuarioDb.id_usuario,
            perfil_usuario: usuarioDb.perfil_usuario,
            ativo: usuarioDb.ativo
        };

        req.empresa = empresaDb
            ? {
                id_empresa: empresaDb.id_empresa,
                id_usuario: empresaDb.id_usuario,
                razao_social: empresaDb.razao_social,
                tipo_empresa: empresaDb.tipo_empresa,
                porte: empresaDb.porte
            }
            : {
                id_empresa: null,
                id_usuario: usuarioDb.id_usuario
            };

        return next();
    } catch (err) {
        if (err.name === 'TokenExpiredError') {
            return res.status(401).json({ mensagem: 'Sessão expirada. Faça login novamente.' });
        }
        return res.status(401).json({ mensagem: 'Token inválido.' });
    }
}