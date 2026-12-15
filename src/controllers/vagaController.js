import VagaService from "../services/vagaService.js";

class VagaController {
  static async criar(req, res) {
    try {
      const idUsuario = req.user?.id || req.usuario?.id;
      const resultado = await VagaService.criar(idUsuario, req.body, req.recrutador);

      return res.status(201).json({
        mensagem: "Vaga publicada com sucesso!",
        vaga: resultado.vaga,
        etapas: resultado.etapas,
        id_recrutador: resultado.recrutador.id_recrutador,
        id_unidade: resultado.unidade.id_unidade
      });
    } catch (err) {
      return res.status(400).json({
        erro: err.message || "Erro ao publicar vaga."
      });
    }
  }

  static async listar(req, res) {
    try {
      const idUsuario = req.user?.id || req.usuario?.id;
      const ehEmpresa =
        req.perfilEfetivo === "empresa" ||
        String(req.usuarioPerfil?.perfil_usuario || "").trim().toLowerCase() === "empresa";

      const vagas = ehEmpresa
        ? await VagaService.listarDaEmpresa(idUsuario)
        : await VagaService.listarDoRecrutador(idUsuario, req.recrutador);

      return res.status(200).json({ vagas });
    } catch (err) {
      return res.status(400).json({
        erro: err.message || "Erro ao listar vagas."
      });
    }
  }

  static async listarPublicas(req, res) {
    try {
      const vagas = await VagaService.listarPublicas(req.query || {});
      return res.status(200).json({ vagas });
    } catch (err) {
      return res.status(400).json({
        erro: err.message || "Erro ao listar vagas públicas."
      });
    }
  }
}

export default VagaController;