"use client";

import Link from "next/link";
import { useState } from "react";
import { Share2, Lock, Globe, Check, Pencil } from "lucide-react";
import toast from "react-hot-toast";
import Modal from "@/components/ui/Modal";
import { getSupabaseClient } from "@/lib/supabase";
import type { Board } from "@/lib/types";

interface BoardHeaderProps {
  board: Board;
  boardTitle?: string;
  isCreator: boolean;
  onModeChange?: (mode: "open" | "view_only") => void;
  onTitleChange?: (title: string) => void;
}

export default function BoardHeader({
  board,
  boardTitle,
  isCreator,
  onModeChange,
  onTitleChange,
}: BoardHeaderProps) {
  const [mode, setMode] = useState(board.mode);
  const [toggling, setToggling] = useState(false);
  const [copied, setCopied] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [titleDraft, setTitleDraft] = useState(boardTitle ?? board.title);
  const [savingTitle, setSavingTitle] = useState(false);

  const displayTitle = boardTitle ?? board.title;

  function openRenameModal() {
    if (!isCreator) return;
    setTitleDraft(displayTitle);
    setRenameOpen(true);
  }

  async function handleRenameSubmit() {
    if (!isCreator || savingTitle) return;
    const trimmed = titleDraft.trim() || "Untitled Board";
    if (trimmed === displayTitle) {
      setRenameOpen(false);
      return;
    }

    setSavingTitle(true);
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from("boards")
        .update({ title: trimmed })
        .eq("id", board.id)
        .select("id");

      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error("Board rename was not persisted");
      }

      onTitleChange?.(trimmed);
      setRenameOpen(false);
      toast.success("Board renamed");
    } catch (err) {
      console.error("Failed to rename board:", err);
      toast.error("Could not rename board");
    } finally {
      setSavingTitle(false);
    }
  }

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
    <>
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
          <div className="inline-flex items-center justify-center gap-1.5 max-w-full">
            <h1
              onClick={openRenameModal}
              className={`font-serif text-lg truncate ${
                isCreator ? "cursor-pointer hover:opacity-75 transition-opacity" : ""
              }`}
              style={{ color: "#18181B", letterSpacing: "-0.01em" }}
              title={isCreator ? "Click to rename board" : undefined}
            >
              {displayTitle}
            </h1>
            {isCreator && (
              <button
                type="button"
                onClick={openRenameModal}
                className="p-1 rounded-md text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors shrink-0"
                title="Rename board"
                aria-label="Rename board"
              >
                <Pencil size={13} />
              </button>
            )}
          </div>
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

      {/* Rename board modal */}
      <Modal
        open={renameOpen}
        onClose={() => {
          if (!savingTitle) setRenameOpen(false);
        }}
        title="Rename board"
        maxWidth={420}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleRenameSubmit();
          }}
        >
          <label
            className="block font-sans text-xs font-medium mb-1.5"
            style={{ color: "#71717A" }}
          >
            Board title
          </label>
          <input
            type="text"
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            placeholder="Untitled Board"
            autoFocus
            disabled={savingTitle}
            className="w-full px-3.5 py-2.5 rounded-xl font-sans text-sm outline-none transition-colors mb-5"
            style={{
              background: "#F9F9FB",
              border: "1px solid #EAEAEF",
              color: "#18181B",
            }}
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={savingTitle}
              onClick={() => setRenameOpen(false)}
              className="px-4 py-2 rounded-xl font-sans text-sm font-medium transition-colors"
              style={{
                background: "#F4F4F6",
                color: "#18181B",
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingTitle}
              className="px-4 py-2 rounded-xl font-sans text-sm font-semibold transition-colors"
              style={{
                background: "#18181B",
                color: "#FFFFFF",
                opacity: savingTitle ? 0.6 : 1,
              }}
            >
              {savingTitle ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
