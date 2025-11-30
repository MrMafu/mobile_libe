"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/src/api/axios";
import { borrowingService } from "@/src/api/services/borrowing-service";

type BorrowingBook = {
  book_title: string;
  copy_code: string;
  book_copy_id: number; // <- include numeric id required by API
  returned_condition?: string | null;
};

type BorrowingItem = {
  id: number;
  user_name: string;
  due?: string | null;
  borrowed_at?: string | null;
  returned_at?: string | null;
  status: string;
  books: BorrowingBook[];
};

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null;

const findBooksArray = (p: Record<string, unknown>): unknown[] => {
  const triedKeys = ["books", "borrowing_details", "borrowingDetails", "borrowing_details", "borrowingDetails"];
  for (const k of triedKeys) {
    const v = p[k];
    if (Array.isArray(v)) return v;
  }

  // fallback: pick the first array whose items look like borrowing-detail objects
  for (const k of Object.keys(p)) {
    const v = p[k];
    if (!Array.isArray(v)) continue;
    if (v.length === 0) return v;
    const first = v[0];
    if (!isRecord(first)) continue;
    if ("book_copy" in first || "book_copy_id" in first || "copy_code" in first || "book" in first) return v;
  }

  return [];
};

// NEW: extract friendly message from Axios / API error objects
const formatApiError = (err: unknown): string => {
  try {
    if (!err) return "Unknown error";
    if (err instanceof Error) return err.message || "Error";

    if (isRecord(err)) {
      // axios error shape: { message, response: { data: { message, ... } } }
      const maybeResponse = err["response"];
      if (isRecord(maybeResponse)) {
        const data = maybeResponse["data"];
        if (typeof data === "string") return data;
        if (isRecord(data)) {
          if (typeof data["message"] === "string") return data["message"];
          if (typeof data["error"] === "string") return data["error"];
          // Laravel ApiResponse may put validation details under data
          if (isRecord(data["data"])) {
            try {
              return JSON.stringify(data["data"]);
            } catch {
              // fall through
            }
          }
          try {
            return JSON.stringify(data);
          } catch {
            // ignore
          }
        }
        if (typeof maybeResponse["statusText"] === "string") return maybeResponse["statusText"];
      }
      if (typeof err["message"] === "string") return err["message"];
      try {
        return JSON.stringify(err);
      } catch {
        return String(err);
      }
    }

    return String(err);
  } catch {
    return "Unknown error";
  }
};

const formatReturnedCondition = (v: unknown): string | null => {
  if (v === null || v === undefined) return null;
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  if (isRecord(v)) {
    if (typeof v["condition"] === "string") return v["condition"];
    if (typeof v["status"] === "string") return v["status"];
    try {
      return JSON.stringify(v);
    } catch {
      return null;
    }
  }
  try {
    return String(v);
  } catch {
    return null;
  }
};

