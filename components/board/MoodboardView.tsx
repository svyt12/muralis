"use client";

import { motion } from "framer-motion";
import CardWrapper from "@/components/cards/CardWrapper";
import TextCard from "@/components/cards/TextCard";
import ImageCard from "@/components/cards/ImageCard";
import SectionDivider from "@/components/cards/SectionDivider";
import type { Card } from "@/lib/types";

interface MoodboardViewProps {
  cards: Card[];
  onDelete: (id: string) => void;
  onColorChange: (id: string, color: string) => void;
  onReactionChange?: (cardId: string, delta: number) => void;
  onOpenComments?: (card: Card) => void;
  isCreatorOrOpen: boolean;
}

export default function MoodboardView({
  cards,
  onDelete,
  onColorChange,
  onReactionChange,
  onOpenComments,
  isCreatorOrOpen,
}: MoodboardViewProps) {
  return (
    <div className="masonry-grid px-4 max-w-5xl mx-auto w-full">
      {cards.map((card, i) => {
        if (card.type === "section") {
          return (
            <div key={card.id} className="masonry-item" style={{ columnSpan: "all" }}>
              <SectionDivider card={card} />
            </div>
          );
        }

        return (
          <motion.div
            key={card.id}
            className="masonry-item"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: i * 0.03, ease: "easeOut" }}
          >
            <CardWrapper
              card={card}
              onDelete={onDelete}
              onColorChange={onColorChange}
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
    </div>
  );
}
