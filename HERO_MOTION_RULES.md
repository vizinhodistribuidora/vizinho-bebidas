# Regras de Design e Motion — Vizinho Distribuidora

Este documento é a referência obrigatória para qualquer criação ou alteração da Hero. Em caso de conflito, estas regras prevalecem sobre padrões visuais genéricos. O objetivo é criar uma abertura comercial de bebida com impacto, personalidade e leitura imediata — não uma landing page SaaS genérica.

## 1. Paleta oficial — somente cores sólidas

- Fundo principal: `#1f2126`
- Vermelho impacto: `#ff0000`
- Amarelo ouro: `#f2b63d`
- Texto principal: `#ffffff`
- Cores podem ser usadas em blocos, faixas, contornos e elementos gráficos sólidos. Transparências só são permitidas quando necessárias para estados de opacidade em motion; não devem simular gradientes.
- Manter contraste suficiente entre texto e fundo em todos os estados, inclusive durante transições.

## 2. Proibições absolutas — anti-IA genérica

- **Proibidos gradientes** em qualquer elemento, fundo ou estado: não usar `bg-gradient-to-*`, `linear-gradient`, `radial-gradient`, gradientes em SVG ou equivalentes.
- **Proibido texto colorido com recorte de fundo**, incluindo `bg-clip-text`.
- **Proibidas sombras difusas coloridas**, halos neon e efeitos como `blur-3xl`.
- **Proibido o layout centralizado genérico de template SaaS**: evitar composição simétrica e previsível com headline, subtítulo e botão empilhados no centro.
- Não usar glassmorphism, brilho artificial, partículas decorativas sem função, ou animações de entrada genéricas aplicadas indiscriminadamente a todos os elementos.

## 3. Direção de arte — Kinetic Color-Clash

- Estética neo-brutalista, esportiva e noturna, inspirada em comunicação comercial de bebidas.
- Compor com grandes massas de cor sólida, assimetria intencional, sobreposições, recortes diagonais secos, faixas e elementos que pareçam avançar para fora do quadro.
- Usar sombras duras e curtas como recurso gráfico, por exemplo `4px 4px 0 #ff0000`; nunca suavizar essas sombras com blur.
- Dar prioridade a tipografia ultra-pesada, condensada quando disponível, em caixa alta e com tracking apertado (`font-black`, `uppercase`, `tracking-tighter`). Ajustar quebras de linha manualmente para criar ritmo e impacto, sem comprometer a leitura em telas estreitas.
- Construir hierarquia clara: uma mensagem principal dominante, apoio conciso e uma ação comercial evidente. A composição deve parecer dirigida e editorial, não preenchida por componentes de catálogo.
- Cortes, inclinações e sobreposições devem reforçar energia e direção visual, não prejudicar legibilidade, foco ou área clicável.

## 4. Linguagem de motion

- Motion deve comunicar impacto, produto, direção ou hierarquia. Cada animação precisa ter propósito; evitar movimento contínuo decorativo e efeitos que concorram com a mensagem.
- Preferir entradas em camadas com cadência curta: primeiro massa/estrutura, depois headline e por fim apoio e ação. Usar pequenos atrasos apenas para estabelecer hierarquia, sem transformar a entrada em uma sequência lenta.
- Preferir transições rápidas e assertivas, com a curva `[0.22, 1, 0.36, 1]` para entradas e deslocamentos de assentamento.
- Para movimentos com caráter físico, usar `spring` firme e controlado, com massa e amortecimento suficientes para evitar oscilação prolongada. O efeito elástico deve parecer intencional, não cartunesco.
- Movimentos de hover e pressionamento devem ser breves, discretos e reversíveis; preservar estados de foco visíveis e equivalentes para teclado.
- Usar `AnimatePresence` somente quando a presença/saída de conteúdo fizer parte da interação e garantir que a saída não bloqueie clique, foco ou navegação.
- Não animar mudanças de cor, tamanho de fonte, margens, dimensões ou propriedades de layout. Não depender de `layout`/`layoutId` para a Hero.

## 5. Performance — prioridade de 60 fps em mobile

- Animar exclusivamente `transform`, `opacity` e `clip-path`. Preferir `transform` e `opacity`; usar `clip-path` com parcimônia e em formas simples.
- Evitar animações que provoquem recálculo de layout ou pintura contínua. Não animar filtros, sombras, gradientes, dimensões, posicionamento geométrico ou propriedades de fundo.
- Manter a quantidade de elementos animados simultaneamente baixa. Evitar loops, parallax contínuo e timelines longas sem necessidade.
- Não aplicar `will-change` permanentemente; só usar de forma pontual se houver benefício observado e removê-lo após a animação.
- A Hero em tela cheia deve considerar `100dvh` para acompanhar corretamente a viewport dinâmica de dispositivos móveis; prever também um dimensionamento de fallback quando necessário.
- Respeitar áreas seguras do dispositivo e manter conteúdo essencial e CTA acessíveis sem depender de uma altura fixa.

## 6. Acessibilidade e controle

- Respeitar `prefers-reduced-motion`: reduzir ou remover deslocamentos, springs, sequências e revelações por recorte. O conteúdo deve continuar imediatamente visível e compreensível.
- Motion nunca pode ser a única forma de comunicar uma informação ou indicar um estado.
- Preservar contraste, ordem de leitura, foco de teclado e semântica dos elementos durante e após a animação.
- Evitar flashes, alternância rápida de alto contraste e movimento repetitivo que possa distrair ou causar desconforto.
- Garantir que conteúdo não fique invisível caso a animação não execute ou seja interrompida.

## 7. Critério de aprovação

Antes de finalizar qualquer mudança na Hero, verificar:

1. A composição tem assimetria e impacto comercial próprios, sem parecer um template SaaS?
2. Todas as cores são sólidas e pertencem à paleta oficial?
3. O motion é intencional, rápido e não compete com a mensagem ou CTA?
4. As animações usam apenas `transform`, `opacity` ou `clip-path`, sem animação de layout?
5. A leitura, a interação por teclado e a experiência com movimento reduzido continuam completas?
6. A composição funciona em telas móveis e usa `100dvh` quando ocupa a viewport inteira?
