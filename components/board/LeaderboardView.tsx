"use client";

import { useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trophy, Flame, Heart, MessageCircle, Sparkles } from "lucide-react";
import CardWrapper from "@/components/cards/CardWrapper";
import TextCard from "@/components/cards/TextCard";
import ImageCard from "@/components/cards/ImageCard";
import type { Card } from "@/lib/types";

interface LeaderboardViewProps {
  cards: Card[];
  onDelete: (id: string) => void;
  onColorChange: (id: string, color: string) => void;
  onCardUpdate?: (id: string, updates: Partial<Card>) => void;
  onReactionChange?: (cardId: string, delta: number) => void;
  onOpenComments?: (card: Card) => void;
  isCreator?: boolean;
  isCreatorOrOpen: boolean;
}

export default function LeaderboardView({
  cards,
  onDelete,
  onColorChange,
  onCardUpdate,
  onReactionChange,
  onOpenComments,
  isCreator = false,
  isCreatorOrOpen,
}: LeaderboardViewProps) {
  // Filter out section dividers and rank by total interactions (reactions + comments)
  const rankedCards = useMemo(() => {
    const contentCards = cards.filter((c) => c.type !== "section");

    return [...contentCards].sort((a, b) => {
      const scoreA = (a.reaction_count ?? 0) + (a.comment_count ?? 0);
      const scoreB = (b.reaction_count ?? 0) + (b.comment_count ?? 0);
      if (scoreB !== scoreA) {
        return scoreB - scoreA;
      }
      // Secondary: higher reaction count
      if ((b.reaction_count ?? 0) !== (a.reaction_count ?? 0)) {
        return (b.reaction_count ?? 0) - (a.reaction_count ?? 0);
      }
      // Tertiary: newest first
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [cards]);

  function getRankBadge(rank: number, totalScore: number) {
    if (rank === 1 && totalScore > 0) {
      return {
        label: "#1 Most Loved",
        icon: <Trophy size={13} className="text-amber-600" />,
        bg: "linear-gradient(135deg, #FEF3C7, #FDE68A)",
        border: "#FCD34D",
        textColor: "#92400E",
      };
    }
    if (rank === 2 && totalScore > 0) {
      return {
        label: "#2 Popular",
        icon: <Flame size={13} className="text-emerald-600" />,
        bg: "linear-gradient(135deg, #E4F5EC, #D1FAE5)",
        border: "#A7F3D0",
        textColor: "#065F46",
      };
    }
    if (rank === 3 && totalScore > 0) {
      return {
        label: "#3 Trending",
        icon: <Sparkles size={13} className="text-sky-600" />,
        bg: "linear-gradient(135deg, #E4F1FD, #E0F2FE)",
        border: "#BAE6FD",
        textColor: "#0369A1",
      };
    }
    return {
      label: `#${rank}`,
      icon: null,
      bg: "#F4F4F6",
      border: "#EAEAEF",
      textColor: "#71717A",
    };
  }

  if (rankedCards.length === 0) {
    return (
      <div className="text-center py-16 px-4">
        <Trophy size={32} className="mx-auto mb-3 opacity-40 text-amber-500" />
        <h3 className="font-serif text-lg text-zinc-900 mb-1">No interactive cards yet</h3>
        <p className="font-sans text-xs text-zinc-400 max-w-sm mx-auto">
          Add text or image cards using the bottom dock, then like or comment to see them climb the leaderboard!
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 space-y-6">
      {/* Editorial Leaderboard Header Banner */}
      <div
        className="p-4 rounded-2xl flex items-center justify-between"
        style={{
          background: "linear-gradient(135deg, #FFFFFF, #F9F9FB)",
          border: "1px solid #EAEAEF",
          boxShadow: "0 2px 8px rgba(24,24,27,0.03)",
        }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ background: "#FDF6D8", border: "1px solid #F6E05E" }}
          >
            <Trophy size={16} className="text-amber-700" />
          </div>
          <div>
            <h2 className="font-serif text-base font-medium text-zinc-900">
              Interaction Leaderboard
            </h2>
            <p className="font-sans text-xs text-zinc-500">
              Cards ranked dynamically by community hearts and comments
            </p>
          </div>
        </div>

        <div className="text-right hidden sm:block">
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-sans font-medium"
            style={{ background: "#F4F4F6", color: "#71717A" }}
          >
            {rankedCards.length} {rankedCards.length === 1 ? "card" : "cards"} ranked
          </span>
        </div>
      </div>

      {/* Ranked Cards List */}
      <div className="space-y-5">
        <AnimatePresence>
          {rankedCards.map((card, idx) => {
            const rank = idx + 1;
            const reactionScore = card.reaction_count ?? 0;
            const commentScore = card.comment_count ?? 0;
            const totalScore = reactionScore + commentScore;
            const badge = getRankBadge(rank, totalScore);

            return (
              <motion.div
                key={card.id}
                layout
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className="relative"
              >
                {/* Rank Badge Header */}
                <div className="flex items-center justify-between mb-1.5 px-2">
                  <div
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-sans font-semibold shadow-2xs"
                    style={{
                      background: badge.bg,
                      border: `1px solid ${badge.border}`,
                      color: badge.textColor,
                    }}
                  >
                    {badge.icon}
                    <span>{badge.label}</span>
                  </div>

                  <div className="flex items-center gap-2 text-xs font-sans" style={{ color: "#71717A" }}>
                    <span className="inline-flex items-center gap-1">
                      <Heart size={12} className={reactionScore > 0 ? "text-red-500 fill-red-500" : "text-zinc-400"} />
                      <span>{reactionScore}</span>
                    </span>
                    <span className="text-zinc-300">·</span>
                    <span className="inline-flex items-center gap-1">
                      <MessageCircle size={12} className={commentScore > 0 ? "text-zinc-800" : "text-zinc-400"} />
                      <span>{commentScore}</span>
                    </span>
                    <span className="text-zinc-300">·</span>
                    <span className="font-semibold text-zinc-900">
                      {totalScore} {totalScore === 1 ? "point" : "points"}
                    </span>
                  </div>
                </div>

                {/* Card Item */}
                <CardWrapper
                  card={card}
                  onDelete={onDelete}
                  onColorChange={onColorChange}
                  onCardUpdate={onCardUpdate}
                  isCreator={isCreator}
                  isCreatorOrOpen={isCreatorOrOpen}
                >
                  {card.type === "text" && (
                    <TextCard
                      card={card}
                      onReactionChange={(delta) => onReactionChange?.(card.id, delta)}
                      onOpenComments={onOpenComments}
                    />
                  )}
                  {card.type === "image" && (
                    <ImageCard
                      card={card}
                      onReactionChange={(delta) => onReactionChange?.(card.id, delta)}
                      onOpenComments={onOpenComments}
                    />
                  )}
                </CardWrapper>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
