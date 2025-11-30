"use client";

import { ReactNode } from "react";
import ProtectedRoute from "@/src/components/protected-route";
import { BottomNav } from "@/src/components/bottom-nav";

export default function HomeLayout({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute>
      <div className="min-h-screen pb-16 bg-gray-50">
        {/* Content area; pad bottom so it is not hidden behind nav */}
        <main className="mx-auto max-w-md px-4 pt-4 pb-4">
          {children}
        </main>

        <BottomNav />
      </div>
    </ProtectedRoute>
  );
}