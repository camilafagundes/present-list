export type GiftStatus = "available" | "reserved" | "acquired" | "inactive";

export type ReservationStatus =
  | "active"
  | "confirmed"
  | "cancelled"
  | "expired";

export type UserRole = "admin" | "viewer";

export type Category = {
  id: string;
  name: string;
  slug: string;
  display_order: number;
  is_active: boolean;
};

export type Gift = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  image_path: string | null;
  purchase_url: string;
  estimated_price: number | null;
  category_id: string | null;
  status: GiftStatus;
  display_order: number;
  is_active: boolean;
};

export type SiteSettings = {
  site_title: string | null;
  introduction: string | null;
  reservation_minutes: number | null;
  show_prices: boolean | null;
  show_acquired_gifts: boolean | null;
  privacy_notice: string | null;
};
