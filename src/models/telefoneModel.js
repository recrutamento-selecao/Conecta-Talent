import { connAdmin } from "../config/database.js";

class TelefoneModel {
    static extrairPartesTelefone(telefoneBruto) {
        let digitos = String(telefoneBruto || "").replace(/\D/g, "");

        if (digitos.length >= 12 && digitos.startsWith("55")) {
            digitos = digitos.slice(2);
        }

        if (digitos.length < 10) {
            throw new Error("Telefone inválido. Informe DDD + número (ex: 15999999999).");
        }

        return {
            ddd: digitos.slice(0, 2),
            numero: digitos.slice(2, 11)
        };
    }

    static async criarParaUsuario(id_usuario, telefoneBruto, tipo_telefone = "Celular") {
        const { ddd, numero } = this.extrairPartesTelefone(telefoneBruto);

        const { data: telefoneCriado, error: errTel } = await connAdmin
            .from("telefone")
            .insert({
                ddd,
                numero
            })
            .select()
            .single();

        if (errTel) throw errTel;

        const { error: errVinculo } = await connAdmin
            .from("usuario_telefone")
            .insert({
                id_usuario,
                id_telefone: telefoneCriado.id_telefone,
                tipo_telefone
            });

        if (errVinculo) {
            await connAdmin
                .from("telefone")
                .delete()
                .eq("id_telefone", telefoneCriado.id_telefone);
            throw errVinculo;
        }

        return telefoneCriado;
    }

    static async excluir(id_telefone) {
        const { error } = await connAdmin
            .from("telefone")
            .delete()
            .eq("id_telefone", id_telefone);

        if (error) throw error;
    }
}

export default TelefoneModel;