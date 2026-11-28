import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useApp } from './AppContext';
import { fetchAdminDashboardData } from '../lib/api';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  AppointmentDetailed,
  ContactMessage,
  CustomerWithPets,
  Product,
  ProductCategory,
  StockMovement,
} from '../types';

interface AdminDataContextValue {
  loading: boolean;
  loadError: string;
  appointments: AppointmentDetailed[];
  customers: CustomerWithPets[];
  products: Product[];
  categories: ProductCategory[];
  stockMovements: StockMovement[];
  contactMessages: ContactMessage[];
  pendingCount: number;
  lowStockProducts: Product[];
  reloadAdminData: () => Promise<void>;
}

const AdminDataContext = createContext<AdminDataContextValue | null>(null);

export function AdminDataProvider({ children }: { children: React.ReactNode }) {
  const { adminSession } = useApp();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [appointments, setAppointments] = useState<AppointmentDetailed[]>([]);
  const [customers, setCustomers] = useState<CustomerWithPets[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [stockMovements, setStockMovements] = useState<StockMovement[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMessage[]>([]);

  const reloadAdminData = useCallback(async () => {
    if (!adminSession.isAdmin) return;
    try {
      const data = await fetchAdminDashboardData();
      setAppointments(data.appointments);
      setCustomers(data.customers);
      setProducts(data.products);
      setCategories(data.categories);
      setStockMovements(data.stock_movements);
      setContactMessages(data.contact_messages);
      setLoadError('');
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Errore di caricamento.');
    } finally {
      setLoading(false);
    }
  }, [adminSession.isAdmin]);

  useEffect(() => {
    reloadAdminData();
  }, [reloadAdminData]);

  // Realtime listener for new/updated bookings in Supabase
  useEffect(() => {
    const client = supabase;
    if (!isSupabaseConfigured || !client || !adminSession.isAdmin) return;
    const channel = client
      .channel('admin-appointments-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'appointments' },
        () => {
          reloadAdminData();
        }
      )
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }, [adminSession.isAdmin, reloadAdminData]);

  const pendingCount = appointments.filter((a) => a.status === 'pending').length;
  const lowStockProducts = products.filter(
    (p) => p.active && Number(p.quantity) <= Number(p.min_quantity)
  );

  return (
    <AdminDataContext.Provider
      value={{
        loading,
        loadError,
        appointments,
        customers,
        products,
        categories,
        stockMovements,
        contactMessages,
        pendingCount,
        lowStockProducts,
        reloadAdminData,
      }}
    >
      {children}
    </AdminDataContext.Provider>
  );
}

export function useAdminData() {
  const ctx = useContext(AdminDataContext);
  if (!ctx) throw new Error('useAdminData deve essere usato dentro AdminDataProvider');
  return ctx;
}
