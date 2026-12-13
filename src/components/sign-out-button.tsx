"use client";

import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export function SignOutButton() {
  const router = useRouter();

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  return (
    <button
      onClick={signOut}
      className="rounded-md px-3 py-2 text-sm font-medium text-muted hover:bg-black/5 hover:text-ink"
    >
      Sign out
    </button>
  );
}
