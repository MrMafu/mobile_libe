import api from "@/src/api/axios";

export interface BorrowBookItem {
  book_id: number;
  book_copy_id: number | string;
}

export interface CreateBorrowingParams {
  due: string; // ISO date
  books: BorrowBookItem[];
}

export interface BookCopy {
  id: number;
  copy_code: string;
  condition: string;
  status: "available" | "borrowed" | "lost" | string;
  book?: { id: number; title: string; author?: string } | null;
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null;

export const borrowingService = {
  async getBookCopies(): Promise<BookCopy[]> {
    const resp = await api.get("/bookcopies");
    const payload = (() => {
      if (Array.isArray(resp)) return resp;
      if (isRecord(resp)) {
        const d = resp["data"];
        if (Array.isArray(d)) return d;
      }
      return [];
    })();

    return payload
      .filter(isRecord)
      .map((p) => {
        const bookRaw = p["book"];
        const book =
          isRecord(bookRaw)
            ? {
                id: Number(bookRaw["id"] ?? -1),
                title: String(bookRaw["title"] ?? ""),
                author:
                  bookRaw["author"] !== undefined ? String(bookRaw["author"]) : undefined,
              }
            : undefined;

        return {
          id: Number(p["id"] ?? -1),
          copy_code: String(p["copy_code"] ?? ""),
          condition: String(p["condition"] ?? ""),
          status: String(p["status"] ?? "") as BookCopy["status"],
          book: book ?? undefined,
        } as BookCopy;
      })
      .filter(Boolean);
  },

  async createBorrowing(payload: CreateBorrowingParams): Promise<unknown> {
    const normalized = {
      due: payload.due,
      books: payload.books.map((b) => ({
        book_id: Number(b.book_id),
        book_copy_id: String(b.book_copy_id),
      })),
    };

    const resp = await api.post("/borrowings", normalized);
    if (isRecord(resp)) return resp["data"] ?? resp;
    return resp;
  },

  async returnBorrowing(borrowingId: number, books: { book_copy_id: string | number; returned_condition: string }[]) {
    const payload = { books: books.map((b) => ({ book_copy_id: Number(b.book_copy_id), returned_condition: b.returned_condition })) };
    const resp = await api.post(`/borrowings/${borrowingId}/return`, payload);
    if (isRecord(resp)) return resp["data"] ?? resp;
    return resp;
  },
};