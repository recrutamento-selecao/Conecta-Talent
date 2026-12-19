import {instalarAvisoSessao} from './utils/api.js';
import {confirmarCadastro} from './utils/confirmacao-cadastro.js';
import { processarRetornoOAuth } from './utils/oauth-candidato.js';
import { iniciarMascaras } from './utils/mascaras.js';
import { iniciarRouter } from './utils/router.js';

document.addEventListener('DOMContentLoaded', () => {
    iniciarMascaras();
    instalarAvisoSessao();
    if (window.location.pathname === "/oauth-retorno") processarRetornoOAuth(iniciarRouter);
    else if(location.pathname==='/cadastro-confirmado') confirmarCadastro(iniciarRouter);
    else iniciarRouter();
});