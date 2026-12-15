import { connAdmin } from "../config/database.js";

class CurriculoPerfilModel {
    static async buscarPorUsuario(id_usuario) {
        const { data: candidato, error } = await connAdmin
            .from("candidato")
            .select(`
                *,
                endereco (*),
                formacao (*),
                experiencia_profissional (*),
                certificado (*),
                idioma (*),
                habilidade (*)
            `)
            .eq("id_usuario", id_usuario)
            .maybeSingle();

        if (error) throw error;
        return candidato;
    }

    static async salvarTudo(id_usuario, estado) {
        const candidatoAtual = await this.buscarPorUsuario(id_usuario);
        if (!candidatoAtual) {
            throw new Error("Perfil de candidato não encontrado para este usuário.");
        }

        const id_candidato = candidatoAtual.id_candidato;
        const dp = estado.dadosPessoais || {};

        if (candidatoAtual.id_endereco) {
            const { error: errEnd } = await connAdmin
                .from("endereco")
                .update({
                    logradouro: (dp.logradouro || "").trim().slice(0, 150),
                    numero: (dp.numero || "").trim().slice(0, 10),
                    complemento: dp.complemento?.trim()?.slice(0, 100) || null,
                    bairro: (dp.bairro || "").trim().slice(0, 100),
                    cidade: (dp.cidade || "").trim().slice(0, 100),
                    estado: (dp.estado || "").trim().toUpperCase().slice(0, 2),
                    cep: (dp.cep || "").trim().slice(0, 9)
                })
                .eq("id_endereco", candidatoAtual.id_endereco);

            if (errEnd) throw errEnd;
        }

        const { error: errCand } = await connAdmin
            .from("candidato")
            .update({
                nome: (dp.nomeCompleto || candidatoAtual.nome).trim().slice(0, 150),
                cpf: (dp.cpf || candidatoAtual.cpf).trim().slice(0, 14),
                data_nascimento: dp.dataNascimento || candidatoAtual.data_nascimento,
                linkedin: dp.linkedin?.trim()?.slice(0, 255) || null,
                url_portfolio: dp.portfolio?.trim()?.slice(0, 255) || null
            })
            .eq("id_candidato", id_candidato);

        if (errCand) throw errCand;

        await connAdmin.from("formacao").delete().eq("id_candidato", id_candidato);
        if (estado.formacaoAcademica?.length) {
            const mapaStatus = {
                "Cursando": "Em andamento",
                "Em andamento": "Em andamento",
                "Concluído": "Concluído",
                "Trancado": "Trancado"
            };

            const linhasFormacao = estado.formacaoAcademica.map((f) => ({
                id_candidato,
                curso: (f.curso || "").trim().slice(0, 150),
                instituicao: (f.instituicao || "").trim().slice(0, 150),
                nivel: (f.grau || "Graduação").trim().slice(0, 50),
                status_formacao: mapaStatus[f.situacao] || "Em andamento",
                data_inicio: f.inicio,
                data_fim: f.conclusao || null,
                descricao_formacao: (f.descricao || f.curso || "Formação").trim().slice(0, 150)
            }));

            const { error } = await connAdmin.from("formacao").insert(linhasFormacao);
            if (error) throw error;
        }

        await connAdmin.from("experiencia_profissional").delete().eq("id_candidato", id_candidato);
        if (estado.experienciaProfissional?.length) {
            const linhasExp = estado.experienciaProfissional.map((e) => ({
                id_candidato,
                cargo: (e.cargo || "").trim().slice(0, 100),
                empresa: (e.empresa || "").trim().slice(0, 150),
                data_inicio: e.inicio,
                data_fim: e.atual ? null : (e.conclusao || null),
                emprego_atual: Boolean(e.atual),
                descricao_experiencia: e.descricao?.trim() || null
            }));

            const { error } = await connAdmin.from("experiencia_profissional").insert(linhasExp);
            if (error) throw error;
        }

        await connAdmin.from("certificado").delete().eq("id_candidato", id_candidato);
        if (estado.cursosCertificados?.length) {
            const linhasCert = estado.cursosCertificados.map((c) => ({
                id_candidato,
                nome_certificado: (c.nome || "").trim().slice(0, 150),
                instituicao: (c.instituicao || "").trim().slice(0, 150),
                data_emissao: c.inicio,
                carga_horaria: Number(c.cargaHoraria) || 0
            }));

            const { error } = await connAdmin.from("certificado").insert(linhasCert);
            if (error) throw error;
        }

        await connAdmin.from("idioma").delete().eq("id_candidato", id_candidato);
        if (estado.idiomas?.length) {
            const linhasIdioma = estado.idiomas.map((i) => ({
                id_candidato,
                nome: (i.idioma || "").trim().slice(0, 100),
                proficiencia: i.nivel
            }));

            const { error } = await connAdmin.from("idioma").insert(linhasIdioma);
            if (error) throw error;
        }

        await connAdmin.from("habilidade").delete().eq("id_candidato", id_candidato);
        if (estado.habilidades?.length) {
            const linhasHab = estado.habilidades.map((h) => ({
                id_candidato,
                nome_habilidade: String(h).trim().slice(0, 100),
                nivel: "Intermediário"
            }));

            const { error } = await connAdmin.from("habilidade").insert(linhasHab);
            if (error) throw error;
        }

        if (estado.diversidade) {
            const { data: userData } = await connAdmin.auth.admin.getUserById(id_usuario);
            await connAdmin.auth.admin.updateUserById(id_usuario, {
                user_metadata: {
                    ...(userData?.user?.user_metadata || {}),
                    genero: dp.genero || "",
                    estadoCivil: dp.estadoCivil || "",
                    rg: dp.rg || "",
                    diversidade: estado.diversidade
                }
            });
        }

        return await this.buscarPorUsuario(id_usuario);
    }
}

export default CurriculoPerfilModel;