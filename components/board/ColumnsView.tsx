"use client";

import { motion } from "framer-motion";
import CardWrapper from "@/components/cards/CardWrapper";
import TextCard from "@/components/cards/TextCard";
import ImageCard from "@/components/cards/ImageCard";
import type { Card } from "@/lib/types";

interface ColumnsViewProps {
  cards: Card[];
  onDelete: (id: string) => void;
  onColorChange: (id: string, color: string) => void;
  onCardUpdate?: (id: string, updates: Partial<Card>) => void;
  isCreator?: boolean;
  isCreatorOrOpen: boolean;
}

interface Column {
  label: string;
  cards: Card[];
}

export default function ColumnsView({
  cards,
  onDelete,
  onColorChange,
  onCardUpdate,
  isCreator = false,
  isCreatorOrOpen,
}: ColumnsViewProps) {
  // Group cards into columns by section dividers
  const columns: Column[] = [];
  let currentColumn: Column = { label: "Board", cards: [] };

  for (const card of cards) {
    if (card.type === "section") {
      if (currentColumn.cards.length > 0) {
        columns.push(currentColumn);
      }
      currentColumn = { label: card.section_label ?? "Section", cards: [] };
    } else {
      currentColumn.cards.push(card);
    }
  }
  if (currentColumn.cards.length > 0 || columns.length === 0) {
    columns.push(currentColumn);
  }

  return (
    <div className="columns-scroll px-4">
      {columns.map((col, colIdx) => (
        <div key={colIdx} className="kanban-col">
          {/* Column header */}
          <div
            className="mb-4 pb-3"
            style={{ borderBottom: "1px solid #EAEAEF" }}
          >
            <span
              className="font-sans text-xs font-semibold uppercase tracking-widest"
              style={{ color: "#A1A1AA", letterSpacing: "0.1em" }}
            >
              {col.label}
            </span>
            <span
              className="ml-2 font-sans text-xs"
              style={{ color: "#D4D4D8" }}
            >
              {col.cards.length}
            </span>
          </div>

          {/* Cards */}
          <div className="space-y-4">
            {col.cards.map((card, i) => (
              <motion.div
                key={card.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: colIdx * 0.05 + i * 0.03 }}
              >
                <CardWrapper
                  card={card}
                  onDelete={onDelete}
                  onColorChange={onColorChange}
                  onCardUpdate={onCardUpdate}
                  isCreator={isCreator}
                  isCreatorOrOpen={isCreatorOrOpen}
                >
                  {card.type === "text" && <TextCard card={card} />}
                  {card.type === "image" && <ImageCard card={card} />}
                </CardWrapper>
              </motion.div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
