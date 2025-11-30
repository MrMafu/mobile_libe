"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  faHouse,
  faBook,
  faCartShopping,
  faClockRotateLeft,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

const NAV_ITEMS = [
  { href: "/home", label: "Home", icon: faHouse },
  { href: "/books", label: "Books", icon: faBook },
  { href: "/borrow", label: "Borrow", icon: faCartShopping },
  { href: "/borrowings-history", label: "History", icon: faClockRotateLeft },
  { href: "/profile", label: "Profile", icon: faUser },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 border-t border-gray-200 bg-white/95 backdrop-blur-md z-20">
      <div className="mx-auto max-w-md flex justify-between px-4 py-2">
        {NAV_ITEMS.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + "/");

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center text-xs ${
                isActive
                  ? "text-[var(--main-theme)]"
                  : "text-gray-400 hover:text-gray-600"
              }`}
            >
              <FontAwesomeIcon
                icon={item.icon}
                className={`mb-1 h-5 w-5 ${
                  isActive
                    ? "text-[var(--main-theme)]"
                    : "text-gray-400"
                }`}
              />
              <span className="font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}