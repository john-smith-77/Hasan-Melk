"use client";

import { Toaster } from "sonner";

import { AuthProvider } from "@/components/auth-provider";
import { PWARegister } from "@/components/pwa-register";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      {children}
      <PWARegister />
      <Toaster
        position="top-center"
        dir="rtl"
        richColors
        closeButton
        toastOptions={{
          style: { fontFamily: "var(--font-vazirmatn), Tahoma, sans-serif" },
        }}
      />
    </AuthProvider>
  );
}
