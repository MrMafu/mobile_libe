"use client";

import { ReactNode } from "react";
import ProtectedRoute from "@/src/components/protected-route";
import { BottomNav } from "@/src/components/bottom-nav";
import { BookProvider } from "@/src/api/contexts/book-context";

export default function BooksLayout({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute>
      <BookProvider>
        <div className="min-h-screen pb-16 bg-gray-50">
          <main className="mx-auto max-w-md px-4 pt-4 pb-4">
            {children}
          </main>
          <BottomNav />
        </div>
      </BookProvider>
    </ProtectedRoute>
  );
}