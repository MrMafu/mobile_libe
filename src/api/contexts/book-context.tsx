"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import api from "@/src/api/axios";

export interface Topic {
  id: number;
  name: string;
}

export interface SubTopic {
  id: number;
  name: string;
  topic?: Topic | null;
}

export interface Book {
  id: number;
  isbn: string;
  cover: string | null;
  cover_url?: string | null;
  title: string;
  language: string;
  num_of_pages: number;
  author: string;
  publisher: string;
  publication_date: string | null;
  sub_topic?: SubTopic | null;
}

interface BookContextType {
  books: Book[];
  loading: boolean;
  fetchBooks: () => Promise<void>;
}

const BookContext = createContext<BookContextType | undefined>(undefined);

export const BookProvider = ({ children }: { children: React.ReactNode }) => {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchBooks = async () => {
    try {
      setLoading(true);

      // Because of the axios interceptor, `api.get` resolves to `response.data`
      // We expect Laravel ApiResponse: { data: Book[] } or plain Book[]
      const resp = await api.get("/books");

      // Narrow the possible shapes explicitly
      const list: Book[] = Array.isArray(resp)
        ? resp
        : (resp as { data?: Book[] }).data ?? [];

      setBooks(
        list.map((item) => ({
          id: item.id,
          isbn: item.isbn,
          cover: item.cover ?? null,
          cover_url: item.cover_url ?? null,
          title: item.title,
          language: item.language,
          num_of_pages: item.num_of_pages ?? 0,
          author: item.author,
          publisher: item.publisher,
          publication_date: item.publication_date ?? null,
          sub_topic: item.sub_topic ?? null,
        }))
      );
    } catch (err) {
      console.error("Failed to fetch books:", err);
      setBooks([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBooks();
  }, []);

  return (
    <BookContext.Provider value={{ books, loading, fetchBooks }}>
      {children}
    </BookContext.Provider>
  );
};

export const useBooks = () => {
  const ctx = useContext(BookContext);
  if (!ctx) throw new Error("useBooks must be used inside BookProvider");
  return ctx;
};