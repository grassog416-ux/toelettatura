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
  DEFAULT_BUSINESS_HOURS,
  DEFAULT_BUSINESS_INFO,
  DEFAULT_GALLERY_IMAGES,
  DEFAULT_PRODUCT_CATEGORIES,
  DEFAULT_SERVICES,
} from './constants';
import {
  addDaysISO,
  getDateWeekday,
  getRomeTodayISO,
  normalizeItalianPhone,
  romeDateTimeToISO,
  validateItalianPhone,
} from './formatters';

const STORAGE_KEY = 'animal_world_catania_local_v1';

interface LocalDbState {
  business_info: BusinessInfo;
  booking_rules: BookingRules;
  about_content: AboutContent;
  business_hours: BusinessHour[];
  closed_days: ClosedDay[];
  services: Service[];
  customers: Customer[];
  pets: Pet[];
  appointments: Appointment[];
  appointment_services: { appointment_id: string; service_id: string }[];
  contact_messages: ContactMessage[];
  gallery_images: GalleryImage[];
  product_categories: ProductCategory[];
  products: Product[];
  stock_movements: StockMovement[];
}

function getInitialState(): LocalDbState {
  // Cloned so that later mutations never alter the shared DEFAULT_* constants
  return structuredClone({
    business_info: DEFAULT_BUSINESS_INFO,
    booking_rules: DEFAULT_BOOKING_RULES,
    about_content: DEFAULT_ABOUT_CONTENT,
    business_hours: DEFAULT_BUSINESS_HOURS,
    closed_days: [],
    services: DEFAULT_SERVICES,
    customers: [],
    pets: [],
    appointments: [],
    appointment_services: [],
    contact_messages: [],
    gallery_images: DEFAULT_GALLERY_IMAGES,
    product_categories: DEFAULT_PRODUCT_CATEGORIES,
    products: [],
    stock_movements: [],
  });
}

function loadState(): LocalDbState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getInitialState();
    const parsed = JSON.parse(raw);
    return { ...getInitialState(), ...parsed };
  } catch {
    return getInitialState();
  }
}

function saveState(state: LocalDbState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    throw new Error('Impossibile salvare i dati nel browser: spazio esaurito o archiviazione bloccata.');
  }
}

function uuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function timeToMinutes(t: string): number {
  const [h, m] = t.slice(0, 5).split(':').map(Number);
  return h * 60 + m;
}

