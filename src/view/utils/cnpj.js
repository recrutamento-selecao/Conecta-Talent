export function normalizarCNPJ(valor) {
    return String(valor ?? '').toUpperCase().replace(/[.\/-]/g, '').trim();
}
export function mascararCNPJ(valor) {
    const d = String(valor ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0,14);
    return d.slice(0,2) + (d.length>2 ? '.'+d.slice(2,5) : '') + (d.length>5 ? '.'+d.slice(5,8) : '') + (d.length>8 ? '/'+d.slice(8,12) : '') + (d.length>12 ? '-'+d.slice(12) : '');
}
export function validarCNPJ(valor) {
    const texto = String(valor ?? '').trim().toUpperCase();
    if (!/^(?:[A-Z0-9]{12}\d{2}|[A-Z0-9]{2}\.[A-Z0-9]{3}\.[A-Z0-9]{3}\/[A-Z0-9]{4}-\d{2})$/.test(texto)) return false;
    const cnpj = normalizarCNPJ(texto);
    if (/^(\d)\1{13}$/.test(cnpj)) return false;
    function digito(base) {
        let peso = base.length - 7;
        let soma = 0;
        for (const numero of base) {
            soma += (numero.charCodeAt(0) - 48) * peso--;
            if (peso < 2) peso = 9;
        }
        const resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    }
    return digito(cnpj.slice(0, 12)) === Number(cnpj[12]) && digito(cnpj.slice(0, 13)) === Number(cnpj[13]);
}
