export type TemperatureMode = "dual" | "always_cold" | "none";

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
  image_url: string | null;
  volume_label: string | null;
  temperature_mode: TemperatureMode;
  stock_cold: number;
  stock_ambient: number;
  low_stock_alert: number;
  is_returnable: boolean;
  bottle_deposit_price: number | null;
  is_active: boolean;
  created_at: string;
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
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};