# Padrão visual de componentes — Vizinho Distribuidora

Este documento é a referência para criar e atualizar componentes visuais do aplicativo. A implementação dos tokens fica em `src/styles.css`; páginas e componentes usam as classes Tailwind sem duplicar valores de cor.

## Direção de arte

- Interface clara, acolhedora e mobile-first: Off-White quente como fundo, Grafite Profundo para texto e estrutura, Amarelo Ouro para ações e Vermelho para promoção/alerta.
- Use as cores semânticas (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `bg-primary`, `bg-wine`) em vez de cores literais nos componentes.
- Header pode usar fundo Grafite Profundo com texto claro; áreas de conteúdo, páginas e telas administrativas usam o fundo Off-White.
- A logo institucional está em `public/vizinho-logo.jpg`; remova visualmente o fundo branco com `mix-blend-multiply` sobre superfícies claras, sem adicionar fundo branco separado.
- O ícone de caneca do botão lateral está em `public/beer-mug-icon.jpg`; enquadre a arte central e use `mix-blend-multiply` sobre o botão dourado.
- Superfícies elevadas usam a cor `card` e borda `border`; mantenha a hierarquia visual por espaçamento, contraste e sombras suaves.

## Tokens de cor

- `background`: `#F6F5F2` — fundo padrão das páginas.
- `card` / `popover`: `#FAF9F6` — cards, drawers e modais.
- `primary-dark` / `foreground`: `#1F2126` — texto principal, cabeçalhos e superfícies escuras.
- `muted-foreground`: `#5A5E6B` — descrições, metadados e rótulos secundários.
- `primary` / `accent-gold`: `#F2B63D` — CTAs e estado ativo; sempre texto Grafite Profundo em negrito.
- `wine` / `accent-red`: `#FF0000` — promoção e alerta; texto Off-White.
- `border`: `#E5E3DD` — separadores e contornos discretos.

## Geometria e elevação

- Cards, containers, carrosséis e modais: `rounded-[10px]`.
- Botões, inputs e itens de lista: `rounded-[8px]`.
- Badges e etiquetas: `rounded-[6px]`.
- Evite cantos `rounded-2xl`, `rounded-3xl` e `rounded-full` em superfícies e controles. Arredondamento circular continua apropriado para avatares, indicadores compactos e elementos intrinsecamente circulares.
- Cartões de produto e painéis: `shadow-card`.
- Conteúdo flutuante, hero/carrosséis, gavetas, modal, carrinho fixo e pílula de navegação: `shadow-float`.
- Sombras devem ser suaves e neutras; não usar brilho colorido como sombra principal.

## Componentes e interação

- Botões primários: fundo `primary`, texto `primary-foreground` em peso bold, raio de 8px; hover/focus visíveis sem mudar para texto de baixo contraste.
- Inputs: superfície clara, borda sutil, raio de 8px, placeholder secundário e foco com anel dourado.
- Cards de produto: superfície `card`, borda fina, `rounded-[10px]`, `shadow-card`; preço e nome em grafite, etiquetas compactas; adicionar com botão dourado.
- Promoções: vermelho para o selo e texto claro; reserve-o para destaque breve e não para grandes fundos.
- Navegação sticky: superfície clara levemente translúcida com blur e borda inferior; seleções e categorias ativas usam Dourado com texto Grafite.
- Busca da vitrine: campo acessível com filtragem real dos produtos e controle compacto de ordenação por preço.
- Cards de categoria: ícone centralizado, rótulo curto e estado ativo em Dourado; mantenha a navegação de categorias sincronizada com o scroll da vitrine.
- Cards de produto: selo de status, favorito acionável, imagem destacada, preço e CTA de adição direta.
- Modal de produto: imagem ampla com ações flutuantes, opções, adicionais com toggle e barra inferior fixa de quantidade/subtotal.
- Drawers e modais: superfície clara, borda sutil, raio de 10px e `shadow-float`; preservar foco acessível, fechamento e contraste.
- Carrinho fixo: superfície clara quase opaca, `rounded-[10px]`, `shadow-float`; mantenha badge de contagem compacto e o total legível.
- Painel `/admin`: mesma identidade clara das demais páginas; cards de métrica com `shadow-card`, controles com cantos de 8–10px e CTA dourado.

## Responsividade e acessibilidade

- Desenvolva primeiro para telas pequenas e expanda com breakpoints Tailwind.
- Preserve alvos de toque confortáveis, estados hover/focus/pressed, rótulos acessíveis e contraste de texto.
- Não use cor como único indicador de estado; combine com texto, ícone ou forma.
- Mantenha rotas, comportamento existente e dados mock ao atualizar o visual.

## Estoque administrativo com Supabase

O painel `/admin` usa `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (publishable/anon apenas) configuradas no ambiente local e de deploy. O cliente browser nunca recebe uma service-role key. Aplique `supabase/migrations/20261128000000_admin_products_inventory.sql` no projeto Supabase antes de usar o estoque.

Provisionar no Supabase Auth duas contas com e-mails `ygor@vizinho.local` e `yuri@vizinho.local`, após confirmar que os identificadores fictícios são aceitos e rotacionar as senhas compartilhadas anteriormente. Senhas novas devem ser criadas no painel, nunca no repositório. Obtenha os UUIDs das contas no painel Auth e substitua os arrays vazios de UUID em `categories_admin_write`, `products_admin_write` e policies de `storage.objects` na migration/policies do projeto. Enquanto os UUIDs não forem configurados, as políticas negam todas as gravações.

O bucket público `product-images` permite leitura pública; upload e remoção ficam sujeitos às policies RLS de Storage. O formulário aceita um arquivo de até 5 MB em JPG, PNG ou WebP, envia primeiro e só remove a imagem anterior depois de salvar o produto.
