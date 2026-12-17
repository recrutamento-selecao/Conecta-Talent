// Cria uma sessão isolada para comprovar a titularidade da conta.
export async function confirmarEAtualizarSenha({ usuario, senhaAtual, novaSenha, criarCliente, admin }) {
    const cliente = criarCliente();
    const { data, error } = await cliente.auth.signInWithPassword({
        email: usuario.email, password: senhaAtual
    });
    if (error || !data?.user || data.user.id !== usuario.id) {
        throw new Error("Senha atual incorreta ou não foi possível confirmar sua identidade.");
    }
    // A sessão temporária não deve substituir nem revogar as demais sessões.
    await cliente.auth.signOut({ scope: "local" }).catch(() => {});
    const { error: erroAtualizacao } = await admin.auth.admin.updateUserById(usuario.id, { password: novaSenha });
    if (erroAtualizacao) throw new Error(erroAtualizacao.message || "Erro ao atualizar a senha no Supabase.");
}
