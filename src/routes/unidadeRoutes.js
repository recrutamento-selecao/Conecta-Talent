import express from 'express';

import * as unidadeController from '../controllers/unidadeController.js';

import * as authMiddleware from '../middlewares/authMiddleware.js';
 
const autenticar =

  typeof authMiddleware === 'function'

    ? authMiddleware

    : authMiddleware.autenticar ||

      authMiddleware.authMiddleware ||

      authMiddleware.verificarToken ||

      authMiddleware.default;
 
if (typeof autenticar !== 'function') {

  throw new Error(

    'authMiddleware não exporta uma função de autenticação reconhecida. ' +

      'Verifique os exports em src/middlewares/authMiddleware.js'

  );

}
 
const router = express.Router();
 
router.use(autenticar);
 
router.get('/', unidadeController.listar);

router.get('/:id', unidadeController.buscarPorId);

router.post('/', unidadeController.criar);

router.put('/:id', unidadeController.editar);

router.delete('/:id', unidadeController.remover);
 
export default router;

 