export type AppointmentStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'no_show';
export type AppointmentSource = 'online' | 'admin';
export type PaymentMethod = 'contanti' | 'carta' | 'altro';
export type StockMovementType = 'in' | 'out' | 'adjustment';

export interface BusinessInfo {
  name: string;
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  instagram_url: string;
  tiktok_url: string;
  facebook_url: string;
  logo_url: string;
}

export interface BookingRules {
  slot_step_minutes: number;
  max_days_ahead: number;
  max_parallel_appointments: number;
}

export interface AboutContent {
  title: string;
  body: string;
  team_note?: string;
}

export interface BusinessHour {
  id: string;
  weekday: number; // 0 = Domenica ... 6 = Sabato
  open_time: string; // HH:MM or HH:MM:SS
  close_time: string;
  position: number;
}

export interface ClosedDay {
  id: string;
  date: string; // YYYY-MM-DD
  reason: string | null;
}

export interface Service {
  id: string;
  name: string;
  description: string;
  duration_minutes: number;
  price_from: number | null;
  active: boolean;
  position: number;
}

export interface Customer {
  id: string;
  owner_name: string;
  phone: string;
  email: string | null;
  notes: string;
  deleted_at: string | null;
  created_at: string;
}

export interface Pet {
  id: string;
  customer_id: string;
  name: string;
  species: string;
  breed: string;
  size: string | null;
  usual_price: number | null;
  notes: string;
  created_at: string;
}

export interface CustomerWithPets extends Customer {
  pets: Pet[];
  appointments?: AppointmentDetailed[];
  total_spent?: number;
  visits_count?: number;
  last_visit?: string | null;
}

export interface Appointment {
  id: string;
  customer_id: string;
  pet_id: string | null;
  start_at: string;
  end_at: string;
  status: AppointmentStatus;
  source: AppointmentSource;
  notes: string;
  amount_paid: number | null;
  payment_method: PaymentMethod | null;
  reminder_sent_at: string | null;
  created_at: string;
}

export interface AppointmentDetailed extends Appointment {
  customer?: Customer | null;
  pet?: Pet | null;
  services: Service[];
}

export interface AvailableSlot {
  slot_time: string;
  start_at: string;
  end_at: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  phone: string;
  message: string;
  read: boolean;
  created_at: string;
}

export interface GalleryImage {
  id: string;
  url: string;
  caption: string;
  position: number;
  created_at?: string;
}

export interface ProductCategory {
  id: string;
  name: string;
}

export interface Product {
  id: string;
  name: string;
  category_id: string | null;
  category_name?: string;
  sku: string | null;
  quantity: number;
  unit: string;
  min_quantity: number;
  purchase_price: number | null;
  selling_price: number | null;
  supplier: string | null;
  notes: string;
  image_url: string | null;
  active: boolean;
  created_at: string;
}

export interface StockMovement {
  id: string;
  product_id: string;
  type: StockMovementType;
  quantity: number;
  note: string;
  created_by: string | null;
  created_at: string;
}

export interface CreateBookingPayload {
  owner_name: string;
  phone: string;
  email: string;
  species: string;
  breed: string;
  size: string;
  pet_name: string;
  notes: string;
  date: string; // YYYY-MM-DD
  slot_time: string; // HH:MM
  service_ids: string[];
  honeypot: string;
}
