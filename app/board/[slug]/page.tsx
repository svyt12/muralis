import { notFound } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import BoardClient from "./BoardClient";
import type { Card } from "@/lib/types";

// Mark as dynamic — this route depends on runtime data (slug param + DB query)
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

// Server-side Supabase client (no singleton, fresh per request)
function createServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error("Missing Supabase environment variables");
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return createClient<any>(url, key);
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  try {
    const supabase = createServerClient();
    const { data } = await supabase
      .from("boards")
      .select("title, subtitle")
      .eq("slug", slug)
      .single();

    if (data) {
      return {
        title: `${data.title} — Muralis`,
        description: data.subtitle ?? "A collaborative pastel board on Muralis.",
      };
    }
  } catch {
    // Fall through to default
  }
  return {
    title: "Board — Muralis",
    description: "A collaborative pastel board on Muralis.",
  };
}

export default async function BoardPage({ params }: PageProps) {
  const { slug } = await params;

  let board;
  let initialCards: Card[] = [];

  try {
    const supabase = createServerClient();

    // Fetch board
    const { data: boardData, error: boardError } = await supabase
      .from("boards")
      .select("*")
      .eq("slug", slug)
      .single();

    if (boardError || !boardData) {
      notFound();
    }
    board = boardData;

    // Fetch cards with reaction + comment counts
    const { data: cardsData } = await supabase
      .from("cards")
      .select(`
        *,
        reactions(count),
        comments(count)
      `)
      .eq("board_id", board.id)
      .order("order_index", { ascending: true });

    initialCards = (cardsData ?? []).map((card: Record<string, unknown>) => ({
      ...card,
      reaction_count: Array.isArray(card.reactions)
        ? (card.reactions[0] as { count: number })?.count ?? 0
        : 0,
      comment_count: Array.isArray(card.comments)
        ? (card.comments[0] as { count: number })?.count ?? 0
        : 0,
    })) as Card[];
  } catch (err) {
    console.error("Failed to load board:", err);
    // If Supabase isn't configured, show a demo state
    if (!board) {
      return (
        <div
          className="min-h-screen flex flex-col items-center justify-center px-6 text-center"
          style={{ background: "#F9F9FB" }}
        >
          <h1 className="font-serif text-3xl mb-4" style={{ color: "#18181B" }}>
            Board not found
          </h1>
          <p className="font-sans text-sm mb-6" style={{ color: "#71717A" }}>
            This board doesn't exist, or Supabase credentials aren't configured.
          </p>
          <a
            href="/"
            className="px-5 py-2.5 rounded-xl font-sans font-semibold text-sm"
            style={{ background: "#18181B", color: "#FFFFFF" }}
          >
            ← Back to Home
          </a>
        </div>
      );
    }
  }

  if (!board) notFound();

  return <BoardClient board={board} initialCards={initialCards} />;
}
