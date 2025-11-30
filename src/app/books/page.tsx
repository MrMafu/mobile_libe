"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Book, useBooks } from "@/src/api/contexts/book-context";

type TopicOption = { id: number; name: string; subtopics: { id: number; name: string }[] };

export default function BooksPage() {
  const { books, loading, fetchBooks } = useBooks();
  const [search, setSearch] = useState("");
  const [selectedTopicId, setSelectedTopicId] = useState<number | null>(null);
  const [selectedSubTopicId, setSelectedSubTopicId] = useState<number | null>(null);

  // derive topics/subtopics from books (no extra API call)
  const topics = useMemo<TopicOption[]>(() => {
    const map = new Map<number, { id: number; name: string; subMap: Map<number, string> }>();

    books.forEach((b) => {
      const st = b.sub_topic;
      if (!st) return;
      const topic = st.topic;
      if (topic && typeof topic.id === "number") {
        const entry = map.get(topic.id) ?? { id: topic.id, name: topic.name, subMap: new Map<number, string>() };
        entry.subMap.set(st.id, st.name);
        map.set(topic.id, entry);
      } else {
        // group subtopics without a parent topic under pseudo-topic id -1
        const entry = map.get(-1) ?? { id: -1, name: "Other", subMap: new Map<number, string>() };
        entry.subMap.set(st.id, st.name);
        map.set(-1, entry);
      }
    });

    return Array.from(map.values()).map((v) => ({
      id: v.id,
      name: v.name,
      subtopics: Array.from(v.subMap.entries()).map(([id, name]) => ({ id, name })),
    }));
  }, [books]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return books.filter((b) => {
      // search
      if (q) {
        const matchesSearch =
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.isbn.toLowerCase().includes(q);
        if (!matchesSearch) return false;
      }

      // topic/subtopic filter
      if (selectedSubTopicId != null) {
        return b.sub_topic?.id === selectedSubTopicId;
      }

      if (selectedTopicId != null) {
        // pseudo-topic id -1 means subtopics without topic
        if (selectedTopicId === -1) {
          return !!b.sub_topic && !b.sub_topic?.topic;
        }
        return b.sub_topic?.topic?.id === selectedTopicId;
      }

      return true;
    });
  }, [books, search, selectedTopicId, selectedSubTopicId]);

  const getCoverUrl = (book: Book) => {
    const url = book.cover_url ?? book.cover ?? "";
    if (!url) return "";
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    return `http://127.0.0.1:8000/${url.replace(/^\/+/, "")}`;
  };

  const clearFilters = () => {
    setSelectedTopicId(null);
    setSelectedSubTopicId(null);
    setSearch("");
  };

  const hasFilters = Boolean(search.trim() !== "" || selectedTopicId !== null || selectedSubTopicId !== null);

  return (
    <div className="space-y-4">
      {/* Header + search */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-gray-900">Books</h1>
          <div className="flex items-center gap-3">
            <button onClick={fetchBooks} className="text-xs text-[var(--main-theme)] hover:underline">
              Refresh
            </button>
            {hasFilters && (
              <button
                onClick={clearFilters}
                className="text-xs text-gray-500 border border-gray-200 px-2 py-1 rounded-md"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by title, author, or ISBN"
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-4 focus:ring-[var(--main-theme)]/20 focus:border-[var(--main-theme)]"
        />
      </section>

      {/* Topics selector */}
      <section>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-medium text-gray-700">Topics</h2>
          <p className="text-xs text-gray-500">{topics.length} topics</p>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2">
          <button
            onClick={() => {
              setSelectedTopicId(null);
              setSelectedSubTopicId(null);
            }}
            className={`whitespace-nowrap px-3 py-1 rounded-full text-xs ${
              selectedTopicId === null ? "bg-[var(--main-theme)] text-white" : "bg-white text-gray-700 border border-gray-300"
            }`}
          >
            All
          </button>

          {topics.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setSelectedTopicId(t.id);
                setSelectedSubTopicId(null);
              }}
              className={`whitespace-nowrap px-3 py-1 rounded-full text-xs ${
                selectedTopicId === t.id ? "bg-[var(--main-theme)] text-white" : "bg-white text-gray-700 border border-gray-300"
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>

        {/* Subtopics (if topic selected) */}
        {selectedTopicId != null && (
          <div className="mt-2">
            <div className="flex gap-2 overflow-x-auto pb-2">
              <button
                onClick={() => setSelectedSubTopicId(null)}
                className={`whitespace-nowrap px-3 py-1 rounded-full text-xs ${
                  selectedSubTopicId == null ? "bg-[var(--main-theme)] text-white" : "bg-white text-gray-700 border border-gray-300"
                }`}
              >
                All subtopics
              </button>

              {(topics.find((t) => t.id === selectedTopicId)?.subtopics ?? []).map((st) => (
                <button
                  key={st.id}
                  onClick={() => setSelectedSubTopicId(st.id)}
                  className={`whitespace-nowrap px-3 py-1 rounded-full text-xs ${
                    selectedSubTopicId === st.id ? "bg-[var(--main-theme)] text-white" : "bg-white text-gray-700 border border-gray-300"
                  }`}
                >
                  {st.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Loading state */}
      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse flex gap-3 rounded-xl bg-white border border-gray-100 p-3">
              <div className="h-20 w-16 rounded-md bg-gray-200" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-3/4 bg-gray-200 rounded" />
                <div className="h-3 w-1/2 bg-gray-200 rounded" />
                <div className="h-3 w-2/3 bg-gray-200 rounded" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && filtered.length === 0 && (
        <p className="text-sm text-gray-500 text-center pt-4">No books found.</p>
      )}

      {/* List */}
      {!loading && filtered.length > 0 && (
        <ul className="space-y-3">
          {filtered.map((book) => {
            const topicName = book.sub_topic?.topic?.name ?? book.sub_topic?.name ?? null;

            return (
              <li key={book.id}>
                <Link
                  href={`/books/${book.id}`}
                  className="flex gap-3 rounded-xl bg-white border border-gray-100 p-3 block shadow-sm"
                >
                  <div className="h-20 w-16 flex-shrink-0 rounded-md bg-gray-100 overflow-hidden">
                    {book.cover_url || book.cover ? (
                      <Image
                        src={getCoverUrl(book)}
                        alt={book.title}
                        width={64}
                        height={80}
                        className="h-full w-full object-cover"
                        unoptimized
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-[10px] text-gray-400">No cover</div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <h2 className="text-sm font-semibold text-gray-900 line-clamp-2">{book.title}</h2>
                    <p className="text-xs text-gray-600 line-clamp-1">{book.author}</p>
                    {topicName && <p className="text-[11px] text-gray-500 line-clamp-1">{topicName}</p>}
                    <p className="text-[11px] text-gray-400">ISBN {book.isbn}</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}