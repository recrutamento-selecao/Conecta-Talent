
const UFS = [
    'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
    'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
    'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
];

const apenasDigitos = (valor) =>
    String(valor ?? '').replace(/\D/g, '');

function cnpjValido(valor) {
    const cnpj = apenasDigitos(valor);

    if (cnpj.length !== 14 || /^(\d)\1+$/.test(cnpj)) {
        return false;
    }

    const digito = (base) => {
        const pesos = base.length === 12
            ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
            : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

        const soma = base.split('').reduce(
            (acc, n, i) => acc + Number(n) * pesos[i], 0
        );

        const resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    };

    const d1 = digito(cnpj.slice(0, 12));
    const d2 = digito(cnpj.slice(0, 12) + d1);

    return cnpj.endsWith(`${d1}${d2}`);
}

export function lerCorpo(corpo = {}) {
    const texto = (valor) => String(valor ?? '').trim();
    const campos = {};

    const dados = {
        nome_fantasia: texto(corpo.nomeFantasia),
        cnpj: apenasDigitos(corpo.cnpj),
        cep: apenasDigitos(corpo.cep),
        logradouro: texto(corpo.logradouro),
        numero: texto(corpo.numero),
        complemento: texto(corpo.complemento) || null,
        bairro: texto(corpo.bairro),
        cidade: texto(corpo.cidade),
        uf: texto(corpo.uf).toUpperCase()
    };

    if (dados.nome_fantasia.length < 2 ||
        dados.nome_fantasia.length > 150) {
        campos.nomeFantasia =
            'Informe o nome fantasia (até 150 caracteres).';
    }

    if (!cnpjValido(dados.cnpj)) {
        campos.cnpj = 'Informe um CNPJ válido.';
    }

    if (dados.cep.length !== 8) {
        campos.cep = 'Informe um CEP com 8 dígitos.';
    }

    if (!dados.logradouro || dados.logradouro.length > 150) {
        campos.logradouro =
            'Informe o logradouro (até 150 caracteres).';
    }

    if (!dados.numero || dados.numero.length > 20) {
        campos.numero = 'Informe o número (até 20 caracteres).';
    }

    if (dados.complemento && dados.complemento.length > 100) {
        campos.complemento =
            'O complemento aceita até 100 caracteres.';
    }

    if (!dados.bairro || dados.bairro.length > 100) {
        campos.bairro = 'Informe o bairro (até 100 caracteres).';
    }

    if (!dados.cidade || dados.cidade.length > 100) {
        campos.cidade = 'Informe a cidade (até 100 caracteres).';
    }

    if (!UFS.includes(dados.uf)) {
        campos.uf = 'Informe um estado válido.';
    }

    return { dados, campos };
}
