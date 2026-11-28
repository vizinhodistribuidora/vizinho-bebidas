export type Combo = {
  id: string;
  name: string;
  items: string;
  price: number;
  oldPrice: number;
  image: string;
  tag?: string;
};

export const combos: Combo[] = [
  { id: "c1", name: "Combo Resenha", items: "12 long necks + gelo 5kg + chips", price: 99.9, oldPrice: 119.9, image: "/assets/beer.jpg", tag: "Mais pedido" },
  { id: "c2", name: "Combo Balada", items: "Gin 750ml + 4 energéticos + gelo", price: 169.9, oldPrice: 199.9, image: "/assets/spirit.jpg", tag: "Premium" },
  { id: "c3", name: "Combo Virada", items: "Whisky 1L + 6 energéticos + gelo", price: 239.9, oldPrice: 279.9, image: "/assets/energy.jpg", tag: "Especial" },
  { id: "c4", name: "Combo Futebol", items: "Engradado 600ml + 2 chips", price: 129.9, oldPrice: 149.9, image: "/assets/snack.jpg" },
];