export type AppRole = 'admin' | 'reception' | 'accountant';
export type AppLang = 'fr' | 'ar';
export type RateTier = 'NORMAL' | 'WEEKEND' | 'HIGH_SEASON' | 'HOLIDAY';
export type TimeSlot = 'DAY' | 'NIGHT' | 'FULL_DAY';
export type EventType =
  | 'WEDDING'
  | 'OUTIA'
  | 'ENGAGEMENT'
  | 'BIRTHDAY'
  | 'SEMINAR'
  | 'GALA'
  | 'OTHER';
export type BookingStatus = 'DRAFT' | 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';
export type PaymentTxType = 'PAYMENT' | 'REFUND';
export type PaymentMethod = 'CASH' | 'CHECK' | 'TRANSFER' | 'CARD';
export type CheckStatus = 'PENDING' | 'CLEARED' | 'BOUNCED';
export type CalendarType = 'GREGORIAN' | 'HIJRI';
export type ExpenseCategory =
  | 'STAFF'
  | 'SECURITY'
  | 'CLEANING'
  | 'UTILITIES'
  | 'MAINTENANCE'
  | 'CATERING'
  | 'DECOR'
  | 'OTHER';

export interface StaffProfile {
  firebase_uid: string;
  full_name: string;
  email: string;
  app_role: AppRole;
  preferred_lang: AppLang;
  is_active: boolean;
  created_at: string;
}

export interface VenueSettings {
  id: number;
  name: string;
  name_ar: string | null;
  tagline: string | null;
  tagline_ar: string | null;
  address: string;
  address_ar: string | null;
  phone: string;
  email: string | null;
  matricule_fiscal: string | null;
  logo_url: string | null;
  contract_terms_fr: string | null;
  contract_terms_ar: string | null;
  contract_prefix: string;
  receipt_prefix: string;
  updated_at: string;
}

export interface Hall {
  id: string;
  name: string;
  name_ar: string | null;
  capacity: number;
  color_hex: string;
  description: string | null;
  description_ar: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export interface Amenity {
  id: string;
  name: string;
  name_ar: string | null;
  icon_key: string;
}

export interface HallAmenity {
  hall_id: string;
  amenity_id: string;
}

export interface HallRateCard {
  id: string;
  hall_id: string;
  tier: RateTier;
  time_slot: TimeSlot;
  price_millimes: number;
}

export interface HallWithDetails extends Hall {
  rate_cards: HallRateCard[];
  amenities: Amenity[];
}

export interface Season {
  id: string;
  name: string;
  name_ar: string | null;
  start_month: number;
  start_day: number;
  end_month: number;
  end_day: number;
  is_active: boolean;
}

export interface Holiday {
  id: string;
  name: string;
  name_ar: string | null;
  holiday_date: string | null;
  month_day: string | null;
  is_recurring: boolean;
  calendar_type: CalendarType;
}

export interface Client {
  id: string;
  full_name: string;
  phone: string;
  secondary_phone: string | null;
  email: string | null;
  cin: string | null;
  address: string | null;
  notes: string | null;
  created_by: string;
  created_at: string;
}

export interface Booking {
  id: string;
  reference_code: string;
  hall_id: string;
  client_id: string;
  event_date: string;
  time_slot: TimeSlot;
  event_type: EventType;
  guest_count: number;
  applied_tier: RateTier;
  base_price_millimes: number;
  extras_total_millimes: number;
  discount_millimes: number;
  discount_reason: string | null;
  total_price_millimes: number;
  status: BookingStatus;
  cancellation_reason: string | null;
  notes: string | null;
  created_by: string;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface BookingWithBalance extends Booking {
  total_paid_millimes: number;
  pending_checks_millimes: number;
  balance_due_millimes: number;
}

export interface BookingExtra {
  id: string;
  booking_id: string;
  label: string;
  quantity: number;
  unit_price_millimes: number;
}

export interface Payment {
  id: string;
  receipt_number: string;
  booking_id: string;
  tx_type: PaymentTxType;
  amount_millimes: number;
  method: PaymentMethod;
  check_number: string | null;
  bank_name: string | null;
  check_due_date: string | null;
  check_status: CheckStatus | null;
  payment_date: string;
  notes: string | null;
  recorded_by: string;
  created_at: string;
}

export interface Expense {
  id: string;
  hall_id: string | null;
  booking_id: string | null;
  category: ExpenseCategory;
  label: string;
  amount_millimes: number;
  payment_method: PaymentMethod;
  expense_date: string;
  receipt_url: string | null;
  notes: string | null;
  recorded_by: string;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_uid: string;
  entity_type: string;
  entity_id: string;
  action: string;
  payload: Record<string, unknown> | null;
  created_at: string;
}

export const HALL_COLOR_SWATCHES = [
  { key: 'brass', hex: '#A16207', labelFr: 'Laiton Antique', labelAr: 'نحاسي عتيق' },
  { key: 'navy', hex: '#1E3A8A', labelFr: 'Bleu Méditerranée', labelAr: 'أزرق متوسطي' },
  { key: 'emerald', hex: '#0F766E', labelFr: 'Émeraude Oasis', labelAr: 'زمردي واحي' },
  { key: 'burgundy', hex: '#9F1239', labelFr: 'Bordeaux Velours', labelAr: 'عنابي مخملي' },
  { key: 'plum', hex: '#6D28D9', labelFr: 'Prune Royale', labelAr: 'بنفسجي ملكي' },
  { key: 'terracotta', hex: '#C2410C', labelFr: 'Argile Terracotta', labelAr: 'طيني تيراكوتا' },
  { key: 'olive', hex: '#166534', labelFr: 'Forêt Olive', labelAr: 'أخضر زيتوني' },
  { key: 'slate', hex: '#334155', labelFr: 'Ardoise Profonde', labelAr: 'رمادي داكن' },
] as const;
