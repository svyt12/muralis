"use client";

import Link from "next/link";
import { useState } from "react";
import { Share2, Lock, Globe, Check } from "lucide-react";
import toast from "react-hot-toast";
import { getSupabaseClient } from "@/lib/supabase";
import type { Board } from "@/lib/types";

interface BoardHeaderProps {
  board: Board;
  isCreator: boolean;
  onModeChange?: (mode: "open" | "view_only") => void;
}

export default function BoardHeader({
  board,
  isCreator,
  onModeChange,
}: BoardHeaderProps) {
  const [mode, setMode] = useState(board.mode);
  const [toggling, setToggling] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Link copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy link.");
    }
  }

  async function handleModeToggle() {
    if (!isCreator || toggling) return;
    setToggling(true);
    const newMode: "open" | "view_only" = mode === "open" ? "view_only" : "open";
    setMode(newMode);
    onModeChange?.(newMode);

    try {
      const supabase = getSupabaseClient();
      await supabase
        .from("boards")
        .update({ mode: newMode })
        .eq("id", board.id);
      toast.success(
        newMode === "open"
          ? "Board is now open for collaboration"
          : "Board is now view-only"
      );
    } catch (err) {
      console.error("Failed to update mode:", err);
      setMode(mode); // revert
    } finally {
      setToggling(false);
    }
  }

  return (
    <header
      className="sticky top-0 z-30 w-full"
      style={{
        background: "rgba(249,249,251,0.92)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        borderBottom: "1px solid #EAEAEF",
      }}
    >
      <div className="max-w-5xl mx-auto px-6 py-3 flex items-center justify-between gap-4">
        {/* Left: Muralis wordmark */}
        <Link
          href="/"
          className="font-serif text-xl shrink-0 transition-opacity hover:opacity-70"
          style={{ color: "#18181B", letterSpacing: "-0.01em" }}
          aria-label="Back to Muralis home"
        >
          Muralis
        </Link>

        {/* Center: Board title + subtitle */}
        <div className="flex-1 min-w-0 text-center hidden sm:block">
          <h1
            className="font-serif text-lg truncate"
            style={{ color: "#18181B", letterSpacing: "-0.01em" }}
          >
            {board.title}
          </h1>
          {board.subtitle && (
            <p
              className="font-sans text-xs truncate"
              style={{ color: "#A1A1AA" }}
            >
              {board.subtitle}
            </p>
          )}
        </div>

        {/* Right: actions */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Mode toggle (creator only) */}
          {isCreator && (
            <button
              type="button"
              onClick={handleModeToggle}
              disabled={toggling}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-sans font-medium transition-all"
              style={{
                background: mode === "open" ? "#E4F5EC" : "#FDECE4",
                color: mode === "open" ? "#166534" : "#9A3412",
                border: `1px solid ${mode === "open" ? "#BBF7D0" : "#FED7AA"}`,
                cursor: toggling ? "wait" : "pointer",
              }}
              title={
                mode === "open"
                  ? "Currently open — click to make view-only"
                  : "Currently view-only — click to open"
              }
            >
              {mode === "open" ? (
                <>
                  <Globe size={12} />
                  Open
                </>
              ) : (
                <>
                  <Lock size={12} />
                  View Only
                </>
              )}
            </button>
          )}

          {/* Share button */}
          <button
            type="button"
            onClick={handleShare}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-sans font-medium transition-all"
            style={{
              background: copied ? "#E4F5EC" : "#18181B",
              color: copied ? "#166534" : "#FFFFFF",
              border: `1px solid ${copied ? "#BBF7D0" : "#18181B"}`,
            }}
            aria-label="Copy board link"
          >
            {copied ? <Check size={12} /> : <Share2 size={12} />}
            {copied ? "Copied!" : "Share"}
          </button>
        </div>
      </div>
    </header>
  );
}