function minutesToTime(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export const localFallbackStore = {
  getPublicBootstrap() {
    const s = loadState();
    return {
      business_info: s.business_info,
      booking_rules: s.booking_rules,
      about_content: s.about_content,
      business_hours: s.business_hours,
      closed_days: s.closed_days,
      services: s.services.filter((srv) => srv.active).sort((a, b) => a.position - b.position),
      all_services: [...s.services].sort((a, b) => a.position - b.position),
      gallery_images: [...s.gallery_images].sort((a, b) => a.position - b.position),
    };
  },

  getAvailableSlots(dateStr: string, durationMinutes: number): AvailableSlot[] {
    const s = loadState();
    const today = getRomeTodayISO();
    const maxDate = addDaysISO(today, s.booking_rules.max_days_ahead);
    if (dateStr <= today || dateStr > maxDate) return [];
    if (s.closed_days.some((cd) => cd.date === dateStr)) return [];

    const weekday = getDateWeekday(dateStr);
    const ranges = s.business_hours
      .filter((h) => h.weekday === weekday)
      .sort((a, b) => a.position - b.position);

    const step = Math.max(15, s.booking_rules.slot_step_minutes || 30);
    const duration = Math.max(15, durationMinutes || 30);
    const maxParallel = Math.max(1, s.booking_rules.max_parallel_appointments || 1);

    const activeAppts = s.appointments.filter(
      (a) => a.status === 'pending' || a.status === 'confirmed'
    );

    const slots: AvailableSlot[] = [];
    for (const r of ranges) {
      const openM = timeToMinutes(r.open_time);
      const closeM = timeToMinutes(r.close_time);
      let cursor = openM;
      while (cursor + duration <= closeM) {
        const slotTime = minutesToTime(cursor);
        const startIso = romeDateTimeToISO(dateStr, slotTime);
        const endIso = new Date(new Date(startIso).getTime() + duration * 60000).toISOString();

        const overlap = activeAppts.filter(
          (a) => new Date(a.start_at) < new Date(endIso) && new Date(a.end_at) > new Date(startIso)
        ).length;

        if (overlap < maxParallel) {
          slots.push({ slot_time: slotTime, start_at: startIso, end_at: endIso });
        }
        cursor += step;
      }
    }
    return slots;
  },

  createBooking(payload: CreateBookingPayload): { id: string; start_at: string; end_at: string } {
    if (payload.honeypot && payload.honeypot.trim() !== '') {
      throw new Error('Richiesta non valida.');
    }
    const phoneCheck = validateItalianPhone(payload.phone);
    if (!phoneCheck.valid) {
      throw new Error('Inserisci un numero di telefono italiano valido.');
    }
    const s = loadState();
    const chosenServices = s.services.filter((srv) => srv.active && payload.service_ids.includes(srv.id));
    if (chosenServices.length === 0) {
      throw new Error('Seleziona almeno un servizio.');
    }
    const totalDuration = chosenServices.reduce((acc, srv) => acc + srv.duration_minutes, 0);
    const available = this.getAvailableSlots(payload.date, totalDuration);
    const matchedSlot = available.find((slot) => slot.slot_time === payload.slot_time);
    if (!matchedSlot) {
      throw new Error('Questo orario non è più disponibile. Scegli un altro orario.');
    }

    // Rate limit max 5 per phone in 24h
    const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
    const existingCustomer = s.customers.find(
      (c) => normalizeItalianPhone(c.phone) === phoneCheck.normalized
    );
    if (existingCustomer) {
      const recentCount = s.appointments.filter(
        (a) => a.customer_id === existingCustomer.id && new Date(a.created_at).getTime() >= dayAgo
      ).length;
      if (recentCount >= 5) {
        throw new Error('Limite massimo di prenotazioni giornaliere raggiunto per questo numero.');
      }
    }

    let customerId = existingCustomer?.id;
    if (!customerId) {
      customerId = uuid();
      s.customers.push({
        id: customerId,
        owner_name: payload.owner_name.trim(),
        phone: phoneCheck.normalized,
        email: payload.email.trim() || null,
        notes: '',
        deleted_at: null,
        created_at: new Date().toISOString(),
      });
    } else if (existingCustomer) {
      existingCustomer.deleted_at = null;
    }

    const petName = payload.pet_name.trim() || 'Amico a 4 zampe';
    let pet = s.pets.find(
      (p) => p.customer_id === customerId && p.name.toLowerCase() === petName.toLowerCase()
    );
    if (!pet) {
      pet = {
        id: uuid(),
        customer_id: customerId,
        name: petName,
        species: payload.species || 'cane',
        breed: payload.breed.trim(),
        size: payload.species === 'cane' ? payload.size || 'Media' : null,
        usual_price: null,
        notes: payload.notes.trim(),
        created_at: new Date().toISOString(),
      };
      s.pets.push(pet);
    }

    const appointmentId = uuid();
    s.appointments.push({
      id: appointmentId,
      customer_id: customerId,
      pet_id: pet.id,
      start_at: matchedSlot.start_at,
      end_at: matchedSlot.end_at,
      status: 'pending',
      source: 'online',
      notes: payload.notes.trim(),
      amount_paid: null,
      payment_method: null,
      reminder_sent_at: null,
      created_at: new Date().toISOString(),
    });

    for (const srv of chosenServices) {
      s.appointment_services.push({ appointment_id: appointmentId, service_id: srv.id });
    }

    saveState(s);
    return { id: appointmentId, start_at: matchedSlot.start_at, end_at: matchedSlot.end_at };
  },

  submitContactMessage(name: string, phone: string, message: string) {
    const s = loadState();
    s.contact_messages.unshift({
      id: uuid(),
      name: name.trim(),
      phone: phone.trim(),
      message: message.trim(),
      read: false,
      created_at: new Date().toISOString(),
    });
    saveState(s);
  },

  // Admin methods
  getAdminData() {
    const s = loadState();
    const appointmentsDetailed: AppointmentDetailed[] = s.appointments
      .map((a) => {
        const customer = s.customers.find((c) => c.id === a.customer_id) || null;
        const pet = s.pets.find((p) => p.id === a.pet_id) || null;
        const srvIds = s.appointment_services
          .filter((as) => as.appointment_id === a.id)
          .map((as) => as.service_id);
        const services = s.services.filter((srv) => srvIds.includes(srv.id));
        return { ...a, customer, pet, services };
      })
      .sort((a, b) => new Date(b.start_at).getTime() - new Date(a.start_at).getTime());

    const customersWithPets: CustomerWithPets[] = s.customers
      .filter((c) => !c.deleted_at)
      .map((c) => {
        const pets = s.pets.filter((p) => p.customer_id === c.id);
        const custAppts = appointmentsDetailed.filter((a) => a.customer_id === c.id);
        const completed = custAppts.filter((a) => a.status === 'completed');
        const totalSpent = completed.reduce((acc, a) => acc + (Number(a.amount_paid) || 0), 0);
        const lastVisit = completed[0]?.start_at || custAppts[0]?.start_at || null;
        return {
          ...c,
          pets,
          appointments: custAppts,
          total_spent: totalSpent,
          visits_count: completed.length,
          last_visit: lastVisit,
        };
      });

    const products: Product[] = s.products.map((p) => ({
      ...p,
      category_name: s.product_categories.find((c) => c.id === p.category_id)?.name || 'Altro',
    }));

    return {
      appointments: appointmentsDetailed,
      customers: customersWithPets,
      products,
      categories: s.product_categories,
      stock_movements: s.stock_movements,
      contact_messages: s.contact_messages,
    };
  },

  updateAppointment(
    id: string,
    updates: Partial<Appointment> & { amount_paid?: number | null; payment_method?: PaymentMethod | null }
  ) {
    const s = loadState();
    const idx = s.appointments.findIndex((a) => a.id === id);
    if (idx === -1) throw new Error('Appuntamento non trovato.');
    s.appointments[idx] = { ...s.appointments[idx], ...updates };
    saveState(s);
  },

  createAdminAppointment(params: {
    customer_id: string;
    pet_id: string | null;
    start_at: string;
    end_at: string;
    status: AppointmentStatus;
    notes: string;
    service_ids: string[];
  }) {
    const s = loadState();
    const id = uuid();
    s.appointments.push({
      id,
      customer_id: params.customer_id,
      pet_id: params.pet_id,
      start_at: params.start_at,
      end_at: params.end_at,
      status: params.status,
      source: 'admin',
      notes: params.notes,
      amount_paid: null,
      payment_method: null,
      reminder_sent_at: null,
      created_at: new Date().toISOString(),
    });
    for (const sid of params.service_ids) {
      s.appointment_services.push({ appointment_id: id, service_id: sid });
    }
    saveState(s);
    return id;
  },

  upsertCustomerWithPets(
    customer: Partial<Customer> & { owner_name: string; phone: string },
    pets: Array<Partial<Pet> & { name: string }>
  ): { id: string; petIds: string[] } {
    const s = loadState();
    const cleanPhone = normalizeItalianPhone(customer.phone) || customer.phone.trim();
    const samePhone = (c: Customer) => (normalizeItalianPhone(c.phone) || c.phone) === cleanPhone;

    let savedCust: Customer;
    let reactivated = false;
    if (customer.id) {
      const idx = s.customers.findIndex((c) => c.id === customer.id);
      if (idx === -1) throw new Error('Cliente non trovato.');
      const duplicate = s.customers.find(
        (c) => samePhone(c) && c.id !== customer.id && !c.deleted_at
      );
      if (duplicate) throw new Error('Esiste già un cliente con questo numero di telefono.');
      s.customers[idx] = {
        ...s.customers[idx],
        owner_name: customer.owner_name.trim(),
        phone: cleanPhone,
        email: customer.email?.trim() || null,
        notes: customer.notes || '',
      };
      savedCust = s.customers[idx];
    } else {
      const existing = s.customers.find(samePhone);
      if (existing && !existing.deleted_at) {
        throw new Error('Esiste già un cliente con questo numero di telefono.');
      }
      if (existing && existing.deleted_at) {
        reactivated = true;
        existing.deleted_at = null;
        existing.owner_name = customer.owner_name.trim();
        existing.email = customer.email?.trim() || null;
        existing.notes = customer.notes || '';
        savedCust = existing;
      } else {
        savedCust = {
          id: uuid(),
          owner_name: customer.owner_name.trim(),
          phone: cleanPhone,
          email: customer.email?.trim() || null,
          notes: customer.notes || '',
          deleted_at: null,
          created_at: new Date().toISOString(),
        };
        s.customers.push(savedCust);
      }
    }

    // Sync pets
    const keepIds = new Set<string>();
    for (const p of pets) {
      if (p.id) {
        keepIds.add(p.id);
        const pIdx = s.pets.findIndex((x) => x.id === p.id);
        if (pIdx !== -1) {
          s.pets[pIdx] = {
            ...s.pets[pIdx],
            name: p.name.trim() || 'Amico a 4 zampe',
            species: p.species || 'cane',
            breed: p.breed || '',
            size: p.species === 'cane' ? p.size || 'Media' : null,
            usual_price: p.usual_price ?? null,
            notes: p.notes || '',
          };
        }
      } else {
        const newPetId = uuid();
        keepIds.add(newPetId);
        s.pets.push({
          id: newPetId,
          customer_id: savedCust.id,
          name: p.name.trim() || 'Amico a 4 zampe',
          species: p.species || 'cane',
          breed: p.breed || '',
          size: p.species === 'cane' ? p.size || 'Media' : null,
          usual_price: p.usual_price ?? null,
          notes: p.notes || '',
          created_at: new Date().toISOString(),
        });
      }
    }
    // A reactivated card keeps its old pets (and their history)
    if (!reactivated) {
      s.pets = s.pets.filter((p) => p.customer_id !== savedCust.id || keepIds.has(p.id));
    }
    saveState(s);
    return { id: savedCust.id, petIds: [...keepIds] };
  },

  softDeleteCustomer(id: string) {
    const s = loadState();
    const idx = s.customers.findIndex((c) => c.id === id);
    if (idx !== -1) {
      s.customers[idx].deleted_at = new Date().toISOString();
      saveState(s);
    }
  },

  upsertProduct(prod: Partial<Product> & { name: string }) {
    const s = loadState();
    if (prod.id) {
      const idx = s.products.findIndex((p) => p.id === prod.id);
      if (idx !== -1) {
        // Stock changes only through movements, never from the edit form
        const { quantity: _ignored, ...changes } = prod;
        s.products[idx] = { ...s.products[idx], ...changes };
      }
    } else {
      const newId = uuid();
      const initialQty = Number(prod.quantity || 0);
      s.products.push({
        id: newId,
        name: prod.name.trim(),
        category_id: prod.category_id || s.product_categories[0]?.id || null,
        sku: prod.sku || null,
        quantity: initialQty,
        unit: prod.unit || 'pz',
        min_quantity: Number(prod.min_quantity || 0),
        purchase_price: prod.purchase_price ?? null,
        selling_price: prod.selling_price ?? null,
        supplier: prod.supplier || null,
        notes: prod.notes || '',
        image_url: prod.image_url || null,
        active: prod.active ?? true,
        created_at: new Date().toISOString(),
      });
      if (initialQty > 0) {
        s.stock_movements.unshift({
          id: uuid(),
          product_id: newId,
          type: 'in',
          quantity: initialQty,
          note: 'Giacenza iniziale',
          created_by: null,
          created_at: new Date().toISOString(),
        });
      }
    }
    saveState(s);
  },

  deleteProduct(id: string) {
    const s = loadState();
    s.products = s.products.filter((p) => p.id !== id);
    s.stock_movements = s.stock_movements.filter((m) => m.product_id !== id);
    saveState(s);
  },

  addStockMovement(productId: string, type: StockMovementType, quantity: number, note: string) {
    const s = loadState();
    const pIdx = s.products.findIndex((p) => p.id === productId);
    if (pIdx === -1) throw new Error('Prodotto non trovato.');
    const q = Number(quantity);
    const current = Number(s.products[pIdx].quantity);
    const next =
      type === 'in' ? current + Math.abs(q) : type === 'out' ? current - Math.abs(q) : q;
    // Rounded to 2 decimals like numeric(10,2) in the database
    s.products[pIdx].quantity = Math.max(0, Math.round(next * 100) / 100);
    s.stock_movements.unshift({
      id: uuid(),
      product_id: productId,
      type,
      quantity: q,
      note: note.trim(),
      created_by: null,
      created_at: new Date().toISOString(),
    });
    saveState(s);
  },

  upsertService(service: Partial<Service> & { name: string }) {
    const s = loadState();
    if (service.id) {
      const idx = s.services.findIndex((x) => x.id === service.id);
      if (idx !== -1) s.services[idx] = { ...s.services[idx], ...service };
    } else {
      s.services.push({
        id: uuid(),
        name: service.name.trim(),
        description: service.description || '',
        duration_minutes: Number(service.duration_minutes || 60),
        price_from: service.price_from ?? null,
        active: service.active ?? true,
        position: service.position ?? s.services.length + 1,
      });
    }
    saveState(s);
  },

  deleteService(id: string) {
    const s = loadState();
    if (s.appointment_services.some((x) => x.service_id === id)) {
      throw new Error(
        'Questo servizio è usato in alcuni appuntamenti e non può essere eliminato. Disattivalo da "Modifica".'
      );
    }
    s.services = s.services.filter((x) => x.id !== id);
    saveState(s);
  },

  replaceBusinessHours(hours: Omit<BusinessHour, 'id'>[]) {
    const s = loadState();
    s.business_hours = hours.map((h, i) => ({ ...h, id: `bh-${i}-${Date.now()}` }));
    saveState(s);
  },

  addClosedDay(date: string, reason: string) {
    const s = loadState();
    if (s.closed_days.some((d) => d.date === date)) {
      throw new Error('Questa data è già segnata come giorno di chiusura.');
    }
    s.closed_days.push({ id: uuid(), date, reason: reason.trim() || null });
    s.closed_days.sort((a, b) => a.date.localeCompare(b.date));
    saveState(s);
  },

  deleteClosedDay(id: string) {
    const s = loadState();
    s.closed_days = s.closed_days.filter((d) => d.id !== id);
    saveState(s);
  },

  addGalleryImage(url: string, caption: string) {
    const s = loadState();
    s.gallery_images.push({
      id: uuid(),
      url,
      caption,
      position: s.gallery_images.length + 1,
      created_at: new Date().toISOString(),
    });
    saveState(s);
  },

  updateGalleryOrder(images: GalleryImage[]) {
    const s = loadState();
    s.gallery_images = images.map((img, idx) => ({ ...img, position: idx + 1 }));
    saveState(s);
  },

  deleteGalleryImage(id: string) {
    const s = loadState();
    s.gallery_images = s.gallery_images.filter((g) => g.id !== id);
    saveState(s);
  },

  saveSetting(key: 'business_info' | 'booking_rules' | 'about_content', value: unknown) {
    const s = loadState();
    (s as unknown as Record<string, unknown>)[key] = value;
    saveState(s);
  },

  markMessageRead(id: string, read: boolean) {
    const s = loadState();
    const m = s.contact_messages.find((x) => x.id === id);
    if (m) m.read = read;
    saveState(s);
  },
};
