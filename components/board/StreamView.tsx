"use client";

import { motion } from "framer-motion";
import CardWrapper from "@/components/cards/CardWrapper";
import TextCard from "@/components/cards/TextCard";
import ImageCard from "@/components/cards/ImageCard";
import SectionDivider from "@/components/cards/SectionDivider";
import type { Card } from "@/lib/types";

interface CardItemProps {
  card: Card;
  onDelete: (id: string) => void;
  onColorChange: (id: string, color: string) => void;
  onReactionChange?: (cardId: string, delta: number) => void;
  onOpenComments?: (card: Card) => void;
  isCreatorOrOpen: boolean;
}

function CardItem({
  card,
  onDelete,
  onColorChange,
  onReactionChange,
  onOpenComments,
  isCreatorOrOpen,
}: CardItemProps) {
  if (card.type === "section") {
    return (
      <div className="mb-2 mt-4">
        <SectionDivider card={card} />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="mb-5"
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
}

interface StreamViewProps {
  cards: Card[];
  onDelete: (id: string) => void;
  onColorChange: (id: string, color: string) => void;
  onReactionChange?: (cardId: string, delta: number) => void;
  onOpenComments?: (card: Card) => void;
  isCreatorOrOpen: boolean;
}

export default function StreamView({
  cards,
  onDelete,
  onColorChange,
  onReactionChange,
  onOpenComments,
  isCreatorOrOpen,
}: StreamViewProps) {
  return (
    <div className="max-w-2xl mx-auto w-full px-4">
      {cards.map((card) => (
        <CardItem
          key={card.id}
          card={card}
          onDelete={onDelete}
          onColorChange={onColorChange}
          onReactionChange={onReactionChange}
          onOpenComments={onOpenComments}
          isCreatorOrOpen={isCreatorOrOpen}
        />
      ))}
    </div>
  );
}
