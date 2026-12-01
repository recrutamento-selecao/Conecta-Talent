# Banco de dados do candidato

O arquivo recebido do grupo contém duas versões da estrutura no mesmo texto e executa `DROP TABLE ... CASCADE`. Não execute esse bloco destrutivo em um banco com dados.

## O que foi preparado

`scripts/db_candidato.sql` cria somente o módulo do candidato:

- perfil pessoal e vínculo com `auth.users` por meio de `public.usuario`;
- telefones;
- currículos e bucket privado para arquivos PDF;
- formações, experiências, habilidades, certificados e idiomas;
- candidaturas e vagas favoritas;
- chaves estrangeiras, índices, validações e atualização automática de datas;
- políticas RLS para cada candidato acessar apenas os próprios registros.

O SQL também impede que uma candidatura use o currículo de outro candidato.

## Dependências

Execute primeiro o SQL base do grupo, que deve criar:

1. `public.usuario`;
2. `public.endereco`;
3. `public.vaga`.

A autenticação deve usar o Supabase Auth. O valor de `public.candidato.id_usuario` deve ser o mesmo UUID de `auth.users.id` e de `public.usuario.id_usuario`.

## Como executar no Supabase

1. Abra o projeto no Supabase.
2. Entre em **SQL Editor**.
3. Execute a estrutura base do grupo.
4. Abra e execute `scripts/db_candidato.sql`.
5. Abra e execute `scripts/verificar_db_candidato.sql`.

O segundo arquivo deve exibir todas as tabelas com `rls_ativo = true` e listar as políticas criadas.

## Ordem de cadastro no aplicativo

1. Criar o usuário no Supabase Auth.
2. Criar `public.usuario` com `perfil_usuario = 'Candidato'`.
3. Criar o endereço.
4. Criar `public.candidato` usando `auth.uid()` como `id_usuario`.
5. Criar telefones e vinculá-los em `public.usuario_telefone`.
6. Salvar currículo e demais dados profissionais.

Os arquivos de currículo devem ser enviados para o bucket `curriculos` usando o caminho:

```text
<id-do-usuario>/<nome-do-arquivo>.pdf
```

Exemplo:

```text
123e4567-e89b-12d3-a456-426614174000/curriculo-thiago.pdf
```

O bucket aceita apenas PDF de até 5 MB e não é público.

## Limite de integração

As políticas incluídas cobrem o acesso do candidato aos próprios dados. O acesso de recrutadores às candidaturas deve ser adicionado na integração do módulo de recrutamento, restringindo cada recrutador às vagas da própria empresa.

## Backend do perfil e endereço

Depois das duas estruturas anteriores, execute também o arquivo scripts/db_backend_candidato.sql.

Esse arquivo cria duas funções autenticadas e transacionais:

- public.obter_perfil_candidato();
- public.salvar_perfil_candidato(jsonb).

O servidor Express disponibiliza:

- GET /api/candidatos/perfil para consultar o candidato autenticado;
- PUT /api/candidatos/perfil para salvar candidato, endereço e telefones.

As duas rotas exigem o cabeçalho Authorization: Bearer access_token do Supabase Auth.

Para executar localmente:

1. Copie .env.example para .env.
2. Preencha SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY.
3. Execute npm run dev.
4. Consuma as rotas pela aplicação cliente ou por um cliente HTTP.
## Backend do cadastro inicial

O arquivo `scripts/db_cadastro_candidato.sql` cria o trigger `public.criar_candidato_apos_cadastro()`. Após um cadastro no Supabase Auth, ele grava automaticamente `usuario`, `candidato`, `endereco`, `telefone` e `usuario_telefone` na mesma transação.

Use `scripts/verificar_cadastro_candidato.sql` para conferir a função, o trigger e a configuração da data de nascimento. Nenhuma tela nova é adicionada por essa etapa.
### Contrato da tela de cadastro

A tela de duas etapas deve enviar `POST /api/candidatos/cadastro` com JSON neste formato:

```json
{
  "nomeCompleto": "João da Silva",
  "email": "joao@example.com",
  "cpf": "122.344.578-56",
  "telefone": "+55 17 99875-7521",
  "senha": "senha-segura",
  "confirmarSenha": "senha-segura",
  "aceitouTermos": true,
  "endereco": {
    "cep": "18000-001",
    "logradouro": "Rua das Flores",
    "numero": "123",
    "complemento": "Apt. 101",
    "bairro": "Centro",
    "cidade": "Sorocaba",
    "estado": "São Paulo"
  }
}
```

A rota cria a conta no Supabase Auth. O trigger grava candidato, endereço e telefone e a resposta informa se a confirmação por e-mail está pendente. O backend também aceita a sigla `SP` no campo `estado`. Senha e confirmação nunca são gravadas nos metadados públicos.
