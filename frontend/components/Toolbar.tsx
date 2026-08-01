"use client";
import { DummyUser } from "@/lib/auth";

export default function Toolbar({
  user,
  onlineCount,
  onZoomIn,
  onZoomOut,
  onReset,
}: {
  user: DummyUser;
  onlineCount: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
}) {
  return (
    <div className="flex h-14 shrink-0 items-center justify-between border-b border-[#1E2330] bg-[#12151C]/90 px-4 backdrop-blur-sm">
      <div className="flex items-center gap-2">
        <div className="h-2.5 w-2.5 rounded-full bg-[#7C5CFC]" />
        <span className="font-[Space_Grotesk] text-sm font-semibold text-[#E4E7EC]">
          gridboard
        </span>
      </div>

      <div className="flex items-center gap-3">
        <span className="flex items-center gap-1.5 rounded-full border border-[#1E2330] px-3 py-1 text-xs text-[#6B7280]">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          {onlineCount} online
        </span>

        <div className="flex items-center gap-1 rounded-md border border-[#1E2330] bg-[#0B0D12] p-1">
          <button
            onClick={onZoomOut}
            className="h-6 w-6 rounded text-[#E4E7EC] hover:bg-[#1E2330]"
          >
            −
          </button>
          <button
            onClick={onReset}
            className="px-2 text-xs text-[#6B7280] hover:text-[#E4E7EC]"
          >
            reset
          </button>
          <button
            onClick={onZoomIn}
            className="h-6 w-6 rounded text-[#E4E7EC] hover:bg-[#1E2330]"
          >
            +
          </button>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-[#1E2330] px-3 py-1">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: user.color }}
          />
          <span className="font-mono text-xs text-[#E4E7EC]">
            {user.username}
          </span>
        </div>
      </div>
    </div>
  );
}
