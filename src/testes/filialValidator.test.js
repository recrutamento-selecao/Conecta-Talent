const UFS_VALIDAS = new Set([
    'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
    'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
    'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
]);

const apenasDigitos = (valor) => String(valor ?? '').replace(/\D/g, '');

function normalizarTipoEstabelecimento(valor) {
    if (valor === undefined || valor === null || String(valor).trim() === '') {
        return 'Filial';
    }
    const limpo = String(valor).trim().toLowerCase();
    if (limpo === 'matriz') return 'Matriz';
    if (limpo === 'filial') return 'Filial';
    return null;
}

export function lerCorpo(body = {}) {
    const fonte = body && typeof body === 'object' ? body : {};
    const campos = {};

    const nomeFantasia = String(
        fonte.nomeFantasia ?? fonte.nome_fantasia ?? ''
    ).trim();
    const cnpj = apenasDigitos(fonte.cnpj);
    const cepDigitos = apenasDigitos(fonte.cep);
    const cep = cepDigitos.length === 8
        ? `${cepDigitos.slice(0, 5)}-${cepDigitos.slice(5)}`
        : String(fonte.cep ?? '').trim();
    const logradouro = String(fonte.logradouro ?? '').trim();
    const numero = String(fonte.numero ?? '').trim();
    const complemento = String(fonte.complemento ?? '').trim();
    const bairro = String(fonte.bairro ?? '').trim();
    const cidade = String(fonte.cidade ?? '').trim();
    const uf = String(fonte.uf ?? fonte.estado ?? '').trim().toUpperCase();
    const tipoEstabelecimento = normalizarTipoEstabelecimento(
        fonte.tipoEstabelecimento ?? fonte.tipo_estabelecimento
    );

    if (nomeFantasia.length < 2 || nomeFantasia.length > 150) {
        campos.nomeFantasia = 'Informe um nome fantasia válido (entre 2 e 150 caracteres).';
    }

    if (cnpj.length !== 14) {
        campos.cnpj = 'CNPJ deve conter 14 dígitos.';
    }

    if (cepDigitos.length !== 8) {
        campos.cep = 'CEP deve conter 8 dígitos.';
    }

    if (!logradouro || logradouro.length > 150) {
        campos.logradouro = 'Informe um logradouro válido (até 150 caracteres).';
    }

    if (!numero || numero.length > 10) {
        campos.numero = 'Informe o número (até 10 caracteres).';
    }

    if (complemento.length > 100) {
        campos.complemento = 'Complemento deve ter no máximo 100 caracteres.';
    }

    if (!bairro || bairro.length > 100) {
        campos.bairro = 'Informe o bairro (até 100 caracteres).';
    }

    if (!cidade || cidade.length > 100) {
        campos.cidade = 'Informe a cidade (até 100 caracteres).';
    }

    if (!UFS_VALIDAS.has(uf)) {
        campos.uf = 'Informe uma UF válida.';
    }

    if (!tipoEstabelecimento) {
        campos.tipoEstabelecimento = "Tipo de estabelecimento deve ser 'Matriz' ou 'Filial'.";
    }

    const dados = {
        nomeFantasia,
        cnpj,
        cep,
        logradouro,
        numero,
        complemento,
        bairro,
        cidade,
        uf,
        tipoEstabelecimento: tipoEstabelecimento ?? 'Filial'
    };

    return { dados, campos };
}
