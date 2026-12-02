import conn, { connAdmin } from "../config/database.js";

class AuthService {
  static async cadastrar(nome, email, senha, tipo_usuario) {
    const { data: auth, error } = await conn.auth.signUp({
      email,
      password: senha,
      options: {
        data: {
          display_name: nome,
        },
      },
    });

    if (error) throw error;

    const id_usuario = auth.user.id;

    const { data: dadosUsuario, error: erroUsuario } = await connAdmin
      .from("usuario")
      .insert({
        id_usuario,
        perfil_usuario: tipo_usuario,
      })
      .select()
      .single();

    if (erroUsuario) {
      await connAdmin.auth.admin.deleteUser(id_usuario);
      throw erroUsuario;
    }

    return {
      auth,
      dadosUsuario,
    };
  }

  static async login(email, senha) {
    const { data, error } = await conn.auth.signInWithPassword({
      email,
      password: senha,
    });

    if (error) throw error;
    return data;
  }

  static async buscarPorIdUsuario(id_usuario) {
    if (!id_usuario) {
      return null;
    }

    const { data, error } = await connAdmin
      .from("usuario")
      .select("*")
      .eq("id_usuario", id_usuario)
      .maybeSingle();

    if (error) {
      throw error;
    }

    return data;
  }
}

export default AuthService;