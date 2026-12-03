export type TemperatureMode = "dual" | "always_cold" | "none";
export type Supplier = "JF" | "RJ";

export type Category = {
  id: string;
  name: string;
  slug: string;
  temperature_mode: TemperatureMode;
  sort_order: number;
  is_active: boolean;
  created_at: string;
};

export type Product = {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price: number;
  promo_price: number | null;
  card_surcharge: number;
  image_url: string | null;
  volume_label: string | null;
  temperature_mode: TemperatureMode;
  stock_cold: number;
  stock_ambient: number;
  low_stock_alert: number;
  is_returnable: boolean;
  bottle_deposit_price: number | null;
  cost_price_jf: number;
  cost_price_rj: number;
  active_supplier: Supplier;
  flavor_mode: "single" | "multiple";
  flavors: { name: string; available: boolean }[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ComboTemperature = "cold" | "ambient" | "none";

export type Combo = {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  combo_price: number;
  original_price: number | null;
  show_in_hero: boolean;
  show_in_perfect_combos: boolean;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type ComboItem = {
  id: string;
  combo_id: string;
  product_id: string;
  quantity: number;
  temperature: ComboTemperature;
};

export type ComboWithItems = Combo & { combo_items: ComboItem[] };

export type OrderChannel = "app" | "physical_store";

export type OrderStatus = "pending" | "confirmed" | "delivering" | "completed" | "cancelled";

export type Order = {
  id: string;
  order_code: string;
  user_id: string | null;
  status: OrderStatus;
  total: number;
  channel: OrderChannel;
  delivery_fee: number;
  payment_method: string | null;
  note: string | null;
  customer_name: string;
  customer_whatsapp: string;
  customer_address: string;
  delivery_method: "delivery" | "pickup";
  cash_change_for: number | null;
  stock_deducted: boolean;
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  quantity: number;
  unit_price: number;
  temperature: "cold" | "ambient" | "none";
  is_returnable: boolean;
  has_bottle: boolean;
  flavor: string | null;
  created_at: string;
};

export type CreditTransaction = {
  id: string;
  account_id: string;
  order_id: string | null;
  type: "debt" | "payment";
  amount: number;
  payment_method: "pix" | "credit_card" | "debit_card" | "cash" | null;
  description: string | null;
  created_at: string;
};

export type CreditAccount = {
  id: string;
  customer_name: string;
  customer_whatsapp: string | null;
  notes: string | null;
  credit_limit: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type SupplierBill = {
  id: string;
  supplier_name: string;
  description: string | null;
  amount: number;
  due_date: string;
  status: "pending" | "paid";
  paid_at: string | null;
  created_at: string;
};

export type MarkupSettings = {
  id: string;
  monthly_fixed_costs: number;
  rj_trip_extra_cost: number;
  average_monthly_revenue: number;
  average_card_fee_percent: number;
  net_profit_target_percent: number;
  updated_at: string;
};

export type HoursMode = "auto" | "force_open" | "force_closed";

export type OperatingDay = {
  day: number;
  label: string;
  is_open: boolean;
  open_time: string;
  close_time: string;
};

export type DeliveryTier = {
  min_km: number;
  max_km: number;
  fee: number;
};

export type PaymentMethodConfig = {
  enabled: boolean;
  label: string;
  pix_key?: string;
  pix_holder?: string;
  note?: string;
  allow_change?: boolean;
};

export type PaymentMethodsConfig = {
  pix: PaymentMethodConfig;
  card: PaymentMethodConfig;
  cash: PaymentMethodConfig;
};

export type StoreSettings = {
  id: string;
  store_name: string;
  whatsapp_number: string;
  hours_mode: HoursMode;
  closed_message: string;
  operating_hours: OperatingDay[];
  store_cep: string;
  store_address: string;
  store_lat: number | null;
  store_lng: number | null;
  max_delivery_radius_km: number;
  allowed_neighborhoods: string[];
  allow_pickup: boolean;
  delivery_tiers: DeliveryTier[];
  free_shipping_min_order: number | null;
  payment_methods: PaymentMethodsConfig;
  updated_at: string;
};

type TableShape<Row> = {
  Row: Row;
  Insert: Partial<Row>;
  Update: Partial<Row>;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      categories: TableShape<Category>;
      products: TableShape<Product>;
      combos: TableShape<Combo>;
      combo_items: TableShape<ComboItem>;
      orders: TableShape<Order>;
      order_items: TableShape<OrderItem>;
      credit_accounts: TableShape<CreditAccount>;
      credit_transactions: TableShape<CreditTransaction>;
      supplier_bills: TableShape<SupplierBill>;
      markup_settings: TableShape<MarkupSettings>;
      store_settings: TableShape<StoreSettings>;
      customer_favorites: TableShape<{ user_id: string; product_id: string; created_at: string }>;
      energetico_sabores: TableShape<{ id: string; marca: "baly" | "monster" | "red_bull"; sabor: string; ativo: boolean; ordem: number; created_at: string; updated_at: string }>;
      produtos: TableShape<{ id: string; catalog_key: string; product_id: string | null; nome: string; categoria: string; subcategoria: string | null; tipo_item: "avulso" | "combo" | "copao" | "drink_pronto"; custo_rj: number | null; custo_jf: number | null; preco_venda: number | null; preco_dinheiro: number | null; acrescimo_cartao: number; composicao_texto: string | null; ativo: boolean; created_at: string; updated_at: string }>;
      opcoes_personalizacao: TableShape<{ id: string; opcao_key: string; grupo: string; nome: string; preco_adicional: number; composicao_texto: string | null; ativo: boolean; ordem: number; created_at: string }>;
      combos_copoes: TableShape<{ id: string; oferta_key: string; produto_key: string | null; combo_id: string | null; nome: string; categoria: "Whisky" | "Gin" | "Vodka" | "Copão da Casa"; tipo_item: "combo" | "copao" | "drink_pronto"; subcategoria: string | null; preco_venda: number; composicao_texto: string; ativo: boolean; ordem: number; created_at: string; updated_at: string }>;
      catalogo_publico: TableShape<{ id: string; catalog_key: string; product_id: string | null; nome: string; categoria: string; subcategoria: string | null; tipo_item: "avulso" | "combo" | "copao" | "drink_pronto"; preco_venda: number | null; preco_dinheiro: number | null; acrescimo_cartao: number; composicao_texto: string | null; ativo: boolean }>;
    };
    Views: Record<string, never>;
    Functions: {
      submit_app_order: {
        Args: {
          p_request_id: string;
          p_customer: { name: string; whatsapp: string; device_id: string };
          p_address: { [key: string]: string | number | null } | null;
          p_delivery_method: "delivery" | "pickup";
          p_payment_method: "pix" | "card" | "cash";
          p_cash_change_for: number | null;
          p_note: string | null;
          p_items: { product_id: string; quantity: number; unit_price: number; temperature: "cold" | "ambient" | "none"; has_bottle: boolean; flavor: string | null; combo_group?: string | null; combo_role?: "base" | "energy-can" | "energy-2l" | "flavored-ice" | "ice-sack" | null }[];
        };
        Returns: { code: string; total: number; delivery_fee: number };
        Export: false;
      };
      submit_checkout_order: {
        Args: {
          p_customer_name: string;
          p_customer_whatsapp: string;
          p_customer_address: string;
          p_delivery_method: "delivery" | "pickup";
          p_payment_method: "pix" | "card" | "cash";
          p_delivery_fee: number;
          p_cash_change_for: number | null;
          p_note: string | null;
          p_items: {
            product_id: string;
            product_name: string;
            quantity: number;
            unit_price: number;
            temperature: "cold" | "ambient" | "none";
            is_returnable: boolean;
            has_bottle: boolean;
            flavor: string | null;
          }[];
        };
        Returns: string;
        Export: false;
      };
      register_physical_sale: {
        Args: {
          p_items: { product_id: string; quantity: number; temperature: "cold" | "ambient" | "none"; unit_price: number; flavor: string | null }[];
          p_discount: number;
          p_payment_method: "pix" | "credit_card" | "debit_card" | "cash" | "fiado";
          p_note: string | null;
          p_account_id: string | null;
        };
        Returns: string;
        Export: false;
      };
      register_credit_payment: {
        Args: { p_account_id: string; p_amount: number; p_payment_method: "pix" | "credit_card" | "debit_card" | "cash"; p_description: string | null };
        Returns: string;
        Export: false;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};