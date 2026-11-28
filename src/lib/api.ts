import {
  AboutContent,
  Appointment,
  AppointmentDetailed,
  AppointmentStatus,
  AvailableSlot,
  BookingRules,
  BusinessHour,
  BusinessInfo,
  ClosedDay,
  ContactMessage,
  CreateBookingPayload,
  Customer,
  CustomerWithPets,
  GalleryImage,
  PaymentMethod,
  Pet,
  Product,
  ProductCategory,
  Service,
  StockMovement,
  StockMovementType,
} from '../types';
import {
  DEFAULT_ABOUT_CONTENT,
  DEFAULT_BOOKING_RULES,
  DEFAULT_BUSINESS_INFO,
  DEFAULT_GALLERY_IMAGES,
} from './constants';
import { compressImageFile, normalizeItalianPhone } from './formatters';
import { localFallbackStore } from './localFallbackStore';
import { isSupabaseConfigured, supabase } from './supabase';

export async function fetchPublicBootstrap() {
  if (!isSupabaseConfigured || !supabase) {
    return localFallbackStore.getPublicBootstrap();
  }

  const [settingsRes, hoursRes, closedRes, servicesRes, galleryRes] = await Promise.all([
    supabase.from('settings').select('key, value'),
    supabase.from('business_hours').select('*').order('weekday').order('position'),
    supabase.from('closed_days').select('*').order('date'),
    supabase.from('services').select('*').order('position'),
    supabase.from('gallery_images').select('*').order('position'),
  ]);

  const failed = [settingsRes, hoursRes, closedRes, servicesRes, galleryRes].find((r) => r.error);
  if (failed?.error) throw new Error(failed.error.message);

  const settingsMap = new Map<string, unknown>();
  for (const row of settingsRes.data || []) {
    settingsMap.set(row.key, row.value);
  }

  const business_info = (settingsMap.get('business_info') as BusinessInfo) || DEFAULT_BUSINESS_INFO;
  const booking_rules = (settingsMap.get('booking_rules') as BookingRules) || DEFAULT_BOOKING_RULES;
  const about_content = (settingsMap.get('about_content') as AboutContent) || DEFAULT_ABOUT_CONTENT;

  // An empty list is a valid choice made by the owner (salon closed), not a missing value
  const business_hours = (hoursRes.data as BusinessHour[]) || [];
  const closed_days = (closedRes.data as ClosedDay[]) || [];
  const all_services = (servicesRes.data as Service[]) || [];
  const services = all_services.filter((s) => s.active);
  const gallery_images =
    galleryRes.data && galleryRes.data.length > 0
      ? (galleryRes.data as GalleryImage[])
      : DEFAULT_GALLERY_IMAGES;

  return {
    business_info,
    booking_rules,
    about_content,
    business_hours,
    closed_days,
    services,
    all_services,
    gallery_images,
  };
}

export async function fetchAvailableSlots(date: string, durationMinutes: number): Promise<AvailableSlot[]> {
  if (!isSupabaseConfigured || !supabase) {
    return localFallbackStore.getAvailableSlots(date, durationMinutes);
  }
  const { data, error } = await supabase.rpc('get_available_slots', {
    p_date: date,
    p_duration_minutes: durationMinutes,
  });
  if (error) {
    throw new Error(error.message || 'Errore nel caricamento degli orari disponibili.');
  }
  return (data as AvailableSlot[]) || [];
}

export async function submitPublicBooking(
  payload: CreateBookingPayload
): Promise<{ id: string }> {
  if (!isSupabaseConfigured || !supabase) {
    const res = localFallbackStore.createBooking(payload);
    return { id: res.id };
  }
  const { data, error } = await supabase.rpc('create_booking', {
    p_owner_name: payload.owner_name,
    p_phone: payload.phone,
    p_email: payload.email,
    p_species: payload.species,
    p_breed: payload.breed,
    p_size: payload.size,
    p_pet_name: payload.pet_name,
    p_notes: payload.notes,
    p_date: payload.date,
    p_slot_time: payload.slot_time,
    p_service_ids: payload.service_ids,
    p_honeypot: payload.honeypot,
  });
  if (error) {
    throw new Error(error.message || 'Non è stato possibile completare la prenotazione.');
  }
  return { id: String(data) };
}

