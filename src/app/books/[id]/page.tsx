"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import api from "@/src/api/axios";
import type { Book } from "@/src/api/contexts/book-context";

// helpers moved to module scope so useEffect doesn't need them as deps
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const asString = (v: unknown) => (typeof v === "string" ? v : "");
const asNumber = (v: unknown) =>
  typeof v === "number" ? v : typeof v === "string" && v !== "" && !Number.isNaN(Number(v)) ? Number(v) : 0;

const extractPayload = (resp: unknown): Record<string, unknown> | null => {
  if (!isRecord(resp)) return null;
  if ("data" in resp) {
    const d = resp["data"];
    if (Array.isArray(d)) return d[0] ?? null;
    if (isRecord(d)) return d;
    return null;
  }
  return resp;
};

const formatError = (err: unknown): string => {
  try {
    if (!err) return "Unknown error";
    if (err instanceof Error) return err.message || "Error";
    if (isRecord(err)) {
      const maybeResponse = err["response"];
      if (isRecord(maybeResponse)) {
        const data = maybeResponse["data"];
        if (typeof data === "string") return data;
        if (isRecord(data)) {
          if (typeof data["message"] === "string") return data["message"];
          if (typeof data["error"] === "string") return data["error"];
          try {
            return JSON.stringify(data);
          } catch {
            // fallthrough
          }
        }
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

export default function BookDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id;
  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let mounted = true;

    const fetchBook = async () => {
      setLoading(true);
      setError(null);

      try {
        const resp = await api.get(`/books/${id}`);
        const payload = extractPayload(resp);
        if (!payload) throw new Error("Unexpected API response");

        const mapped: Book = {
          id: asNumber(payload["id"]),
          isbn: asString(payload["isbn"]),
          cover: asString(payload["cover"]) || null,
          cover_url: asString(payload["cover_url"]) || null,
          title: asString(payload["title"]),
          language: asString(payload["language"]),
          num_of_pages: asNumber(payload["num_of_pages"]),
          author: asString(payload["author"] ?? payload["writer"]) || "",
          publisher: asString(payload["publisher"]) || "",
          publication_date: asString(payload["publication_date"]) || null,
          sub_topic: null,
        };

        const st = payload["sub_topic"];
        if (isRecord(st)) {
          const topicRaw = st["topic"];
          const topic = isRecord(topicRaw)
            ? { id: asNumber(topicRaw["id"]), name: asString(topicRaw["name"]) }
            : undefined;

          mapped.sub_topic = {
            id: asNumber(st["id"]),
            name: asString(st["name"]),
            topic: topic ? topic : null,
          };
        }

        if (mounted) setBook(mapped);
      } catch (err) {
        if (mounted) setError(formatError(err));
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchBook();
    return () => {
      mounted = false;
    };
  }, [id]);

  const getCoverUrl = (b: Book | null) => {
    if (!b) return "";
    const url = b.cover_url ?? b.cover ?? "";
    if (!url) return "";
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    return `http://127.0.0.1:8000/${url.replace(/^\/+/, "")}`;
  };

  // UI: follow home / books styling (rounded cards, spacing, actions)
  return (
    <div className="space-y-4">
      {/* Header */}
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <button
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 text-sm text-[var(--main-theme)]"
          >
            ← Back
          </button>

          <div className="text-center">
            <p className="text-sm uppercase tracking-wide text-gray-500">Library</p>
            <h1 className="text-2xl font-semibold text-gray-900">Book details</h1>
          </div>

          <div style={{ width: 56 }} /> {/* placeholder for symmetry */}
        </div>
      </section>

      {/* Content card */}
      <section className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
        {loading && (
          <div className="min-h-[40vh] flex items-center justify-center">
            <div className="animate-pulse text-gray-500">Loading book...</div>
          </div>
        )}

        {!loading && error && (
          <div className="min-h-[40vh] flex flex-col items-center justify-center space-y-3">
            <p className="text-sm text-red-500">{error}</p>
            <button onClick={() => router.push("/books")} className="text-xs px-3 py-1 rounded-md border">
              Back to list
            </button>
          </div>
        )}

        {!loading && !error && !book && (
          <div className="min-h-[40vh] flex flex-col items-center justify-center space-y-3">
            <p className="text-sm text-gray-500">Book not found.</p>
            <button onClick={() => router.push("/books")} className="text-xs px-3 py-1 rounded-md border">
              Back to list
            </button>
          </div>
        )}

        {!loading && book && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="md:col-span-1 flex items-start">
              <div className="w-36 h-48 rounded-md bg-gray-100 overflow-hidden border">
                {book.cover_url || book.cover ? (
                  <Image
                    src={getCoverUrl(book)}
                    alt={book.title}
                    width={288}
                    height={384}
                    className="object-cover w-full h-full"
                    unoptimized
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">No cover</div>
                )}
              </div>
            </div>

            <div className="md:col-span-2 space-y-4 min-w-0">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 line-clamp-2">{book.title}</h2>
                <p className="text-sm text-gray-600 mt-1">{book.author || "Unknown author"}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs text-gray-700">
                <div className="flex flex-col">
                  <span className="text-gray-500">ISBN</span>
                  <span className="font-medium">{book.isbn || "—"}</span>
                </div>

                <div className="flex flex-col">
                  <span className="text-gray-500">Pages</span>
                  <span className="font-medium">{book.num_of_pages}</span>
                </div>

                <div className="flex flex-col">
                  <span className="text-gray-500">Publisher</span>
                  <span className="font-medium">{book.publisher || "—"}</span>
                </div>

                <div className="flex flex-col">
                  <span className="text-gray-500">Language</span>
                  <span className="font-medium">{book.language || "—"}</span>
                </div>

                <div className="flex flex-col col-span-2">
                  <span className="text-gray-500">Publication date</span>
                  <span className="font-medium">{book.publication_date ?? "—"}</span>
                </div>

                <div className="flex flex-col col-span-2">
                  <span className="text-gray-500">Topic / Subtopic</span>
                  <span className="font-medium">{book.sub_topic?.topic?.name ?? book.sub_topic?.name ?? "—"}</span>
                </div>
              </div>

              {/* Bottom-right aligned single Borrow button */}
              <div className="flex justify-end mt-2">
                <button
                  onClick={() => {
                    alert("Borrow action not implemented yet");
                  }}
                  className="px-4 py-2 rounded-full bg-[var(--main-theme)] text-white text-sm font-medium"
                >
                  Borrow
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* About / Notes */}
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm text-sm text-gray-700">
        <h3 className="text-sm font-semibold mb-2">About</h3>
        <p className="text-xs text-gray-600">
          No description available.
        </p>
      </section>
    </div>
  );
}