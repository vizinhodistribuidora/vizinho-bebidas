# Vizinho Distribuidora

Aplicação web mobile-first para delivery de bebidas, construída com React, TypeScript e TanStack Start. A interface usa dados demonstrativos na loja e nas abas de pedidos/curadoria; o estoque administrativo é conectado ao Supabase.

## Desenvolvimento

Requisitos: Node.js 22.12+ e pnpm.

```sh
pnpm install
pnpm dev
```

## Supabase — estoque do lojista

Configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` no ambiente de desenvolvimento e de deploy. Use somente a URL e chave publishable/anon; nunca exponha uma chave `service_role` no navegador.

Aplique `supabase/migrations/20261128000000_admin_products_inventory.sql` antes de acessar Estoque. A migration cria `categories`, `products`, os seeds iniciais, RLS e o bucket público `product-images`. As policies de escrita usam uma allow-list inicialmente vazia, portanto negam gravações até a configuração dos dois usuários aprovados.

No Supabase Auth, provisionar `ygor@vizinho.local` e `yuri@vizinho.local`, confirmando primeiro os e-mails de mapeamento. Senhas compartilhadas previamente devem ser consideradas expostas e rotacionadas; configure novas senhas pelo painel Supabase, nunca no código. Depois, obtenha os UUIDs de `auth.users` e atualize os arrays vazios `ARRAY[]::uuid[]` das policies `categories_admin_write`, `products_admin_write` e policies do bucket `product-images` com os UUIDs autorizados.

Se as variáveis não estiverem definidas, o formulário de acesso ao Estoque informa a configuração necessária. Erros de schema indicam que a migration ainda precisa ser aplicada. Pedidos e Curadoria Visual permanecem com os dados demonstrativos existentes.

## Build de produção

```sh
pnpm build
```

O projeto usa TanStack Start com Nitro no preset Vercel. Importe o repositório na Vercel e mantenha o comando de build `pnpm build`; não é necessário adicionar rewrites de SPA, pois o servidor do TanStack Start atende as rotas e os assets de `public/` são servidos diretamente.