export async function submitContactMessage(name: string, phone: string, message: string) {
  if (!isSupabaseConfigured || !supabase) {
    localFallbackStore.submitContactMessage(name, phone, message);
    return;
  }
  const { error } = await supabase.from('contact_messages').insert({
    name: name.trim(),
    phone: phone.trim(),
    message: message.trim(),
  });
  if (error) {
    throw new Error('Errore durante l’invio del messaggio. Riprova o chiamaci direttamente.');
  }
}

export async function checkCurrentAdminSession(): Promise<{
  authenticated: boolean;
  isAdmin: boolean;
  email: string | null;
  userId: string | null;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { authenticated: false, isAdmin: false, email: null, userId: null };
  }
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) {
    return { authenticated: false, isAdmin: false, email: null, userId: null };
  }
  const { data: adminRow } = await supabase
    .from('admin_users')
    .select('role')
    .eq('user_id', user.id)
    .maybeSingle();
  const isAdmin = Boolean(adminRow) || user.app_metadata?.role === 'admin';
  return {
    authenticated: true,
    isAdmin,
    email: user.email || null,
    userId: user.id,
  };
}

// Supabase returns at most 1000 rows per request: read page by page.
const PAGE_SIZE = 1000;

async function fetchAllRows<T>(
  page: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await page(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    const batch = (data as T[]) || [];
    rows.push(...batch);
    if (batch.length < PAGE_SIZE) return rows;
  }
}

export async function fetchAdminDashboardData(): Promise<{
  appointments: AppointmentDetailed[];
  customers: CustomerWithPets[];
  products: Product[];
  categories: ProductCategory[];
  stock_movements: StockMovement[];
  contact_messages: ContactMessage[];
}> {
  if (!isSupabaseConfigured || !supabase) {
    return localFallbackStore.getAdminData();
  }

  const client = supabase;
  const [appointmentsRaw, allCustomers, pets, srvRes, products_, catRes, movRes, msgRes] =
    await Promise.all([
      fetchAllRows<Appointment & { appointment_services: { service_id: string }[] }>((from, to) =>
        client
          .from('appointments')
          .select('*, appointment_services(service_id)')
          .order('start_at', { ascending: false })
          .order('id')
          .range(from, to)
      ),
      // Deleted customers are loaded too, so that old appointments keep their name
      fetchAllRows<Customer>((from, to) =>
        client.from('customers').select('*').order('owner_name').order('id').range(from, to)
      ),
      fetchAllRows<Pet>((from, to) =>
        client.from('pets').select('*').order('created_at').order('id').range(from, to)
      ),
      client.from('services').select('*').order('position'),
      fetchAllRows<Product>((from, to) =>
        client.from('products').select('*').order('name').order('id').range(from, to)
      ),
      client.from('product_categories').select('*').order('name'),
      client.from('stock_movements').select('*').order('created_at', { ascending: false }).limit(250),
      client.from('contact_messages').select('*').order('created_at', { ascending: false }),
    ]);

  const failed = [srvRes, catRes, movRes, msgRes].find((r) => r.error);
  if (failed?.error) throw new Error(failed.error.message);

  const services = (srvRes.data as Service[]) || [];

  const appointments: AppointmentDetailed[] = appointmentsRaw.map(
    ({ appointment_services, ...a }) => {
      const customer = allCustomers.find((c) => c.id === a.customer_id) || null;
      const pet = pets.find((p) => p.id === a.pet_id) || null;
      const sIds = (appointment_services || []).map((x) => x.service_id);
      const srvList = services.filter((s) => sIds.includes(s.id));
      return { ...a, customer, pet, services: srvList };
    }
  );

  const customers = allCustomers.filter((c) => !c.deleted_at);
  const customersWithPets: CustomerWithPets[] = customers.map((c) => {
    const cPets = pets.filter((p) => p.customer_id === c.id);
    const cAppts = appointments.filter((a) => a.customer_id === c.id);
    const completed = cAppts.filter((a) => a.status === 'completed');
    const totalSpent = completed.reduce((acc, a) => acc + (Number(a.amount_paid) || 0), 0);
    return {
      ...c,
      pets: cPets,
      appointments: cAppts,
      total_spent: totalSpent,
      visits_count: completed.length,
      last_visit: completed[0]?.start_at || cAppts[0]?.start_at || null,
    };
  });

  const categories = (catRes.data as ProductCategory[]) || [];
  const products = products_.map((p) => ({
    ...p,
    category_name: categories.find((c) => c.id === p.category_id)?.name || 'Altro',
  }));

  return {
    appointments,
    customers: customersWithPets,
    products,
    categories,
    stock_movements: (movRes.data as StockMovement[]) || [],
    contact_messages: (msgRes.data as ContactMessage[]) || [],
  };
}

