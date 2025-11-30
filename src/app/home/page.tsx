"use client";

import { useAuth } from "@/src/api/contexts/auth-context";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await logout();
      router.replace("/"); // back to landing / login
    } catch (e) {
      // optionally handle error (toast, etc.)
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <section className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-gray-900">
            Hello, {user?.name}
          </h1>
          <p className="text-sm text-gray-600">
            Welcome back to{" "}
            <span className="font-semibold text-[var(--main-theme)]">
              LibE
            </span>
            . Use the navigation below to browse books, borrow, and see your
            history.
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="ml-4 whitespace-nowrap rounded-md border border-gray-300 px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100"
        >
          Log out
        </button>
      </section>

      <section className="grid grid-cols-2 gap-4 text-sm">
        <div className="rounded-xl bg-white shadow-sm border border-gray-100 p-4 space-y-1">
          <p className="text-xs text-gray-500">Quick action</p>
          <p className="font-semibold text-gray-800">Browse books</p>
          <p className="text-xs text-gray-500">
            Find books to borrow in the collection.
          </p>
        </div>

        <div className="rounded-xl bg-white shadow-sm border border-gray-100 p-4 space-y-1">
          <p className="text-xs text-gray-500">Quick action</p>
          <p className="font-semibold text-gray-800">Borrowings</p>
          <p className="text-xs text-gray-500">
            Check your active and past borrowings.
          </p>
        </div>
      </section>

      <section className="rounded-xl bg-white shadow-sm border border-gray-100 p-4 space-y-2">
        <h2 className="text-sm font-semibold text-gray-800">
          Tips
        </h2>
        <ul className="list-disc list-inside text-xs text-gray-600 space-y-1">
          <li>Use the Books tab to search for available titles.</li>
          <li>Track your loans in the Borrowings history tab.</li>
          <li>Manage your account and fines from the Profile tab.</li>
        </ul>
      </section>
    </div>
  );
}