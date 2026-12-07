"use client";

import { useState } from "react";
import Image from "next/image";
import { MessageCircle } from "lucide-react";
import ReactionButton from "./ReactionButton";
import type { Card } from "@/lib/types";
import { timeAgo } from "@/lib/utils";

interface ImageCardProps {
  card: Card;
  onReactionChange?: (delta: number) => void;
  onOpenComments?: (card: Card) => void;
}

export default function ImageCard({
  card,
  onReactionChange,
  onOpenComments,
}: ImageCardProps) {
  const [imgError, setImgError] = useState(false);
  const commentCount = card.comment_count ?? 0;

  return (
    <>
      {/* Image area */}
      {card.image_url && !imgError ? (
        <div
          className="relative overflow-hidden"
          style={{ borderRadius: "16px 16px 0 0", minHeight: 180 }}
        >
          <Image
            src={card.image_url}
            alt={card.title ?? "Board image"}
            width={600}
            height={400}
            className="w-full h-auto object-cover"
            style={{ display: "block" }}
            onError={() => setImgError(true)}
            unoptimized
          />
        </div>
      ) : (
        <div
          className="flex items-center justify-center cover-gradient"
          style={{ height: 160, borderRadius: "16px 16px 0 0" }}
        >
          <span className="text-4xl opacity-50">🖼️</span>
        </div>
      )}

      <div className="px-5 py-4 pt-3">
        {/* Title */}
        {card.title && (
          <h3
            className="font-serif text-base leading-snug mb-1"
            style={{ color: "#18181B" }}
          >
            {card.title}
          </h3>
        )}
        {/* Caption */}
        {card.body && (
          <p
            className="font-sans text-xs leading-relaxed"
            style={{ color: "#71717A" }}
          >
            {card.body}
          </p>
        )}

        {/* Footer */}
        <div
          className="flex items-center justify-between mt-3 pt-3"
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
    </>
  );
}