export async function updateAdminAppointment(
  id: string,
  updates: Partial<Appointment> & { amount_paid?: number | null; payment_method?: PaymentMethod | null }
) {
  if (!isSupabaseConfigured || !supabase) {
    localFallbackStore.updateAppointment(id, updates);
    return;
  }
  const { error } = await supabase.from('appointments').update(updates).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function createAdminAppointment(params: {
  customer_id: string;
  pet_id: string | null;
  start_at: string;
  end_at: string;
  status: AppointmentStatus;
  notes: string;
  service_ids: string[];
}) {
  if (!isSupabaseConfigured || !supabase) {
    return localFallbackStore.createAdminAppointment(params);
  }
  const { data, error } = await supabase
    .from('appointments')
    .insert({
      customer_id: params.customer_id,
      pet_id: params.pet_id,
      start_at: params.start_at,
      end_at: params.end_at,
      status: params.status,
      source: 'admin',
      notes: params.notes,
    })
    .select('id')
    .single();
  if (error || !data) throw new Error(error?.message || 'Errore creazione appuntamento');

  if (params.service_ids.length > 0) {
    const { error: srvError } = await supabase.from('appointment_services').insert(
      params.service_ids.map((sid) => ({ appointment_id: data.id, service_id: sid }))
    );
    if (srvError) {
      // Do not leave a half-saved appointment behind
      await supabase.from('appointments').delete().eq('id', data.id);
      throw new Error(srvError.message);
    }
  }
  return data.id as string;
}

export async function upsertAdminCustomerWithPets(
  customer: Partial<Customer> & { owner_name: string; phone: string },
  pets: Array<Partial<Pet> & { name: string }>
): Promise<{ id: string; petIds: string[] }> {
  if (!isSupabaseConfigured || !supabase) {
    return localFallbackStore.upsertCustomerWithPets(customer, pets);
  }

  const client = supabase;
  const duplicateMessage = 'Esiste già un cliente con questo numero di telefono.';
  const cleanPhone = normalizeItalianPhone(customer.phone) || customer.phone.trim();
  const phones = await fetchAllRows<Pick<Customer, 'id' | 'phone' | 'deleted_at'>>((from, to) =>
    client.from('customers').select('id, phone, deleted_at').order('id').range(from, to)
  );
  const duplicate = phones.find(
    (c) => c.id !== customer.id && (normalizeItalianPhone(c.phone) || c.phone) === cleanPhone
  );
  // A deleted card with the same number is reactivated when "creating" it again
  const reactivated = !customer.id && Boolean(duplicate?.deleted_at);
  if (duplicate && !duplicate.deleted_at) throw new Error(duplicateMessage);

  const fields = {
    owner_name: customer.owner_name.trim(),
    phone: cleanPhone,
    email: customer.email?.trim() || null,
    notes: customer.notes || '',
  };
  let customerId = customer.id || (reactivated ? duplicate?.id : undefined);
  if (customerId) {
    const { error } = await client
      .from('customers')
      .update({ ...fields, deleted_at: null })
      .eq('id', customerId);
    if (error) throw new Error(error.code === '23505' ? duplicateMessage : error.message);
  } else {
    const { data, error } = await client.from('customers').insert(fields).select('id').single();
    if (error || !data) {
      throw new Error(
        error?.code === '23505' ? duplicateMessage : error?.message || 'Errore salvataggio cliente.'
      );
    }
    customerId = data.id as string;
  }

  const { data: existingPets, error: petsError } = await client
    .from('pets')
    .select('id')
    .eq('customer_id', customerId);
  if (petsError) throw new Error(petsError.message);
  const existingIds = new Set((existingPets || []).map((p) => p.id as string));
  const keptIds = new Set<string>();

  for (const p of pets) {
    const payload = {
      customer_id: customerId,
      name: p.name.trim() || 'Amico a 4 zampe',
      species: p.species || 'cane',
      breed: p.breed || '',
      size: p.species === 'cane' ? p.size || 'Media' : null,
      usual_price: p.usual_price ?? null,
      notes: p.notes || '',
    };
    if (p.id && existingIds.has(p.id)) {
      keptIds.add(p.id);
      const { error } = await client.from('pets').update(payload).eq('id', p.id);
      if (error) throw new Error(error.message);
    } else {
      const { data: inserted, error } = await client.from('pets').insert(payload).select('id').single();
      if (error || !inserted) throw new Error(error?.message || 'Errore salvataggio animale.');
      keptIds.add(inserted.id);
    }
  }

  if (!reactivated) {
    for (const oldId of existingIds) {
      if (!keptIds.has(oldId)) {
        const { error } = await client.from('pets').delete().eq('id', oldId);
        if (error) throw new Error(error.message);
      }
    }
  }

  return { id: customerId as string, petIds: [...keptIds] };
}

export async function softDeleteAdminCustomer(id: string) {
  if (!isSupabaseConfigured || !supabase) {
    localFallbackStore.softDeleteCustomer(id);
    return;
  }
  const { error } = await supabase
    .from('customers')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw new Error(error.message);
}

export async function upsertAdminProduct(prod: Partial<Product> & { name: string }) {
  if (!isSupabaseConfigured || !supabase) {
    localFallbackStore.upsertProduct(prod);
    return;
  }
  const payload = {
    name: prod.name.trim(),
    category_id: prod.category_id || null,
    sku: prod.sku?.trim() || null,
    unit: prod.unit || 'pz',
    min_quantity: Number(prod.min_quantity || 0),
    purchase_price: prod.purchase_price ?? null,
    selling_price: prod.selling_price ?? null,
    supplier: prod.supplier?.trim() || null,
    notes: prod.notes || '',
    image_url: prod.image_url || null,
    active: prod.active ?? true,
  };
  if (prod.id) {
    const { error } = await supabase.from('products').update(payload).eq('id', prod.id);
    if (error) throw new Error(error.message);
  } else {
    const initialQty = Number(prod.quantity || 0);
    const { data, error } = await supabase
      .from('products')
      .insert({ ...payload, quantity: 0 })
      .select('id')
      .single();
    if (error || !data) throw new Error(error?.message || 'Errore creazione prodotto.');
    if (initialQty > 0) {
      await addAdminStockMovement(data.id, 'in', initialQty, 'Giacenza iniziale');
    }
  }
}

export async function deleteAdminProduct(id: string) {
  if (!isSupabaseConfigured || !supabase) {
    localFallbackStore.deleteProduct(id);
    return;
  }
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function addAdminStockMovement(
  productId: string,
  type: StockMovementType,
  quantity: number,
  note: string
) {
  if (!isSupabaseConfigured || !supabase) {
    localFallbackStore.addStockMovement(productId, type, quantity, note);
    return;
  }
  const { data: userData } = await supabase.auth.getUser();
  const { error } = await supabase.from('stock_movements').insert({
    product_id: productId,
    type,
    quantity: Number(quantity),
    note: note.trim(),
    created_by: userData.user?.id || null,
  });
  if (error) throw new Error(error.message);
}

export async function upsertAdminService(service: Partial<Service> & { name: string }) {
  if (!isSupabaseConfigured || !supabase) {
    localFallbackStore.upsertService(service);
    return;
  }
  const payload = {
    name: service.name.trim(),
    description: service.description || '',
    duration_minutes: Number(service.duration_minutes || 60),
    price_from: service.price_from ?? null,
    active: service.active ?? true,
    position: Number(service.position || 0),
  };
  if (service.id) {
    const { error } = await supabase.from('services').update(payload).eq('id', service.id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from('services').insert(payload);
    if (error) throw new Error(error.message);
  }
}

export async function deleteAdminService(id: string) {
  if (!isSupabaseConfigured || !supabase) {
    localFallbackStore.deleteService(id);
    return;
  }
  const { error } = await supabase.from('services').delete().eq('id', id);
  if (error) {
    // 23503: still referenced by appointment_services
    throw new Error(
      error.code === '23503'
        ? 'Questo servizio è usato in alcuni appuntamenti e non può essere eliminato. Disattivalo da "Modifica".'
        : error.message
    );
  }
}

export async function replaceAdminBusinessHours(hours: Omit<BusinessHour, 'id'>[]) {
  if (!isSupabaseConfigured || !supabase) {
    localFallbackStore.replaceBusinessHours(hours);
    return;
  }
  // Insert first and delete afterwards: a failed save never wipes the current hours
  const { data: oldRows, error: readErr } = await supabase.from('business_hours').select('id');
  if (readErr) throw new Error(readErr.message);
  if (hours.length > 0) {
    const { error: insErr } = await supabase.from('business_hours').insert(hours);
    if (insErr) throw new Error(insErr.message);
  }
  const oldIds = (oldRows || []).map((r) => r.id as string);
  if (oldIds.length > 0) {
    const { error: delErr } = await supabase.from('business_hours').delete().in('id', oldIds);
    if (delErr) throw new Error(delErr.message);
  }
}

export async function addAdminClosedDay(date: string, reason: string) {
  if (!isSupabaseConfigured || !supabase) {
    localFallbackStore.addClosedDay(date, reason);
    return;
  }
  const { error } = await supabase.from('closed_days').insert({
    date,
    reason: reason.trim() || null,
  });
  if (error) {
    throw new Error(
      error.code === '23505'
        ? 'Questa data è già segnata come giorno di chiusura.'
        : error.message
    );
  }
}

export async function deleteAdminClosedDay(id: string) {
  if (!isSupabaseConfigured || !supabase) {
    localFallbackStore.deleteClosedDay(id);
    return;
  }
  const { error } = await supabase.from('closed_days').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function uploadGalleryImageFile(file: File, caption: string) {
  const compressed = await compressImageFile(file);
  if (!isSupabaseConfigured || !supabase) {
    const reader = new FileReader();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(compressed);
    });
    localFallbackStore.addGalleryImage(dataUrl, caption);
    return;
  }
  const filePath = `salon/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error: uploadErr } = await supabase.storage
    .from('gallery')
    .upload(filePath, compressed, { contentType: 'image/jpeg', upsert: false });
  if (uploadErr) throw new Error(uploadErr.message);

  const { data: urlData } = supabase.storage.from('gallery').getPublicUrl(filePath);
  const { data: last } = await supabase
    .from('gallery_images')
    .select('position')
    .order('position', { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error: insertErr } = await supabase.from('gallery_images').insert({
    url: urlData.publicUrl,
    caption: caption.trim(),
    position: (last?.position ?? 0) + 1,
  });
  if (insertErr) throw new Error(insertErr.message);
}

export async function uploadLogoFile(file: File): Promise<string> {
  const compressed = await compressImageFile(file, 600, 0.88);
  if (!isSupabaseConfigured || !supabase) {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(compressed);
    });
  }
  const filePath = `branding/logo-${Date.now()}.jpg`;
  const { error } = await supabase.storage
    .from('gallery')
    .upload(filePath, compressed, { contentType: 'image/jpeg', upsert: true });
  if (error) throw new Error(error.message);
  return supabase.storage.from('gallery').getPublicUrl(filePath).data.publicUrl;
}

export async function reorderAdminGallery(images: GalleryImage[]) {
  const client = supabase;
  if (!isSupabaseConfigured || !client) {
    localFallbackStore.updateGalleryOrder(images);
    return;
  }
  if (images.some((img) => img.id.startsWith('default-'))) {
    throw new Error('Le foto di esempio non si possono riordinare: carica prima le tue foto.');
  }
  const results = await Promise.all(
    images.map((img, idx) =>
      client.from('gallery_images').update({ position: idx + 1 }).eq('id', img.id)
    )
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) throw new Error(failed.error.message);
}

export async function deleteAdminGalleryImage(id: string) {
  if (!isSupabaseConfigured || !supabase) {
    localFallbackStore.deleteGalleryImage(id);
    return;
  }
  const { error } = await supabase.from('gallery_images').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function saveAdminSetting(
  key: 'business_info' | 'booking_rules' | 'about_content',
  value: unknown
) {
  if (!isSupabaseConfigured || !supabase) {
    localFallbackStore.saveSetting(key, value);
    return;
  }
  const { error } = await supabase
    .from('settings')
    .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' });
  if (error) throw new Error(error.message);
}

export async function markAdminMessageRead(id: string, read: boolean) {
  if (!isSupabaseConfigured || !supabase) {
    localFallbackStore.markMessageRead(id, read);
    return;
  }
  const { error } = await supabase.from('contact_messages').update({ read }).eq('id', id);
  if (error) throw new Error(error.message);
}