export default function BorrowingsHistoryPage() {
  const router = useRouter();
  const [list, setList] = useState<BorrowingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const mountedRef = useRef(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await api.get("/borrowings");
      const payload = (() => {
        if (Array.isArray(resp)) return resp as unknown[];
        if (isRecord(resp)) {
          const d = resp["data"];
          if (Array.isArray(d)) return d;
          if (isRecord(d) && Array.isArray(d["data"])) return d["data"];
        }
        return [];
      })();

      const mapped: BorrowingItem[] = (payload ?? [])
        .filter(isRecord)
        .map((p) => {
          const rawBooks = findBooksArray(p as Record<string, unknown>);
          const books: BorrowingBook[] = (rawBooks ?? [])
            .filter(isRecord)
            .map((b) => {
              const bRec = b as Record<string, unknown>;

              // book title may be embedded as book.title or book_title
              let bookTitle = "";
              const bookRaw = bRec["book"];
              if (isRecord(bookRaw)) {
                bookTitle = String(bookRaw["title"] ?? "");
              } else {
                bookTitle = String(bRec["book_title"] ?? "");
              }

              // book copy may be embedded as book_copy object or direct fields
              let bookCopyId = Number(bRec["book_copy_id"] ?? -1);
              let copyCode = String(bRec["copy_code"] ?? "");
              const bookCopyRaw = bRec["book_copy"] ?? bRec["bookCopy"] ?? bRec["book_copy_id"] ?? null;

              if (isRecord(bookCopyRaw)) {
                bookCopyId = Number(bookCopyRaw["id"] ?? bookCopyId);
                copyCode = String(bookCopyRaw["copy_code"] ?? bookCopyRaw["copyCode"] ?? copyCode);
              }

              if (bookCopyId <= 0 && isRecord(bRec["borrowing_detail"])) {
                const bd = bRec["borrowing_detail"];
                if (isRecord(bd) && isRecord(bd["book_copy"])) {
                  bookCopyId = Number(bd["book_copy"]["id"] ?? bookCopyId);
                  copyCode = String(bd["book_copy"]["copy_code"] ?? copyCode);
                }
              }

              return {
                book_title: bookTitle,
                copy_code: copyCode,
                book_copy_id: Number(bookCopyId),
                returned_condition: formatReturnedCondition(bRec["returned_condition"] ?? null),
              };
            })
            .filter((x) => Number(x.book_copy_id) > 0)

          return {
            id: Number(p["id"] ?? -1),
            user_name: String(p["user_name"] ?? String((p as Record<string, unknown>)["user_name"] ?? "")),
            due: p["due"] ? String(p["due"]) : null,
            borrowed_at: p["borrowed_at"] ? String(p["borrowed_at"]) : null,
            returned_at: p["returned_at"] ? String(p["returned_at"]) : null,
            status: String(p["status"] ?? ""),
            books,
          };
        });

      if (mountedRef.current) setList(mapped);
    } catch (err) {
      if (mountedRef.current) setError(formatApiError(err));
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void load();
    return () => {
      mountedRef.current = false;
    };
  }, [load]);

  const handleReturn = async (borrowingId: number, books: BorrowingBook[]) => {
    if (!confirm("Mark all books in this borrowing as returned (condition = good)?")) return;
    setActionLoading(borrowingId);
    setError(null);

    // Validate book_copy_ids before sending
    const payloadBooks = books
      .map((b) => ({ book_copy_id: Number(b.book_copy_id), returned_condition: "good" }))
      .filter((x) => Number(x.book_copy_id) > 0);

    if (payloadBooks.length === 0) {
      const msg = "No valid book_copy IDs found for this borrowing; cannot return.";
      alert(msg);
      setError(msg);
      setActionLoading(null);
      return;
    }

    try {
      // log for debugging if needed (inspect Network payload)
      console.log("Returning borrowing payload:", borrowingId, payloadBooks);

      await borrowingService.returnBorrowing(borrowingId, payloadBooks);
      await load();
    } catch (e) {
      const msg = formatApiError(e);
      alert(msg);
      if (mountedRef.current) setError(msg);
    } finally {
      if (mountedRef.current) setActionLoading(null);
    }
  };

  return (
    <div className="space-y-6 pb-28">
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm uppercase tracking-wide text-gray-500">History</p>
            <h1 className="text-2xl font-semibold text-gray-900">Borrowings</h1>
            <p className="text-sm text-gray-600 mt-1">Your past and active borrowings.</p>
          </div>

          <div className="text-right">
            <button onClick={() => router.push("/borrow")} className="text-sm text-[var(--main-theme)]">
              New borrow
            </button>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        {loading && (
          <div className="rounded-xl bg-white border border-gray-100 p-4 shadow-sm text-sm text-gray-500">
            Loading borrowings...
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-white border border-gray-100 p-4 shadow-sm text-sm text-red-600">
            {error}
          </div>
        )}

        {!loading && !error && list.length === 0 && (
          <div className="rounded-xl bg-white border border-gray-100 p-4 shadow-sm text-sm text-gray-500">
            No borrowings found.
          </div>
        )}

        {!loading &&
          list.map((b) => (
            <div key={b.id} className="rounded-xl bg-white border border-gray-100 p-4 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-3">
                    <h3 className="text-sm font-semibold text-gray-900 truncate">{`#${b.id} — ${b.user_name}`}</h3>
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full ${
                        b.status === "borrowed" ? "bg-yellow-100 text-yellow-800" : "bg-green-100 text-green-800"
                      }`}
                    >
                      {b.status}
                    </span>
                  </div>

                  <div className="mt-2 text-[13px] text-gray-600">
                    <div>
                      Borrowed: <span className="font-medium">{b.borrowed_at ?? "—"}</span>
                    </div>
                    <div>
                      Due: <span className="font-medium">{b.due ?? "—"}</span>
                    </div>
                    {b.returned_at && (
                      <div>
                        Returned: <span className="font-medium">{b.returned_at}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 space-y-2">
                    {b.books.map((bk, i) => (
                      <div key={i} className="flex items-center justify-between">
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-gray-900 truncate">{bk.book_title}</div>
                          <div className="text-[11px] text-gray-500">Copy: {bk.copy_code}</div>
                        </div>
                        {bk.returned_condition ? (
                          <div className="text-[11px] text-gray-500">{bk.returned_condition}</div>
                        ) : (
                          <div className="text-[11px] text-gray-500">—</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {b.status === "borrowed" && (
                  <button
                    onClick={() => handleReturn(b.id, b.books)}
                    disabled={actionLoading === b.id}
                    className="text-xs px-3 py-1 rounded-full bg-[var(--main-theme)] text-white"
                  >
                    {actionLoading === b.id ? "Returning..." : "Return"}
                  </button>
                )}
              </div>
            </div>
          ))}
      </section>
    </div>
  );
}