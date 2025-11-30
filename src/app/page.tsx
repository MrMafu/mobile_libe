"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../api/contexts/auth-context";

export default function LandingPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      router.replace("/home");
    }
  }, [loading, user, router]);

  if (loading) {
    return (
      <div className="animate-pulse min-h-screen flex flex-col items-center justify-center space-y-4">
        <h1 className="text-gray-800 text-4xl font-bold">
          Lib<span className="text-[var(--main-theme)]">E</span>
        </h1>
        <div className="animate-spin h-8 w-8 border-5 border-[var(--main-theme)]/50 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (user) {
    // briefly shown during redirect
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center space-y-6">
      <h1 className="text-3xl font-bold text-gray-800">
        Welcome to{" "}
        <span className="text-[var(--main-theme)]">
          LibE
        </span>
      </h1>
      <p className="text-gray-600 max-w-sm">
        Please log in to browse books, borrow, and manage your library account.
      </p>
      <button
        onClick={() => router.push("/login")}
        className="cursor-pointer px-6 py-3 bg-[var(--main-theme)] text-white rounded-md hover:bg-[var(--main-theme)]/90 transition-colors text-sm font-medium"
      >
        Log In
      </button>
    </div>
  );
}
