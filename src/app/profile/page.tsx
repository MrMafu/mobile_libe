"use client";

import { useAuth } from "@/src/api/contexts/auth-context";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faUser,
  faIdBadge,
  faRightFromBracket,
} from "@fortawesome/free-solid-svg-icons";

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await logout();
      router.replace("/");
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <section className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-[var(--main-theme)]/10 flex items-center justify-center">
            <FontAwesomeIcon
              icon={faUser}
              className="h-6 w-6 text-[var(--main-theme)]"
            />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-gray-900">
              {user?.name ?? "User"}
            </h1>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="rounded-md border border-gray-300 px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100"
        >
          <FontAwesomeIcon icon={faRightFromBracket} className="mr-1" />
          Log out
        </button>
      </section>

      <section className="rounded-xl bg-white shadow-sm border border-gray-100 p-4 space-y-3 text-sm">
        <h2 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
          <FontAwesomeIcon icon={faIdBadge} />
          Account details
        </h2>
        <div className="space-y-2 text-gray-700">
          <div className="flex justify-between">
            <span className="text-xs text-gray-500">Name</span>
            <span className="font-medium">{user?.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-xs text-gray-500">Role</span>
            <span className="font-medium capitalize">{user?.role}</span>
          </div>
        </div>
      </section>

      <section className="rounded-xl bg-white shadow-sm border border-gray-100 p-4 space-y-2">
        <h3 className="text-sm font-semibold text-gray-800">
          About this account
        </h3>
        <p className="text-xs text-gray-600">
          This account is used to access LibE from your mobile device. If you
          need to change your details or reset your password, please contact
          the library administrator.
        </p>
      </section>
    </div>
  );
}