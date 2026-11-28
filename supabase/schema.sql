-- =============================================================================
-- Animal World Catania — Complete PostgreSQL / Supabase Schema
-- Run this script in the Supabase SQL Editor. It is safe to run it again to apply updates.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Tables
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'staff')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.business_hours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  weekday int NOT NULL CHECK (weekday >= 0 AND weekday <= 6), -- 0=Domenica, 1=Lunedì ... 6=Sabato
  open_time time NOT NULL,
  close_time time NOT NULL,
  position int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (close_time > open_time)
);

CREATE TABLE IF NOT EXISTS public.closed_days (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date NOT NULL UNIQUE,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text DEFAULT '',
  duration_minutes int NOT NULL DEFAULT 30 CHECK (duration_minutes > 0),
  price_from numeric(8,2) NULL CHECK (price_from IS NULL OR price_from >= 0),
  active boolean NOT NULL DEFAULT true,
  position int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_name text NOT NULL,
  phone text NOT NULL UNIQUE,
  email text NULL,
  notes text DEFAULT '',
  deleted_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  species text NOT NULL DEFAULT 'cane',
  breed text DEFAULT '',
  size text DEFAULT 'Media',
  usual_price numeric(8,2) NULL CHECK (usual_price IS NULL OR usual_price >= 0),
  notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  pet_id uuid NULL REFERENCES public.pets(id) ON DELETE SET NULL,
  start_at timestamptz NOT NULL,
  end_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed', 'no_show')),
  source text NOT NULL DEFAULT 'online' CHECK (source IN ('online', 'admin')),
  notes text DEFAULT '',
  amount_paid numeric(8,2) NULL CHECK (amount_paid IS NULL OR amount_paid >= 0),
  payment_method text NULL CHECK (payment_method IS NULL OR payment_method IN ('contanti', 'carta', 'altro')),
  reminder_sent_at timestamptz NULL, -- Extension point for future v2 notifications
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_at > start_at)
);

CREATE TABLE IF NOT EXISTS public.appointment_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id uuid NOT NULL REFERENCES public.appointments(id) ON DELETE CASCADE,
  service_id uuid NOT NULL REFERENCES public.services(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (appointment_id, service_id)
);

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text NOT NULL,
  message text NOT NULL,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.gallery_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  url text NOT NULL,
  caption text DEFAULT '',
  position int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category_id uuid NULL REFERENCES public.product_categories(id) ON DELETE SET NULL,
  sku text NULL,
  quantity numeric(10,2) NOT NULL DEFAULT 0,
  unit text NOT NULL DEFAULT 'pz',
  min_quantity numeric(10,2) NOT NULL DEFAULT 0,
  purchase_price numeric(8,2) NULL CHECK (purchase_price IS NULL OR purchase_price >= 0),
  selling_price numeric(8,2) NULL CHECK (selling_price IS NULL OR selling_price >= 0),
  supplier text NULL,
  notes text DEFAULT '',
  image_url text NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('in', 'out', 'adjustment')),
  quantity numeric(10,2) NOT NULL,
  note text DEFAULT '',
  created_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 2. Indexes
-- -----------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_customers_phone ON public.customers (phone);
CREATE INDEX IF NOT EXISTS idx_customers_deleted_at ON public.customers (deleted_at);
CREATE INDEX IF NOT EXISTS idx_pets_customer_id ON public.pets (customer_id);
CREATE INDEX IF NOT EXISTS idx_appointments_start_at ON public.appointments (start_at);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON public.appointments (status);
CREATE INDEX IF NOT EXISTS idx_appointments_customer_id ON public.appointments (customer_id);
CREATE INDEX IF NOT EXISTS idx_products_name ON public.products (name);
CREATE INDEX IF NOT EXISTS idx_stock_movements_product_id ON public.stock_movements (product_id);

