"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import toast from "react-hot-toast";
import BoardHeader from "@/components/board/BoardHeader";
import ViewSwitcher from "@/components/board/ViewSwitcher";
import CardGrid from "@/components/board/CardGrid";
import FloatingDock from "@/components/composers/FloatingDock";
import TextComposer from "@/components/composers/TextComposer";
import ImageComposer from "@/components/composers/ImageComposer";
import CommentDrawer from "@/components/cards/CommentDrawer";
import Modal from "@/components/ui/Modal";
import { getSupabaseClient } from "@/lib/supabase";
import { isCreator as checkCreator, loadViewMode, saveRecentBoard } from "@/lib/utils";
import type { Board, Card, ViewMode } from "@/lib/types";

interface BoardClientProps {
  board: Board;
  initialCards: Card[];
}

export default function BoardClient({ board, initialCards }: BoardClientProps) {
  const [cards, setCards] = useState<Card[]>(initialCards);
  const [boardTitle, setBoardTitle] = useState(board.title);
  const [viewMode, setViewMode] = useState<ViewMode>("stream");
  const [boardMode, setBoardMode] = useState(board.mode);
  const [textOpen, setTextOpen] = useState(false);
  const [imageOpen, setImageOpen] = useState(false);
  const [sectionOpen, setSectionOpen] = useState(false);
  const [sectionLabel, setSectionLabel] = useState("");
  const [addingSection, setAddingSection] = useState(false);
  const [creator, setCreator] = useState(false);
  const [activeCommentCardId, setActiveCommentCardId] = useState<string | null>(null);

  const activeCommentCard = cards.find((c) => c.id === activeCommentCardId) ?? null;

  // Local action tracking to avoid echoing optimistic updates back to the originating client
  const recentLocalReactions = useRef<Map<string, number>>(new Map());
  const recentLocalComments = useRef<Map<string, number>>(new Map());
  const hydrateTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Hydrate client-side state
    setViewMode((loadViewMode(board.slug) as ViewMode) ?? "stream");
    setCreator(checkCreator(board.id));
    saveRecentBoard({ id: board.id, slug: board.slug, title: board.title });
  }, [board.id, board.slug, board.title]);

  // Direct client-side count hydration to guarantee accurate counts across all cards
  const hydrateCounts = useCallback(async () => {
    try {
      const supabase = getSupabaseClient();
      const [{ data: reactions }, { data: comments }] = await Promise.all([
        supabase.from("reactions").select("card_id"),
        supabase.from("comments").select("card_id"),
      ]);

      const reactionMap: Record<string, number> = {};
      (reactions ?? []).forEach((r: { card_id: string }) => {
        reactionMap[r.card_id] = (reactionMap[r.card_id] ?? 0) + 1;
      });

      const commentMap: Record<string, number> = {};
      (comments ?? []).forEach((c: { card_id: string }) => {
        commentMap[c.card_id] = (commentMap[c.card_id] ?? 0) + 1;
      });

      setCards((prev) =>
        prev.map((card) => {
          const lastReaction = recentLocalReactions.current.get(card.id);
          const hasRecentReaction = lastReaction && Date.now() - lastReaction < 3500;
          return {
            ...card,
            reaction_count: hasRecentReaction
              ? (card.reaction_count ?? 0)
              : (reactionMap[card.id] ?? 0),
            comment_count: commentMap[card.id] ?? card.comment_count ?? 0,
          };
        })
      );
    } catch (err) {
      console.error("Count hydration error:", err);
    }
  }, []);

  const debouncedHydrateCounts = useCallback(() => {
    if (hydrateTimerRef.current) clearTimeout(hydrateTimerRef.current);
    hydrateTimerRef.current = setTimeout(() => {
      hydrateCounts();
    }, 400);
  }, [hydrateCounts]);

  useEffect(() => {
    hydrateCounts();
  }, [hydrateCounts]);

  // Real-time subscription
  useEffect(() => {
    const supabase = getSupabaseClient();
    const channel = supabase
      .channel(`board:${board.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "cards",
          filter: `board_id=eq.${board.id}`,
        },
        (payload) => {
          const newCard = payload.new as Card;
          setCards((prev) => {
            if (prev.some((c) => c.id === newCard.id)) return prev;
            const withCounts = { ...newCard, reaction_count: 0, comment_count: 0 };
            return [...prev, withCounts].sort((a, b) => a.order_index - b.order_index);
          });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "cards",
          filter: `board_id=eq.${board.id}`,
        },
        (payload) => {
          setCards((prev) => prev.filter((c) => c.id !== payload.old.id));
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "cards",
          filter: `board_id=eq.${board.id}`,
        },
        (payload) => {
          const updated = payload.new as Card;
          setCards((prev) =>
            prev
              .map((c) =>
                c.id === updated.id
                  ? { ...c, ...updated, reaction_count: c.reaction_count, comment_count: c.comment_count }
                  : c
              )
              .sort((a, b) => a.order_index - b.order_index)
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "reactions",
        },
        (payload) => {
          const reaction = payload.new as { card_id: string };
          if (!reaction?.card_id) return;

          // If this client just reacted within 3.5 seconds, optimistic update already handled it
          const lastLocalTime = recentLocalReactions.current.get(reaction.card_id);
          if (lastLocalTime && Date.now() - lastLocalTime < 3500) {
            return;
          }

          setCards((prev) =>
            prev.map((c) =>
              c.id === reaction.card_id
                ? { ...c, reaction_count: (c.reaction_count ?? 0) + 1 }
                : c
            )
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "reactions",
        },
        (payload) => {
          const reaction = payload.old as { card_id?: string };
          if (reaction?.card_id) {
            const lastLocalTime = recentLocalReactions.current.get(reaction.card_id);
            if (lastLocalTime && Date.now() - lastLocalTime < 3500) {
              return;
            }
            setCards((prev) =>
              prev.map((c) =>
                c.id === reaction.card_id
                  ? { ...c, reaction_count: Math.max(0, (c.reaction_count ?? 1) - 1) }
                  : c
              )
            );
          } else {
            // When payload.old lacks card_id in postgres replica identity, trigger debounced hydrate
            debouncedHydrateCounts();
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "comments",
        },
        (payload) => {
          const comment = payload.new as { card_id: string };
          if (!comment?.card_id) return;

          const lastLocalTime = recentLocalComments.current.get(comment.card_id);
          if (lastLocalTime && Date.now() - lastLocalTime < 3500) {
            return;
          }

          setCards((prev) =>
            prev.map((c) =>
              c.id === comment.card_id
                ? { ...c, comment_count: (c.comment_count ?? 0) + 1 }
                : c
            )
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "comments",
        },
        (payload) => {
          const comment = payload.old as { card_id?: string };
          if (comment?.card_id) {
            const lastLocalTime = recentLocalComments.current.get(comment.card_id);
            if (lastLocalTime && Date.now() - lastLocalTime < 3500) {
              return;
            }
            setCards((prev) =>
              prev.map((c) =>
                c.id === comment.card_id
                  ? { ...c, comment_count: Math.max(0, (c.comment_count ?? 1) - 1) }
                  : c
              )
            );
          } else {
            debouncedHydrateCounts();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [board.id, debouncedHydrateCounts]);

  // Optimistic reaction change handler for instant UI update & leaderboard re-ranking
  const handleReactionChange = useCallback((cardId: string, delta: number) => {
    recentLocalReactions.current.set(cardId, Date.now());
    setCards((prev) =>
      prev.map((c) =>
        c.id === cardId
          ? { ...c, reaction_count: Math.max(0, (c.reaction_count ?? 0) + delta) }
          : c
      )
    );
  }, []);

  // Optimistic comment count handler for instant UI update & leaderboard re-ranking
  const handleCommentChange = useCallback((cardId: string, count: number) => {
    recentLocalComments.current.set(cardId, Date.now());
    setCards((prev) =>
      prev.map((c) =>
        c.id === cardId
          ? { ...c, comment_count: count }
          : c
      )
    );
  }, []);

  const nextOrderIndex = cards.length > 0
    ? Math.max(...cards.map((c) => c.order_index)) + 1000
    : 1000;

  const isCreatorOrOpen = creator || boardMode === "open";

  function handleBoardTitleChange(newTitle: string) {
    setBoardTitle(newTitle);
    saveRecentBoard({ id: board.id, slug: board.slug, title: newTitle });
  }

  function handleCardCreated(card: Card) {
    setCards((prev) => {
      if (prev.some((c) => c.id === card.id)) return prev;
      return [...prev, card].sort((a, b) => a.order_index - b.order_index);
    });
  }

  function openAddSection() {
    if (!creator) return;
    setSectionLabel("");
    setSectionOpen(true);
  }

  async function handleAddSection() {
    if (!creator || addingSection) return;
    setAddingSection(true);
    try {
      const supabase = getSupabaseClient();
      const trimmed = sectionLabel.trim();
      const { data, error } = await supabase
        .from("cards")
        .insert({
          board_id: board.id,
          type: "section",
          author_name: "Board",
          section_label: trimmed.length > 0 ? trimmed : null,
          card_color: "#FFFFFF",
          order_index: nextOrderIndex,
        })
        .select("*")
        .single();

      if (error) throw error;
      setCards((prev) => [...prev, data].sort((a, b) => a.order_index - b.order_index));
      setSectionOpen(false);
      toast.success("Section added");
    } catch (err) {
      console.error("Failed to add section:", err);
      toast.error("Could not add section");
    } finally {
      setAddingSection(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#F9F9FB" }}>
      {/* Header */}
      <BoardHeader
        board={board}
        boardTitle={boardTitle}
        isCreator={creator}
        onModeChange={setBoardMode}
        onTitleChange={handleBoardTitleChange}
      />

      {/* View switcher + board title on mobile */}
      <div
        className="sticky z-20 py-3 px-4"
        style={{
          top: 56,
          background: "rgba(249,249,251,0.92)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          borderBottom: "1px solid #EAEAEF",
        }}
      >
        {/* Mobile board title */}
        <div className="sm:hidden text-center mb-2">
          <h1 className="font-serif text-lg" style={{ color: "#18181B" }}>
            {boardTitle}
          </h1>
        </div>
        <div className="flex justify-center">
          <ViewSwitcher
            slug={board.slug}
            current={viewMode}
            onChange={setViewMode}
          />
        </div>
      </div>

      {/* Cover banner */}
      {board.cover_image_url ? (
        <div className="w-full h-40 overflow-hidden" style={{ maxHeight: 200 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={board.cover_image_url}
            alt="Board cover"
            className="w-full h-full object-cover"
          />
        </div>
      ) : (
        <div className="w-full h-16 cover-gradient opacity-60" />
      )}

      {/* Board subtitle */}
      {board.subtitle && (
        <div className="text-center pt-4 pb-2 px-6">
          <p className="font-sans text-sm" style={{ color: "#71717A" }}>
            {board.subtitle}
          </p>
        </div>
      )}

      {/* Cards */}
      <main className="flex-1 py-8 pb-32">
        {cards.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center px-6">
            <div className="text-5xl mb-4 opacity-60">✨</div>
            <h2 className="font-serif text-xl mb-2" style={{ color: "#18181B" }}>
              This board is empty
            </h2>
            <p className="font-sans text-sm" style={{ color: "#A1A1AA" }}>
              {isCreatorOrOpen
                ? "Use the toolbar below to add your first card."
                : "Nothing here yet. Check back later!"}
            </p>
          </div>
        ) : (
          <CardGrid
            cards={cards}
            viewMode={viewMode}
            slug={board.slug}
            isCreator={creator}
            boardMode={boardMode}
            isCreatorOrOpen={isCreatorOrOpen}
            onCardsChange={setCards}
            onReactionChange={handleReactionChange}
            onCommentChange={handleCommentChange}
            onOpenComments={(card) => setActiveCommentCardId(card.id)}
          />
        )}
      </main>

      {/* Floating dock (only when open/creator) */}
      <FloatingDock
        onAddText={() => setTextOpen(true)}
        onAddImage={() => setImageOpen(true)}
        onAddSection={openAddSection}
        visible={isCreatorOrOpen}
        isCreator={creator}
      />

      {/* Add section modal */}
      <Modal
        open={sectionOpen}
        onClose={() => {
          if (!addingSection) setSectionOpen(false);
        }}
        title="Add section"
        maxWidth={420}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAddSection();
          }}
        >
          <label
            className="block font-sans text-xs font-medium mb-1.5"
            style={{ color: "#71717A" }}
          >
            Section label (optional)
          </label>
          <input
            type="text"
            value={sectionLabel}
            onChange={(e) => setSectionLabel(e.target.value)}
            placeholder="e.g. Inspiration, Ideas, Week 1"
            autoFocus
            disabled={addingSection}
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
              disabled={addingSection}
              onClick={() => setSectionOpen(false)}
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
              disabled={addingSection}
              className="px-4 py-2 rounded-xl font-sans text-sm font-semibold transition-colors"
              style={{
                background: "#18181B",
                color: "#FFFFFF",
                opacity: addingSection ? 0.6 : 1,
              }}
            >
              {addingSection ? "Adding..." : "Add section"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Composers */}
      <TextComposer
        open={textOpen}
        onClose={() => setTextOpen(false)}
        boardId={board.id}
        nextOrderIndex={nextOrderIndex}
        onCardCreated={handleCardCreated}
      />
      <ImageComposer
        open={imageOpen}
        onClose={() => setImageOpen(false)}
        boardId={board.id}
        boardSlug={board.slug}
        nextOrderIndex={nextOrderIndex}
        onCardCreated={handleCardCreated}
      />

      {/* Top-Level Single Comment Drawer - lifted out of cards for 0-lag rendering */}
      <CommentDrawer
        card={activeCommentCard}
        open={Boolean(activeCommentCard)}
        onClose={() => setActiveCommentCardId(null)}
        onCountChange={(count) => {
          if (activeCommentCardId) {
            handleCommentChange(activeCommentCardId, count);
          }
        }}
      />
    </div>
  );
}
