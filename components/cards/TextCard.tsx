"use client";

import { MessageCircle } from "lucide-react";
import ReactionButton from "./ReactionButton";
import type { Card } from "@/lib/types";
import { timeAgo } from "@/lib/utils";

interface TextCardProps {
  card: Card;
  onReactionChange?: (delta: number) => void;
  onOpenComments?: (card: Card) => void;
}

export default function TextCard({
  card,
  onReactionChange,
  onOpenComments,
}: TextCardProps) {
  const commentCount = card.comment_count ?? 0;

  return (
    <div className="p-5 pt-7">
      {/* Title */}
      {card.title && (
        <h3
          className="font-serif text-lg leading-snug mb-2"
          style={{ color: "#18181B" }}
        >
          {card.title}
        </h3>
      )}
      {/* Body */}
      {card.body && (
        <p
          className="font-sans text-sm leading-relaxed whitespace-pre-wrap"
          style={{ color: "#3F3F46" }}
        >
          {card.body}
        </p>
      )}

      {/* Footer */}
      <div
        className="flex items-center justify-between mt-4 pt-3"
        style={{ borderTop: "1px solid rgba(24,24,27,0.06)" }}
      >
        <div className="flex items-center gap-1">
          <ReactionButton
            cardId={card.id}
            initialCount={card.reaction_count ?? 0}
            onReactionChange={onReactionChange}
          />
          <button
            type="button"
            onClick={() => onOpenComments?.(card)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-sans transition-colors"
            style={{ color: "#A1A1AA" }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(24,24,27,0.05)";
              e.currentTarget.style.color = "#18181B";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "transparent";
              e.currentTarget.style.color = "#A1A1AA";
            }}
            title="Open comments"
          >
            <MessageCircle size={13} />
            {commentCount > 0 && <span>{commentCount}</span>}
          </button>
        </div>

        {/* Author + time */}
        <div className="text-right">
          <p
            className="font-sans text-xs font-medium"
            style={{ color: "#71717A" }}
          >
            {card.author_name}
          </p>
          <p className="font-sans text-xs" style={{ color: "#A1A1AA" }}>
            {timeAgo(card.created_at)}
          </p>
        </div>
      </div>
    </div>
  );
}