-- -----------------------------------------------------------------------------
-- 3. Helper & Trigger Functions
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users au
    WHERE au.user_id = auth.uid()
  )
  OR COALESCE((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

-- Same rule as normalizeItalianPhone() in src/lib/formatters.ts
CREATE OR REPLACE FUNCTION public.normalize_phone(p_phone text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT regexp_replace(
    regexp_replace(COALESCE(p_phone, ''), '[^0-9+]', '', 'g'),
    '^(\+39|0039|39(?=[0-9]{9,}))',
    ''
  );
$$;

CREATE OR REPLACE FUNCTION public.update_product_quantity_from_movement()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.type = 'in' THEN
    UPDATE public.products
    SET quantity = GREATEST(0, quantity + ABS(NEW.quantity))
    WHERE id = NEW.product_id;
  ELSIF NEW.type = 'out' THEN
    UPDATE public.products
    SET quantity = GREATEST(0, quantity - ABS(NEW.quantity))
    WHERE id = NEW.product_id;
  ELSIF NEW.type = 'adjustment' THEN
    UPDATE public.products
    SET quantity = GREATEST(0, NEW.quantity)
    WHERE id = NEW.product_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_update_product_quantity ON public.stock_movements;
CREATE TRIGGER trg_update_product_quantity
AFTER INSERT ON public.stock_movements
FOR EACH ROW
EXECUTE FUNCTION public.update_product_quantity_from_movement();

-- -----------------------------------------------------------------------------
-- 4. Public Booking RPCs (Slot Generation + Safe Atomic Booking)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_available_slots(
  p_date date,
  p_duration_minutes int
)
RETURNS TABLE (
  slot_time text,
  start_at timestamptz,
  end_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tz text := 'Europe/Rome';
  v_today date := (now() AT TIME ZONE v_tz)::date;
  v_weekday int := EXTRACT(DOW FROM p_date)::int;
  v_rules jsonb;
  v_step int := 30;
  v_max_days int := 60;
  v_max_parallel int := 1;
  v_duration int := GREATEST(15, COALESCE(p_duration_minutes, 30));
  v_range record;
  v_cursor timestamp;
  v_end_cursor timestamp;
  v_slot_start timestamptz;
  v_slot_end timestamptz;
  v_overlap_count int;
BEGIN
  SELECT value INTO v_rules FROM public.settings WHERE key = 'booking_rules';
  IF v_rules IS NOT NULL THEN
    v_step := GREATEST(15, COALESCE((v_rules ->> 'slot_step_minutes')::int, 30));
    v_max_days := GREATEST(1, COALESCE((v_rules ->> 'max_days_ahead')::int, 60));
    v_max_parallel := GREATEST(1, COALESCE((v_rules ->> 'max_parallel_appointments')::int, 1));
  END IF;

  -- Booking allowed from tomorrow up to max_days ahead
  IF p_date <= v_today OR p_date > (v_today + v_max_days) THEN
    RETURN;
  END IF;

  -- Check closed_days
  IF EXISTS (SELECT 1 FROM public.closed_days WHERE date = p_date) THEN
    RETURN;
  END IF;

  -- Iterate over business_hours ranges for that weekday
  FOR v_range IN
    SELECT open_time, close_time
    FROM public.business_hours
    WHERE weekday = v_weekday
    ORDER BY position ASC, open_time ASC
  LOOP
    v_cursor := p_date::timestamp + v_range.open_time;
    v_end_cursor := p_date::timestamp + v_range.close_time;

    WHILE (v_cursor + make_interval(mins => v_duration)) <= v_end_cursor LOOP
      v_slot_start := v_cursor AT TIME ZONE v_tz;
      v_slot_end := (v_cursor + make_interval(mins => v_duration)) AT TIME ZONE v_tz;

      SELECT COUNT(*) INTO v_overlap_count
      FROM public.appointments a
      WHERE a.status IN ('pending', 'confirmed')
        AND a.start_at < v_slot_end
        AND a.end_at > v_slot_start;

      IF v_overlap_count < v_max_parallel THEN
        slot_time := to_char(v_cursor, 'HH24:MI');
        start_at := v_slot_start;
        end_at := v_slot_end;
        RETURN NEXT;
      END IF;

      v_cursor := v_cursor + make_interval(mins => v_step);
    END LOOP;
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_booking(
  p_owner_name text,
  p_phone text,
  p_email text,
  p_species text,
  p_breed text,
  p_size text,
  p_pet_name text,
  p_notes text,
  p_date date,
  p_slot_time text,
  p_service_ids uuid[],
  p_honeypot text DEFAULT ''
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tz text := 'Europe/Rome';
  v_today date := (now() AT TIME ZONE v_tz)::date;
  v_clean_phone text;
  v_clean_name text;
  v_duration int;
  v_rules jsonb;
  v_max_days int := 60;
  v_max_parallel int := 1;
  v_step int := 30;
  v_weekday int := EXTRACT(DOW FROM p_date)::int;
  v_local_start timestamp;
  v_local_end timestamp;
  v_start_at timestamptz;
  v_end_at timestamptz;
  v_fits_hours boolean := false;
  v_overlap_count int;
  v_recent_count int;
  v_customer_id uuid;
  v_pet_id uuid;
  v_appointment_id uuid;
BEGIN
  -- Anti-spam honeypot check
  IF COALESCE(trim(p_honeypot), '') <> '' THEN
    RAISE EXCEPTION 'Richiesta non valida.';
  END IF;

  v_clean_name := trim(COALESCE(p_owner_name, ''));
  v_clean_phone := public.normalize_phone(p_phone);

  IF length(v_clean_name) < 2 THEN
    RAISE EXCEPTION 'Inserisci il nome completo.';
  END IF;

  IF length(regexp_replace(v_clean_phone, '[^0-9]', '', 'g')) < 8 THEN
    RAISE EXCEPTION 'Inserisci un numero di telefono valido.';
  END IF;

  IF p_service_ids IS NULL OR array_length(p_service_ids, 1) IS NULL THEN
    RAISE EXCEPTION 'Seleziona almeno un servizio.';
  END IF;

  -- Compute total duration from active selected services
  SELECT COALESCE(SUM(s.duration_minutes), 0) INTO v_duration
  FROM public.services s
  WHERE s.id = ANY(p_service_ids) AND s.active = true;

  IF v_duration <= 0 THEN
    RAISE EXCEPTION 'Servizi selezionati non validi.';
  END IF;

  SELECT value INTO v_rules FROM public.settings WHERE key = 'booking_rules';
  IF v_rules IS NOT NULL THEN
    v_max_days := GREATEST(1, COALESCE((v_rules ->> 'max_days_ahead')::int, 60));
    v_max_parallel := GREATEST(1, COALESCE((v_rules ->> 'max_parallel_appointments')::int, 1));
    v_step := GREATEST(15, COALESCE((v_rules ->> 'slot_step_minutes')::int, 30));
  END IF;

  IF p_date <= v_today OR p_date > (v_today + v_max_days) THEN
    RAISE EXCEPTION 'La data selezionata non è prenotabile.';
  END IF;

  IF EXISTS (SELECT 1 FROM public.closed_days WHERE date = p_date) THEN
    RAISE EXCEPTION 'Il salone è chiuso nella data selezionata.';
  END IF;

  -- Acquire transaction advisory lock per date to serialize concurrent bookings
  PERFORM pg_advisory_xact_lock(hashtext('booking_' || p_date::text));

  -- Simple rate limit: max 5 bookings per phone number per day
  SELECT COUNT(*) INTO v_recent_count
  FROM public.appointments a
  JOIN public.customers c ON c.id = a.customer_id
  WHERE public.normalize_phone(c.phone) = v_clean_phone
    AND a.created_at >= (now() - interval '24 hours');

  IF v_recent_count >= 5 THEN
    RAISE EXCEPTION 'Limite massimo di prenotazioni giornaliere raggiunto per questo numero.';
  END IF;

  v_local_start := p_date::timestamp + p_slot_time::time;
  v_local_end := v_local_start + make_interval(mins => v_duration);
  v_start_at := v_local_start AT TIME ZONE v_tz;
  v_end_at := v_local_end AT TIME ZONE v_tz;

  -- Verify slot fits within business hours
  SELECT EXISTS (
    SELECT 1
    FROM public.business_hours bh
    WHERE bh.weekday = v_weekday
      -- Full timestamps: comparing only the time would accept bookings ending after midnight
      AND v_local_start >= p_date + bh.open_time
      AND v_local_end <= p_date + bh.close_time
      -- Only the start times offered by get_available_slots are accepted
      AND mod(EXTRACT(EPOCH FROM (v_local_start - (p_date + bh.open_time)))::int, v_step * 60) = 0
  ) INTO v_fits_hours;

  IF NOT v_fits_hours THEN
    RAISE EXCEPTION 'Orario non disponibile negli orari di apertura.';
  END IF;

  -- Check overlapping appointments
  SELECT COUNT(*) INTO v_overlap_count
  FROM public.appointments a
  WHERE a.status IN ('pending', 'confirmed')
    AND a.start_at < v_end_at
    AND a.end_at > v_start_at;

  IF v_overlap_count >= v_max_parallel THEN
    RAISE EXCEPTION 'Questo orario è stato appena prenotato. Scegli un altro orario.';
  END IF;

  -- Find or create customer by phone
  SELECT id INTO v_customer_id
  FROM public.customers
  WHERE public.normalize_phone(phone) = v_clean_phone
  ORDER BY deleted_at NULLS FIRST
  LIMIT 1;

  IF v_customer_id IS NULL THEN
    INSERT INTO public.customers (owner_name, phone, email)
    VALUES (v_clean_name, v_clean_phone, NULLIF(trim(COALESCE(p_email, '')), ''))
    RETURNING id INTO v_customer_id;
  ELSE
    UPDATE public.customers
    SET deleted_at = NULL,
        owner_name = COALESCE(NULLIF(owner_name, ''), v_clean_name),
        email = COALESCE(email, NULLIF(trim(COALESCE(p_email, '')), ''))
    WHERE id = v_customer_id;
  END IF;

  -- Find existing pet by name or create a new pet record
  IF trim(COALESCE(p_pet_name, '')) <> '' THEN
    SELECT id INTO v_pet_id
    FROM public.pets
    WHERE customer_id = v_customer_id
      AND lower(name) = lower(trim(p_pet_name))
    LIMIT 1;
  END IF;

  IF v_pet_id IS NULL THEN
    INSERT INTO public.pets (customer_id, name, species, breed, size, notes)
    VALUES (
      v_customer_id,
      COALESCE(NULLIF(trim(COALESCE(p_pet_name, '')), ''), 'Amico a 4 zampe'),
      COALESCE(NULLIF(trim(COALESCE(p_species, '')), ''), 'cane'),
      COALESCE(trim(p_breed), ''),
      CASE WHEN COALESCE(p_species, 'cane') = 'cane' THEN COALESCE(NULLIF(trim(COALESCE(p_size, '')), ''), 'Media') ELSE NULL END,
      COALESCE(trim(p_notes), '')
    )
    RETURNING id INTO v_pet_id;
  END IF;

  -- Create appointment
  INSERT INTO public.appointments (customer_id, pet_id, start_at, end_at, status, source, notes)
  VALUES (v_customer_id, v_pet_id, v_start_at, v_end_at, 'pending', 'online', COALESCE(trim(p_notes), ''))
  RETURNING id INTO v_appointment_id;

  -- Link only the active services used to compute the duration
  INSERT INTO public.appointment_services (appointment_id, service_id)
  SELECT v_appointment_id, s.id
  FROM public.services s
  WHERE s.id = ANY(p_service_ids) AND s.active = true;

  RETURN v_appointment_id;
END;
$$;

-- Grant execute permissions on public RPCs
GRANT EXECUTE ON FUNCTION public.get_available_slots(date, int) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_booking(text, text, text, text, text, text, text, text, date, text, uuid[], text) TO anon, authenticated;

-- -----------------------------------------------------------------------------
-- 5. Row Level Security (RLS)
-- -----------------------------------------------------------------------------

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.closed_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointment_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;

-- Public read policies
DROP POLICY IF EXISTS "Public can read public settings" ON public.settings;
CREATE POLICY "Public can read public settings"
ON public.settings FOR SELECT TO anon, authenticated
USING (key IN ('business_info', 'booking_rules', 'about_content'));

DROP POLICY IF EXISTS "Public can read business_hours" ON public.business_hours;
CREATE POLICY "Public can read business_hours"
ON public.business_hours FOR SELECT TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Public can read closed_days" ON public.closed_days;
CREATE POLICY "Public can read closed_days"
ON public.closed_days FOR SELECT TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Public can read active services" ON public.services;
CREATE POLICY "Public can read active services"
ON public.services FOR SELECT TO anon, authenticated
USING (active = true);

DROP POLICY IF EXISTS "Public can read gallery_images" ON public.gallery_images;
CREATE POLICY "Public can read gallery_images"
ON public.gallery_images FOR SELECT TO anon, authenticated
USING (true);

-- Public insert contact messages (no public select/update/delete)
DROP POLICY IF EXISTS "Public can insert contact_messages" ON public.contact_messages;
CREATE POLICY "Public can insert contact_messages"
ON public.contact_messages FOR INSERT TO anon, authenticated
WITH CHECK (true);

-- Admin full access policies on all tables
DROP POLICY IF EXISTS "Admins full access admin_users" ON public.admin_users;
CREATE POLICY "Admins full access admin_users" ON public.admin_users FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins full access settings" ON public.settings;
CREATE POLICY "Admins full access settings" ON public.settings FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins full access business_hours" ON public.business_hours;
CREATE POLICY "Admins full access business_hours" ON public.business_hours FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins full access closed_days" ON public.closed_days;
CREATE POLICY "Admins full access closed_days" ON public.closed_days FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins full access services" ON public.services;
CREATE POLICY "Admins full access services" ON public.services FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins full access customers" ON public.customers;
CREATE POLICY "Admins full access customers" ON public.customers FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins full access pets" ON public.pets;
CREATE POLICY "Admins full access pets" ON public.pets FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins full access appointments" ON public.appointments;
CREATE POLICY "Admins full access appointments" ON public.appointments FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins full access appointment_services" ON public.appointment_services;
CREATE POLICY "Admins full access appointment_services" ON public.appointment_services FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins full access contact_messages" ON public.contact_messages;
CREATE POLICY "Admins full access contact_messages" ON public.contact_messages FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins full access gallery_images" ON public.gallery_images;
CREATE POLICY "Admins full access gallery_images" ON public.gallery_images FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins full access product_categories" ON public.product_categories;
CREATE POLICY "Admins full access product_categories" ON public.product_categories FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins full access products" ON public.products;
CREATE POLICY "Admins full access products" ON public.products FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins full access stock_movements" ON public.stock_movements;
CREATE POLICY "Admins full access stock_movements" ON public.stock_movements FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- -----------------------------------------------------------------------------
-- 6. Storage Bucket for Gallery & Logos
-- -----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public)
VALUES ('gallery', 'gallery', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public can view gallery files" ON storage.objects;
CREATE POLICY "Public can view gallery files"
ON storage.objects FOR SELECT TO public
USING (bucket_id = 'gallery');

DROP POLICY IF EXISTS "Admins can upload gallery files" ON storage.objects;
CREATE POLICY "Admins can upload gallery files"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'gallery' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can update gallery files" ON storage.objects;
CREATE POLICY "Admins can update gallery files"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'gallery' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can delete gallery files" ON storage.objects;
CREATE POLICY "Admins can delete gallery files"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'gallery' AND public.is_admin());

-- -----------------------------------------------------------------------------
-- 7. Realtime Publication for Appointments
-- -----------------------------------------------------------------------------

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'appointments'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.appointments;
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 8. Seed Data
-- -----------------------------------------------------------------------------

-- Settings
INSERT INTO public.settings (key, value) VALUES
(
  'business_info',
  '{
    "name": "Animal World",
    "address": "Via Gesualdo Manzella Frontini, 6, 95122 Catania (CT)",
    "phone": "095 836 7460",
    "whatsapp": "",
    "email": "",
    "instagram_url": "",
    "tiktok_url": "",
    "facebook_url": "",
    "logo_url": ""
  }'::jsonb
),
(
  'booking_rules',
  '{
    "slot_step_minutes": 30,
    "max_days_ahead": 60,
    "max_parallel_appointments": 1
  }'::jsonb
),
(
  'about_content',
  '{
    "title": "Chi siamo",
    "body": "Animal World è un salone di toelettatura per cani e gatti a Catania, in Via Gesualdo Manzella Frontini, 6. Ci prendiamo cura del benessere e dell''igiene dei tuoi animali domestici in un ambiente tranquillo, proponendo inoltre una selezione di accessori e alimenti."
  }'::jsonb
)
ON CONFLICT (key) DO NOTHING;

-- Business Hours (0=Domenica closed; 1-3 Mon-Wed 08:30-13:30 & 16:00-20:30; 4-6 Thu-Sat 08:30-13:30 & 16:00-20:15)
INSERT INTO public.business_hours (weekday, open_time, close_time, position)
SELECT * FROM (VALUES
  (1, '08:30'::time, '13:30'::time, 0),
  (1, '16:00'::time, '20:30'::time, 1),
  (2, '08:30'::time, '13:30'::time, 0),
  (2, '16:00'::time, '20:30'::time, 1),
  (3, '08:30'::time, '13:30'::time, 0),
  (3, '16:00'::time, '20:30'::time, 1),
  (4, '08:30'::time, '13:30'::time, 0),
  (4, '16:00'::time, '20:15'::time, 1),
  (5, '08:30'::time, '13:30'::time, 0),
  (5, '16:00'::time, '20:15'::time, 1),
  (6, '08:30'::time, '13:30'::time, 0),
  (6, '16:00'::time, '20:15'::time, 1)
) AS v(weekday, open_time, close_time, position)
WHERE NOT EXISTS (SELECT 1 FROM public.business_hours);

-- Default Services (all with price_from = NULL -> "Su richiesta")
INSERT INTO public.services (name, description, duration_minutes, price_from, active, position)
SELECT * FROM (VALUES
  ('Bagno e asciugatura', 'Lavaggio con prodotti delicati adatti al tipo di pelo e asciugatura completa.', 60, NULL::numeric, true, 1),
  ('Toelettatura completa', 'Bagno, taglio a forbice o macchinetta, pulizia orecchie e taglio unghie.', 90, NULL::numeric, true, 2),
  ('Tosatura', 'Tosatura igienica o completa nel rispetto della cute dell''animale.', 60, NULL::numeric, true, 3),
  ('Taglio unghie', 'Accorciatura sicura e delicata delle unghie per cani e gatti.', 30, NULL::numeric, true, 4),
  ('Pulizia orecchie', 'Detersione delicata del padiglione auricolare con prodotti specifici.', 30, NULL::numeric, true, 5),
  ('Trattamenti per il pelo', 'Snodatura, rimozione sottopelo e trattamenti idratanti o ristrutturanti.', 60, NULL::numeric, true, 6),
  ('Toelettatura gatti', 'Cura dedicata ai gatti: spazzolatura, snodatura e bagno quando necessario.', 60, NULL::numeric, true, 7)
) AS s(name, description, duration_minutes, price_from, active, position)
WHERE NOT EXISTS (SELECT 1 FROM public.services);

-- Default Product Categories
INSERT INTO public.product_categories (name) VALUES
  ('Shampoo e trattamenti'),
  ('Cibo'),
  ('Accessori'),
  ('Consumabili del salone'),
  ('Altro')
ON CONFLICT (name) DO NOTHING;
