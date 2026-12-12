'use client';

import { createContext, useContext, type ReactNode } from 'react';

interface AdminContextValue {
  token: string;
  adminName: string;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({
  token,
  adminName,
  children,
}: {
  token: string;
  adminName: string;
  children: ReactNode;
}) {
  return <AdminContext.Provider value={{ token, adminName }}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used within AdminProvider');
  return ctx;
}
