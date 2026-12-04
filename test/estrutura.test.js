import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

async function arquivosJs(diretorio) {
  const saida = [];
  for (const item of await readdir(diretorio, { withFileTypes: true })) {
    const destino = path.join(diretorio, item.name);
    if (item.isDirectory()) saida.push(...await arquivosJs(destino));
    else if (item.name.endsWith('.js')) saida.push(destino);
  }
  return saida;
}

test('todos os imports relativos do frontend existem', async () => {
  const raiz = path.resolve('src/view');
  for (const arquivo of await arquivosJs(raiz)) {
    const codigo = await readFile(arquivo, 'utf8');
    for (const match of codigo.matchAll(/from\s+['"](\.\.?\/[^'"]+)['"]/g)) {
      const destino = path.resolve(path.dirname(arquivo), match[1]);
      await assert.doesNotReject(access(destino), `${path.relative(raiz, arquivo)} importa arquivo ausente: ${match[1]}`);
    }
  }
});

test('router usa somente folhas de estilo existentes', async () => {
  const router = await readFile('src/view/utils/router.js', 'utf8');
  for (const match of router.matchAll(/['"]\.\/view\/css\/([^'"]+)['"]/g)) {
    await assert.doesNotReject(access(path.join('src/view/css', match[1])), `CSS ausente: ${match[1]}`);
  }
});
