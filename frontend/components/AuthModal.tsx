"use client";
import { useState } from "react";
import { createDummyUser, saveUser, DummyUser } from "@/lib/auth";

export default function AuthModal({
  onLogin,
}: {
  onLogin: (user: DummyUser) => void;
}) {
  const [username, setUsername] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;
    const user = createDummyUser(username.trim());
    saveUser(user);
    onLogin(user);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0D12]/90 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="w-[340px] rounded-lg border border-[#1E2330] bg-[#12151C] p-6 shadow-2xl"
      >
        <div className="mb-1 font-[Space_Grotesk] text-lg font-semibold text-[#E4E7EC]">
          Claim your name
        </div>
        <p className="mb-4 text-sm text-[#6B7280]">
          Pick a name — you'll get a unique color on the board.
        </p>
        <input
          autoFocus
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="e.g. ankit_c"
          maxLength={16}
          className="mb-4 w-full rounded-md border border-[#1E2330] bg-[#0B0D12] px-3 py-2 font-mono text-sm text-[#E4E7EC] outline-none focus:border-[#7C5CFC]"
        />
        <button
          type="submit"
          className="w-full rounded-md bg-[#7C5CFC] py-2 text-sm font-medium text-white transition hover:bg-[#6a4aeb]"
        >
          Enter board
        </button>
      </form>
    </div>
  );
}
