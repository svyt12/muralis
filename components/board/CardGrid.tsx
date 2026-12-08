"use client";

import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { useState } from "react";
import toast from "react-hot-toast";
import { getSupabaseClient } from "@/lib/supabase";
import StreamView from "./StreamView";
import MoodboardView from "./MoodboardView";
import LeaderboardView from "./LeaderboardView";
import type { Card, ViewMode } from "@/lib/types";

interface CardGridProps {
  cards: Card[];
  viewMode: ViewMode;
  slug: string;
  isCreator?: boolean;
  boardMode?: "open" | "view_only";
  onCardsChange: (cards: Card[]) => void;
  onReactionChange?: (cardId: string, delta: number) => void;
  onCommentChange?: (cardId: string, count: number) => void;
  onOpenComments?: (card: Card) => void;
  isCreatorOrOpen?: boolean;
}

export default function CardGrid({
  cards,
  viewMode,
  slug,
  isCreator = false,
  boardMode = "open",
  onCardsChange,
  onReactionChange,
  onCommentChange,
  onOpenComments,
}: CardGridProps) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    })
  );

  function handleDelete(id: string) {
    onCardsChange(cards.filter((c) => c.id !== id));
  }

  function handleColorChange(id: string, color: string) {
    onCardsChange(
      cards.map((c) => (c.id === id ? { ...c, card_color: color } : c))
    );
  }

  function handleSectionUpdate(id: string, label: string | null) {
    onCardsChange(
      cards.map((c) => (c.id === id ? { ...c, section_label: label } : c))
    );
  }

  function handleCardUpdate(id: string, updates: Partial<Card>) {
    onCardsChange(
      cards.map((c) => (c.id === id ? { ...c, ...updates } : c))
    );
  }

  function handleDragStart(event: DragStartEvent) {
    if (!isCreator) return;
    setActiveId(event.active.id as string);
  }

  async function handleDragEnd(event: DragEndEvent) {
    setActiveId(null);
    if (!isCreator) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = cards.findIndex((c) => c.id === active.id);
    const newIndex = cards.findIndex((c) => c.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const prevCards = cards;
    const reordered = arrayMove(cards, oldIndex, newIndex);

    // Assign new order_index values
    const updated = reordered.map((card, i) => ({
      ...card,
      order_index: (i + 1) * 1000,
    }));

    onCardsChange(updated);

    // Persist to Supabase
    try {
      const supabase = getSupabaseClient();
      const results = await Promise.all(
        updated.map((card) =>
          supabase
            .from("cards")
            .update({ order_index: card.order_index })
            .eq("id", card.id)
        )
      );
      const failed = results.find((r) => r.error);
      if (failed?.error) throw failed.error;
    } catch (err) {
      console.error("Failed to persist card order:", err);
      onCardsChange(prevCards);
      toast.error("Could not save card order");
    }
  }

  const activeCard = cards.find((c) => c.id === activeId);

  const viewProps = {
    cards,
    onDelete: handleDelete,
    onColorChange: handleColorChange,
    onCardUpdate: handleCardUpdate,
    onSectionUpdate: handleSectionUpdate,
    onReactionChange,
    onCommentChange,
    onOpenComments,
    isCreator,
    boardMode,
    isCreatorOrOpen: isCreator || boardMode === "open",
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={cards.map((c) => c.id)}
        strategy={verticalListSortingStrategy}
      >
        {viewMode === "stream" && <StreamView {...viewProps} />}
        {viewMode === "moodboard" && <MoodboardView {...viewProps} />}
        {viewMode === "leaderboard" && <LeaderboardView {...viewProps} />}
      </SortableContext>

      <DragOverlay>
        {activeCard ? (
          <div
            style={{
              background: activeCard.card_color,
              border: "1px solid #EAEAEF",
              borderRadius: 16,
              opacity: 0.95,
              boxShadow: "0 16px 48px rgba(24,24,27,0.2)",
              padding: "1.25rem",
              maxWidth: 320,
            }}
          >
            <p className="font-sans text-sm" style={{ color: "#71717A" }}>
              {activeCard.type === "section"
                ? activeCard.section_label ?? "Section"
                : activeCard.title ?? activeCard.body?.slice(0, 60) ?? "Card"}
            </p>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
