"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import { socket } from "@/lib/socket";
import { getStoredUser, DummyUser } from "@/lib/auth";
import AuthModal from "@/components/AuthModal";
import Toolbar from "@/components/Toolbar";

type Block = {
  id: number;
  ownerId: string | null;
  ownerName: string | null;
  color: string | null;
};
const BLOCK_SIZE = 28;
export default function GridPage() {
  const [user, setUser] = useState<DummyUser | null>(null);
  const [config, setConfig] = useState<{
    totalBlocks: number;
    cols: number;
  } | null>(null);
  const [blocks, setBlocks] = useState<Block[]>([]);

  useEffect(() => {
    const stored = getStoredUser();
    if (stored) setUser(stored);

    fetch(`${process.env.NEXT_PUBLIC_SERVER_URL}/api/config`)
      .then((res) => res.json())
      .then((cfg) => {
        setConfig(cfg);
        setBlocks(
          Array.from({ length: cfg.totalBlocks }, (_, id) => ({
            id,
            ownerId: null,
            ownerName: null,
            color: null,
          })),
        );
      });
  }, []);
  const [onlineCount, setOnlineCount] = useState(0);
  const [claimedCount, setClaimedCount] = useState(0);
  const [recentlyCaptured, setRecentlyCaptured] = useState<Set<number>>(
    new Set(),
  );
  const [coords, setCoords] = useState({ x: 0, y: 0 });

  const [view, setView] = useState({ scale: 1, x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const lastPos = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!user) return;

    fetch(`${process.env.NEXT_PUBLIC_SERVER_URL}/api/blocks`)
      .then((res) => res.json())
      .then((data: Block[]) => {
        setBlocks((prev) => {
          const next = [...prev];
          data.forEach((b) => {
            next[b.id] = b;
          });
          return next;
        });
      });

    socket.on("block:update", ({ blockId, ownerId, ownerName, color }) => {
      setBlocks((prev) => {
        const next = [...prev];
        next[blockId] = { ...next[blockId], ownerId, ownerName, color };
        return next;
      });
      setRecentlyCaptured((prev) => new Set(prev).add(blockId));
      setTimeout(() => {
        setRecentlyCaptured((prev) => {
          const next = new Set(prev);
          next.delete(blockId);
          return next;
        });
      }, 500);
    });

    socket.on("presence:update", ({ count }) => setOnlineCount(count));

    return () => {
      socket.off("block:update");
      socket.off("presence:update");
    };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    setClaimedCount(blocks.filter((b) => b.ownerId === user.id).length);
  }, [blocks, user]);

  const handleClick = (blockId: number) => {
    console.log("clicked block", blockId, "user:", user);
    if (!user) return;
    socket.emit("claim-block", {
      blockId,
      userId: user.id,
      color: user.color,
      username: user.username,
    });
  };

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = -e.deltaY * 0.001;
    setView((v) => ({
      ...v,
      scale: Math.min(3, Math.max(0.4, v.scale + delta)),
    }));
  }, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    isDragging.current = true;
    lastPos.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (isDragging.current) {
      const dx = e.clientX - lastPos.current.x;
      const dy = e.clientY - lastPos.current.y;
      lastPos.current = { x: e.clientX, y: e.clientY };
      setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
    }

    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      const relX = (e.clientX - rect.left - view.x) / view.scale;
      const relY = (e.clientY - rect.top - view.y) / view.scale;
      setCoords({
        x: Math.floor(relX / BLOCK_SIZE),
        y: Math.floor(relY / BLOCK_SIZE),
      });
    }
  };

  const handlePointerUp = () => {
    isDragging.current = false;
  };

  const resetView = () => setView({ scale: 1, x: 0, y: 0 });
  const zoomIn = () =>
    setView((v) => ({ ...v, scale: Math.min(3, v.scale + 0.2) }));
  const zoomOut = () =>
    setView((v) => ({ ...v, scale: Math.max(0.4, v.scale - 0.2) }));

  if (!user) return <AuthModal onLogin={setUser} />;
  if (!config || blocks.length === 0)
    return <div className="h-screen w-screen bg-[#0B0D12]" />;
  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0B0D12]">
      <Toolbar
        user={user}
        onlineCount={onlineCount}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onReset={resetView}
      />

      <div
        ref={containerRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="flex-1 cursor-grab overflow-hidden active:cursor-grabbing"
        style={{
          backgroundImage:
            "radial-gradient(circle, #1E2330 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      >
        <div
          className="origin-top-left"
          style={{
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
            width: config.cols * BLOCK_SIZE,
            display: "grid",
            gridTemplateColumns: `repeat(${config.cols}, ${BLOCK_SIZE}px)`,
          }}
        >
          {blocks.map((block) => {
            const isMine = block.ownerId === user.id;
            const justCaptured = recentlyCaptured.has(block.id);
            return (
              <div
                key={block.id}
                onClick={() => handleClick(block.id)}
                className="group relative cursor-pointer border border-[#1E2330] transition-all duration-150 hover:brightness-125"
                style={{
                  width: BLOCK_SIZE,
                  height: BLOCK_SIZE,
                  backgroundColor: block.color || "#12151C",
                  boxShadow: justCaptured
                    ? `0 0 0 2px ${block.color}, 0 0 12px 2px ${block.color}`
                    : isMine
                      ? `inset 0 0 0 2px ${user.color}`
                      : "none",
                }}
              >
                {block.ownerName && (
                  <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-[#1E2330] px-2 py-0.5 font-mono text-[10px] text-[#E4E7EC] opacity-0 shadow-md transition-opacity duration-100 group-hover:opacity-100 z-10">
                    {block.ownerName}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex h-8 items-center justify-between border-t border-[#1E2330] bg-[#12151C]/90 px-4 font-mono text-[11px] text-[#6B7280] backdrop-blur-sm">
        <span>
          x: {coords.x}, y: {coords.y}
        </span>
        <span>zoom: {Math.round(view.scale * 100)}%</span>
        <span>your claims: {claimedCount}</span>
      </div>
    </div>
  );
}
