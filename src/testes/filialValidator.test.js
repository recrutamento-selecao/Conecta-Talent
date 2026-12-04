import test from 'node:test';
import assert from 'node:assert/strict';
import { lerCorpo } from '../validators/filialValidator.js';

const filialValida = {
    nomeFantasia: 'Filial Centro',
    cnpj: '11222333000181',
    cep: '18010000',
    logradouro: 'Rua Central',
    numero: '100',
    complemento: '',
    bairro: 'Centro',
    cidade: 'Sorocaba',
    uf: 'SP'
};

test('deve aceitar dados válidos de uma filial', () => {
    const { dados, campos } = lerCorpo(filialValida);

    assert.deepEqual(campos, {});
    assert.equal(dados.nome_fantasia, 'Filial Centro');
    assert.equal(dados.uf, 'SP');
});

test('deve rejeitar CNPJ inválido', () => {
    const { campos } = lerCorpo({
        ...filialValida,
        cnpj: '12345678901234'
    });

    assert.ok(campos.cnpj);
});

test('deve rejeitar CEP com quantidade incorreta de dígitos', () => {
    const { campos } = lerCorpo({
        ...filialValida,
        cep: '1234567'
    });

    assert.ok(campos.cep);
});

test('deve rejeitar estado inválido', () => {
    const { campos } = lerCorpo({
        ...filialValida,
        uf: 'XX'
    });

    assert.ok(campos.uf);
});