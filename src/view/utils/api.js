export async function api(caminho, opcoes = {}) {
    const token = localStorage.getItem('token');
    const resposta = await fetch(caminho, {
        ...opcoes,
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...opcoes.headers
        }
    });
    const dados = resposta.status === 204 ? null : await resposta.json().catch(() => null);
    if (!resposta.ok) {
        throw new Error(dados?.erro || 'Falha na operação.');
    }
    return dados;
}

export function limparSessao() {
    for (const chave of ['token', 'usuarioLogado', 'perfilUsuario', 'conecta_talent_perfil_candidato_v1']) {
        localStorage.removeItem(chave);
    }
    delete window.perfilCandidatoState;
}
