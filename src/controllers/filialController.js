import conn from '../config/database.js';

const TABELA = 'filial';
const COLUNAS = 'id_filial, nome_fantasia, cnpj, cep, logradouro, numero, complemento, bairro, cidade, uf';

const UFS = [
    'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB',
    'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
];

const apenasDigitos = (valor) => String(valor ?? '').replace(/\D/g, '');

function cnpjValido(valor) {
    const cnpj = apenasDigitos(valor);
    if (cnpj.length !== 14 || /^(\d)\1+$/.test(cnpj)) return false;

    const digito = (base) => {
        const pesos = base.length === 12
            ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
            : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
        const soma = base.split('').reduce((acc, n, i) => acc + Number(n) * pesos[i], 0);
        const resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    };

    const d1 = digito(cnpj.slice(0, 12));
    const d2 = digito(cnpj.slice(0, 12) + d1);
    return cnpj.endsWith(`${d1}${d2}`);
}

// Formato do banco (snake_case) -> formato da tela (camelCase)
const paraApi = (linha) => ({
    id: linha.id_filial,
    nomeFantasia: linha.nome_fantasia,
    cnpj: linha.cnpj,
    cep: linha.cep,
    logradouro: linha.logradouro,
    numero: linha.numero,
    complemento: linha.complemento ?? '',
    bairro: linha.bairro,
    cidade: linha.cidade,
    uf: linha.uf
});

// Lê e valida o corpo da requisição. Devolve { dados, campos } (campos = erros por campo)
function lerCorpo(corpo = {}) {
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

    if (dados.nome_fantasia.length < 2 || dados.nome_fantasia.length > 150) campos.nomeFantasia = 'Informe o nome fantasia (até 150 caracteres).';
    if (!cnpjValido(dados.cnpj)) campos.cnpj = 'Informe um CNPJ válido.';
    if (dados.cep.length !== 8) campos.cep = 'Informe um CEP com 8 dígitos.';
    if (!dados.logradouro || dados.logradouro.length > 150) campos.logradouro = 'Informe o logradouro (até 150 caracteres).';
    if (!dados.numero || dados.numero.length > 20) campos.numero = 'Informe o número (até 20 caracteres).';
    if (dados.complemento && dados.complemento.length > 100) campos.complemento = 'O complemento aceita até 100 caracteres.';
    if (!dados.bairro || dados.bairro.length > 100) campos.bairro = 'Informe o bairro (até 100 caracteres).';
    if (!dados.cidade || dados.cidade.length > 100) campos.cidade = 'Informe a cidade (até 100 caracteres).';
    if (!UFS.includes(dados.uf)) campos.uf = 'Informe um estado válido.';

    return { dados, campos };
}

function responderFalha(res, erro) {
    // 23505 = violação de unicidade (CNPJ já cadastrado)
    if (erro?.code === '23505') {
        return res.status(409).json({ error: 'Já existe uma filial cadastrada com este CNPJ.' });
    }
    console.error('Erro ao processar filial:', erro);
    return res.status(500).json({ error: 'Erro interno ao processar a filial.' });
}

const lerId = (req) => {
    const id = Number(req.params.id);
    return Number.isInteger(id) && id > 0 ? id : null;
};

// GET /filiais
export async function listar(req, res) {
    try {
        const { data, error } = await conn
            .from(TABELA)
            .select(COLUNAS)
            .eq('id_empresa', req.idEmpresa)
            .order('nome_fantasia', { ascending: true });

        if (error) return responderFalha(res, error);
        return res.status(200).json(data.map(paraApi));
    } catch (erro) {
        return responderFalha(res, erro);
    }
}

// POST /filiais
export async function criar(req, res) {
    const { dados, campos } = lerCorpo(req.body);
    if (Object.keys(campos).length) {
        return res.status(400).json({ error: 'Dados inválidos.', campos });
    }

    try {
        const { data, error } = await conn
            .from(TABELA)
            .insert({ ...dados, id_empresa: req.idEmpresa })
            .select(COLUNAS)
            .single();

        if (error) return responderFalha(res, error);
        return res.status(201).json(paraApi(data));
    } catch (erro) {
        return responderFalha(res, erro);
    }
}

// PUT /filiais/:id
export async function atualizar(req, res) {
    const id = lerId(req);
    if (!id) return res.status(400).json({ error: 'Identificador inválido.' });

    const { dados, campos } = lerCorpo(req.body);
    if (Object.keys(campos).length) {
        return res.status(400).json({ error: 'Dados inválidos.', campos });
    }

    try {
        // O filtro por id_empresa impede alterar filial de outra empresa
        const { data, error } = await conn
            .from(TABELA)
            .update(dados)
            .eq('id_filial', id)
            .eq('id_empresa', req.idEmpresa)
            .select(COLUNAS)
            .maybeSingle();

        if (error) return responderFalha(res, error);
        if (!data) return res.status(404).json({ error: 'Filial não encontrada.' });
        return res.status(200).json(paraApi(data));
    } catch (erro) {
        return responderFalha(res, erro);
    }
}

// DELETE /filiais/:id
export async function excluir(req, res) {
    const id = lerId(req);
    if (!id) return res.status(400).json({ error: 'Identificador inválido.' });

    try {
        const { data, error } = await conn
            .from(TABELA)
            .delete()
            .eq('id_filial', id)
            .eq('id_empresa', req.idEmpresa)
            .select('id_filial');

        if (error) return responderFalha(res, error);
        if (!data || data.length === 0) return res.status(404).json({ error: 'Filial não encontrada.' });
        return res.status(204).end();
    } catch (erro) {
        return responderFalha(res, erro);
    }
}