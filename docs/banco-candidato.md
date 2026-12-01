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
