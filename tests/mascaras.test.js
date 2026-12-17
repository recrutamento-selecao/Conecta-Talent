import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mascararCPF, mascararTelefone } from '../src/view/utils/mascaras.js';
import { mascararCNPJ, validarCNPJ } from '../src/view/utils/cnpj.js';
test('CPF: máscara completa e idempotente',()=>{assert.equal(mascararCPF('12345678901'),'123.456.789-01');assert.equal(mascararCPF('123.456.789-01'),'123.456.789-01');});
test('telefone: fixo, celular e DDI brasileiro',()=>{assert.equal(mascararTelefone('1134567890'),'(11) 3456-7890');assert.equal(mascararTelefone('+55 (11) 912345678'),'(11) 91234-5678');});
test('CNPJ: máscara e dígitos verificadores',()=>{assert.equal(mascararCNPJ('11222333000181'),'11.222.333/0001-81');assert.equal(validarCNPJ('11.222.333/0001-81'),true);assert.equal(validarCNPJ('11.222.333/0001-80'),false);assert.equal(mascararCNPJ('12ABC34501DE35'),'12.ABC.345/01DE-35');});
