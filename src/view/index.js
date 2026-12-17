import { processarRetornoOAuth } from './utils/oauth-candidato.js';
import { iniciarMascaras } from './utils/mascaras.js';
import { iniciarRouter } from './utils/router.js';

document.addEventListener('DOMContentLoaded', () => {
    iniciarMascaras();
    if (window.location.pathname === "/oauth-retorno") processarRetornoOAuth(iniciarRouter);
    else iniciarRouter();
});