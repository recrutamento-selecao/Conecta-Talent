class AdministradorMiddleware {
  static validarAdministrador(req, res, next) {
    return next();
  }
}

export default AdministradorMiddleware;