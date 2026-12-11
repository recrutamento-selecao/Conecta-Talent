import pool from '../config/database.js';

const CAMPOS_EMPRESA = `
    id_empresa,
    id_empresa AS id,
    id_usuario,
    razao_social,
    tipo_empresa,
    porte
`;

export async function buscarUsuarioPorId(idUsuario) {
    if (!idUsuario) return null;
    const { rows } = await pool.query(
        `SELECT id_usuario, perfil_usuario, ativo, data_registro
         FROM public.usuario
         WHERE id_usuario = $1
         LIMIT 1`,
        [idUsuario]
    );
    return rows[0] ?? null;
}

export async function buscarPorId(idEmpresa) {
    const { rows } = await pool.query(
        `SELECT ${CAMPOS_EMPRESA}
         FROM public.empresa
         WHERE id_empresa = $1
         LIMIT 1`,
        [idEmpresa]
    );
    return rows[0] ?? null;
}

export async function buscarPorUsuarioId(idUsuario) {
    if (!idUsuario) return null;
    const { rows } = await pool.query(
        `SELECT ${CAMPOS_EMPRESA}
         FROM public.empresa
         WHERE id_usuario = $1
         LIMIT 1`,
        [idUsuario]
    );
    return rows[0] ?? null;
}

export async function criar(dados) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        if (dados.garantirPerfilEmpresa) {
            await client.query(
                `UPDATE public.usuario
                 SET perfil_usuario = 'Empresa'
                 WHERE id_usuario = $1`,
                [dados.idUsuario]
            );
        }

        const { rows } = await client.query(
            `INSERT INTO public.empresa (
                id_usuario, razao_social, tipo_empresa, porte
            ) VALUES ($1, $2, $3, $4)
            RETURNING ${CAMPOS_EMPRESA}`,
            [
                dados.idUsuario,
                dados.razaoSocial,
                dados.tipoEmpresa,
                dados.porte
            ]
        );

        await client.query('COMMIT');
        return rows[0];
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
}

export async function atualizar(idEmpresa, dados) {
    const { rows } = await pool.query(
        `UPDATE public.empresa SET
            razao_social = $1,
            tipo_empresa = $2,
            porte = $3
         WHERE id_empresa = $4
         RETURNING ${CAMPOS_EMPRESA}`,
        [
            dados.razaoSocial,
            dados.tipoEmpresa,
            dados.porte,
            idEmpresa
        ]
    );
    return rows[0] ?? null;
}