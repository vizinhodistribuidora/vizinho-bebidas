# Design System — Vizinho Distribuidora

Estética: **Tactile Editorial Retail**. Interface de varejo editorial, nítida e tátil. Este documento é obrigatório para qualquer alteração de UI. A Hero segue adicionalmente `HERO_MOTION_RULES.md`.

## 1. Superfícies

| Token | Valor |
| --- | --- |
| Fundo do app | `#F6F5F2` (off-white quente) — `bg-background` |
| Card | `#FFFFFF` — `bg-card` |
| Borda do card | `1px solid rgba(31,33,38,0.07)` — `border-border` |
| Sombra de elevação | `0 6px 20px rgba(31,33,38,0.06)` — `shadow-card` |

Raio padrão: `10px` em cards, `8px` em botões internos.

## 2. Cores — alto contraste sólido

- Grafite `#1f2126` (`primary-dark` / texto / pílula da sacola)
- Amarelo Ouro `#f2b63d` (`primary` / ação principal / preço na pílula)
- Vermelho `#ff0000` (`accent-red` / promo, badges de contagem)
- Branco `#ffffff`

**PROIBIDO** usar gradientes (`bg-gradient-*`, `bg-linear-*`, `linear-gradient`, `radial-gradient`) em cards, banners, textos ou fundos. Para legibilidade sobre imagem, use blocos sólidos. Sem `bg-clip-text`, sem halos coloridos.

## 3. Tipografia de preço

Todo valor monetário (`R$`) usa `font-extrabold` + `tabular-nums` (`font-variant-numeric: tabular-nums`) para que os dígitos nunca tremam ao animar. Valores que mudam (sacola, subtotal) usam `<AnimatedPrice />`.

## 4. Física tátil

- Todo elemento clicável responde com `whileTap={{ scale: 0.96 }}`.
- Transição `spring` firme: `stiffness: 420, damping: 28`.
- Use as constantes de `src/lib/motion.ts`: `SPRING` e `tap` (`<motion.button {...tap} />`).
- Respeitar `prefers-reduced-motion`.

## 5. Padrões de motion globais

1. **Dynamic Pill** (`cart-bar.tsx`): pílula flutuante `#1f2126`, texto branco, badge `#ff0000`, total `#f2b63d`. Usa `layout` para expandir/contrair; dá "salto de recepção" (`scale: [1, 1.05, 1]`) a cada item adicionado; total anima como odômetro.
2. **Fly-to-Bag** (`fly-to-bag.tsx`): bolinha `#f2b63d` sai do ponto do toque em arco até a pílula. Dispare com `useFlyToBag()` + `pointFromEvent(event)` **somente após** a adição ser aceita pelo estoque.
3. **Scroll Reveal** (`product-card.tsx`): `y: 12 → 0`, `opacity: 0 → 1`, `viewport={{ once: true, amount: 0.15 }}`.

## 6. Regras de lógica

Mudanças visuais nunca alteram estoque, carrinho, WhatsApp, localização ou rotas.
