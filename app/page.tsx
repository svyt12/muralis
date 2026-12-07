"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { getSupabaseClient } from "@/lib/supabase";
import { generateSlug, saveCreatorToken, saveRecentBoard, getRecentBoards, type RecentBoard } from "@/lib/utils";
import { Loader2, ArrowRight, LayoutDashboard } from "lucide-react";

export default function HomePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [boardTitle, setBoardTitle] = useState("");
  const [error, setError] = useState("");
  const [recentBoards, setRecentBoards] = useState<RecentBoard[]>([]);

  useEffect(() => {
    setRecentBoards(getRecentBoards());
  }, []);

  async function handleCreate() {
    if (loading) return;
    setLoading(true);
    setError("");

    try {
      const supabase = getSupabaseClient();
      const title = boardTitle.trim() || "Untitled Board";
      const slug = generateSlug(title);

      const { data, error: dbError } = await supabase
        .from("boards")
        .insert({ slug, title })
        .select("id, slug")
        .single();

      if (dbError) throw dbError;
      if (!data) throw new Error("Board creation failed");

      saveCreatorToken(data.id);
      saveRecentBoard({ id: data.id, slug: data.slug, title });
      router.push(`/board/${data.slug}`);
    } catch (err) {
      console.error(err);
      setError("Could not create board. Please check your Supabase credentials.");
      setLoading(false);
    }
  }

  const features = [
    { emoji: "🎨", text: "Pastel card colors" },
    { emoji: "⚡", text: "Real-time sync" },
    { emoji: "🏆", text: "Interaction leaderboard" },
    { emoji: "🤝", text: "No account needed" },
  ];

  return (
    <main className="min-h-screen flex flex-col" style={{ background: "#F9F9FB" }}>
      {/* Hero */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center">
        {/* Wordmark */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          <h1
            className="font-serif text-7xl md:text-8xl tracking-tight mb-4"
            style={{ color: "#18181B" }}
          >
            Muralis
          </h1>
        </motion.div>

        {/* Tagline */}
        <motion.p
          className="font-serif text-2xl md:text-3xl mb-3"
          style={{ color: "#18181B" }}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" }}
        >
          Soft, simple, real-time boards for everyone.
        </motion.p>

        {/* Subtext */}
        <motion.p
          className="font-sans text-base mb-10 max-w-md"
          style={{ color: "#71717A" }}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
        >
          Clean, collaborative pastel boards built for effortless sharing.
        </motion.p>

        {/* Create board form */}
        <motion.div
          className="w-full max-w-sm mb-6"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3, ease: "easeOut" }}
        >
          <input
            type="text"
            placeholder="Board title (optional)"
            value={boardTitle}
            onChange={(e) => setBoardTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCreate()}
            className="w-full px-4 py-3 rounded-xl border text-sm font-sans mb-3 outline-none transition-shadow"
            style={{
              background: "#FFFFFF",
              borderColor: "#EAEAEF",
              color: "#18181B",
            }}
            onFocus={(e) => (e.currentTarget.style.boxShadow = "0 0 0 3px rgba(124,110,240,0.15)")}
            onBlur={(e) => (e.currentTarget.style.boxShadow = "none")}
            disabled={loading}
          />

          <button
            onClick={handleCreate}
            disabled={loading}
            className="w-full py-3 rounded-xl font-sans font-semibold text-sm transition-all"
            style={{
              background: loading ? "#A1A1AA" : "#18181B",
              color: "#FFFFFF",
              cursor: loading ? "not-allowed" : "pointer",
            }}
            onMouseEnter={(e) => {
              if (!loading) e.currentTarget.style.background = "#2D2D30";
            }}
            onMouseLeave={(e) => {
              if (!loading) e.currentTarget.style.background = "#18181B";
            }}
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 className="animate-spin" size={16} />
                Creating...
              </span>
            ) : (
              "Create a Board →"
            )}
          </button>

          {error && (
            <p className="mt-3 text-sm text-center" style={{ color: "#EF4444" }}>
              {error}
            </p>
          )}
        </motion.div>

        {/* Recent Boards Section (for returning visitors without accounts) */}
        {recentBoards.length > 0 && (
          <motion.div
            className="w-full max-w-md mt-4 mb-6 text-left"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
          >
            <div className="flex items-center gap-1.5 px-2 mb-2.5">
              <LayoutDashboard size={14} className="text-zinc-400" />
              <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Your Recent Boards
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {recentBoards.map((b) => (
                <Link
                  key={b.slug}
                  href={`/board/${b.slug}`}
                  className="group flex items-center justify-between p-3 rounded-xl border transition-all hover:shadow-xs"
                  style={{
                    background: "#FFFFFF",
                    borderColor: "#EAEAEF",
                  }}
                >
                  <span className="font-serif text-sm font-medium text-zinc-900 truncate mr-2">
                    {b.title}
                  </span>
                  <ArrowRight
                    size={14}
                    className="text-zinc-400 group-hover:text-zinc-900 group-hover:translate-x-0.5 transition-all flex-shrink-0"
                  />
                </Link>
              ))}
            </div>
          </motion.div>
        )}

        {/* Feature pills */}
        <motion.div
          className="flex flex-wrap gap-2 justify-center mt-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.5 }}
        >
          {features.map((f) => (
            <span
              key={f.text}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-sans"
              style={{
                background: "#FFFFFF",
                border: "1px solid #EAEAEF",
                color: "#71717A",
              }}
            >
              {f.emoji} {f.text}
            </span>
          ))}
        </motion.div>
      </div>

      {/* Pastel tile decoration */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{ zIndex: -1 }}
        aria-hidden="true"
      >
        {/* Top-left tile */}
        <div
          className="absolute top-16 left-10 w-32 h-32 rounded-2xl opacity-50"
          style={{ background: "#FDECE4", transform: "rotate(-8deg)" }}
        />
        {/* Top-right tile */}
        <div
          className="absolute top-24 right-16 w-24 h-24 rounded-2xl opacity-40"
          style={{ background: "#EFE6FD", transform: "rotate(6deg)" }}
        />
        {/* Bottom-left tile */}
        <div
          className="absolute bottom-20 left-20 w-20 h-20 rounded-xl opacity-40"
          style={{ background: "#E4F5EC", transform: "rotate(4deg)" }}
        />
        {/* Bottom-right tile */}
        <div
          className="absolute bottom-16 right-12 w-28 h-28 rounded-2xl opacity-35"
          style={{ background: "#E4F1FD", transform: "rotate(-5deg)" }}
        />
        {/* Center subtle */}
        <div
          className="absolute top-1/3 left-1/4 w-16 h-16 rounded-xl opacity-25"
          style={{ background: "#FDF6D8", transform: "rotate(12deg)" }}
        />
      </div>

      {/* Footer */}
      <footer className="py-6 text-center">
        <p className="text-sm font-sans" style={{ color: "#A1A1AA" }}>
          Muralis — soft, simple, real-time boards for everyone
        </p>
      </footer>
    </main>
  );
}
