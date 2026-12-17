export function normalizarTelefones(telefones) {
    if (!Array.isArray(telefones) || telefones.length > 20) throw new Error('Lista de telefones inválida.');
    return telefones.map(tel => {
        const ddi = String(tel.ddi || '55').replace(/\D/g, '');
        const ddd = String(tel.ddd || '').replace(/\D/g, '');
        const numero = String(tel.numero || '').replace(/\D/g, '');
        const tipo_telefone = String(tel.tipo_telefone || tel.tipoTelefone || 'Comercial').trim();
        if (!/^[1-9]\d{0,2}$/.test(ddi) || !/^[1-9]\d$/.test(ddd) || !/^[1-9]\d{7,8}$/.test(numero) || !tipo_telefone || tipo_telefone.length > 20) {
            throw new Error('Informe DDI, DDD, número de 8 ou 9 dígitos e tipo de telefone válidos.');
        }
        return { ddi, ddd, numero, tipo_telefone };
    });
}
export function separarTelefone(valor, tipo = 'Celular') {
    let digitos = String(valor ?? '').replace(/\D/g, '');
    if (digitos.length > 11 && digitos.startsWith('55')) digitos = digitos.slice(2);
    return normalizarTelefones([{ ddi: '55', ddd: digitos.slice(0, 2), numero: digitos.slice(2), tipo_telefone: tipo }])[0];
}
