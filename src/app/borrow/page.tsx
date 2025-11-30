"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { borrowingService, BorrowBookItem, BookCopy } from "@/src/api/services/borrowing-service";
import { useAuth } from "@/src/api/contexts/auth-context";

export default function BorrowPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [copies, setCopies] = useState<BookCopy[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<BorrowBookItem[]>([]);
  const [due, setDue] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().slice(0, 10);
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const toMessage = (e: unknown) =>
    e instanceof Error ? e.message : typeof e === "string" ? e : JSON.stringify(e);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const list = await borrowingService.getBookCopies();
        if (!mounted) return;
        // service returns normalized BookCopy[]
        setCopies(list);
      } catch (err: unknown) {
        setError(toMessage(err) || "Failed to load copies");
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const grouped = useMemo(() => {
    const map = new Map<number, { bookId: number; title: string; copies: BookCopy[] }>();
    copies.forEach((c) => {
      const b = c.book;
      const id = b?.id ?? -c.id;
      const title = b?.title ?? `Copy ${c.copy_code}`;
      const cur = map.get(id) ?? { bookId: id, title, copies: [] };
      cur.copies.push(c);
      map.set(id, cur);
    });
    return Array.from(map.values());
  }, [copies]);

  const toggleSelect = (bookId: number, copyId: number) => {
    setError(null);
    const alreadyForSameBook = selected.find((s) => s.book_id === bookId);
    const existing = selected.find((s) => s.book_id === bookId && Number(s.book_copy_id) === copyId);
    if (existing) {
      setSelected((s) => s.filter((x) => !(x.book_id === bookId && Number(x.book_copy_id) === copyId)));
      return;
    }
    if (alreadyForSameBook) {
      setSelected((s) => s.map((x) => (x.book_id === bookId ? { book_id: bookId, book_copy_id: copyId } : x)));
      return;
    }
    if (selected.length >= 3) {
      setError("You can borrow up to 3 books at a time.");
      return;
    }
    setSelected((s) => [...s, { book_id: bookId, book_copy_id: copyId }]);
  };

  const submit = async () => {
    setError(null);
    if (!user) {
      setError("You must be logged in to borrow.");
      return;
    }
    if (selected.length === 0) {
      setError("Select at least one book copy to borrow.");
      return;
    }
    setSubmitting(true);
    try {
      const dueSql = `${due} 00:00:00`;
      await borrowingService.createBorrowing({ due: dueSql, books: selected });
      router.push("/borrowings-history");
    } catch (err: unknown) {
      setError(toMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <section className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Borrow Books</h1>
          <p className="text-xs text-gray-500">Select copies to borrow (up to 3 distinct titles)</p>
        </div>

        <div className="text-right">
          <p className="text-sm font-medium text-[var(--main-theme)]">{selected.length}/3</p>
          <p className="text-xs text-gray-500">Selected</p>
        </div>
      </section>

      <section className="rounded-xl bg-white border border-gray-100 p-4 shadow-sm">
        <label className="block text-xs text-gray-600 mb-2">Due date</label>
        <input
          type="date"
          value={due}
          onChange={(e) => setDue(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
        />
      </section>

      {error && <div className="text-sm text-red-500">{error}</div>}

      <section>
        {loading && <p className="text-sm text-gray-500">Loading copies...</p>}

        {!loading && grouped.length === 0 && <p className="text-sm text-gray-500">No book copies available.</p>}

        {!loading &&
          grouped.map((g) => (
            <div key={g.bookId} className="mb-3 rounded-xl bg-white border border-gray-100 p-3 shadow-sm">
              <h3 className="text-sm font-semibold text-gray-900">{g.title}</h3>
              <div className="mt-2 space-y-2">
                {g.copies.map((c) => {
                  const isAvailable = c.status === "available";
                  const isSelected =
                    selected.findIndex((s) => s.book_id === (c.book?.id ?? g.bookId) && Number(s.book_copy_id) === c.id) > -1;
                  return (
                    <div key={c.id} className="flex items-center justify-between">
                      <div className="text-xs">
                        <div className="font-medium">{c.copy_code}</div>
                        <div className="text-gray-500">condition: {c.condition}</div>

                        {c.book?.title ? (
                          <button
                            onClick={() => router.push(`/books/${c.book!.id}`)}
                            className="mt-1 text-[11px] text-[var(--main-theme)] hover:underline"
                          >
                            From: {c.book.title}
                          </button>
                        ) : (
                          <div className="mt-1 text-[11px] text-gray-500">From: {g.title}</div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={`text-[11px] ${isAvailable ? "text-green-600" : "text-red-500"}`}>
                          {isAvailable ? "Available" : c.status}
                        </span>
                        <button
                          onClick={() => {
                            if (!isAvailable) {
                              setError("This copy is not available.");
                              return;
                            }
                            toggleSelect(c.book?.id ?? g.bookId, c.id);
                          }}
                          className={`text-xs px-3 py-1 rounded-full ${
                            isSelected ? "bg-[var(--main-theme)] text-white" : "bg-white border text-gray-700"
                          }`}
                        >
                          {isSelected ? "Selected" : "Select"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
      </section>

      <div className="fixed bottom-15 left-0 right-0 flex justify-center pointer-events-none">
        <div className="max-w-md w-full px-4">
          <button
            onClick={submit}
            disabled={submitting || selected.length === 0}
            className="w-full pointer-events-auto px-4 py-3 rounded-full bg-[var(--main-theme)] text-white text-sm font-medium disabled:opacity-50"
          >
            {submitting ? "Submitting..." : `Borrow (${selected.length})`}
          </button>
        </div>
      </div>
    </div>
  );
}