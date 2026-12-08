"use client";

import { useState, useEffect } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { motion, AnimatePresence } from "framer-motion";
import { Trash2, Palette, GripVertical } from "lucide-react";
import toast from "react-hot-toast";
import ColorPicker from "./ColorPicker";
import Modal from "@/components/ui/Modal";
import { getSupabaseClient } from "@/lib/supabase";
import { isMyCard, removeMyCard } from "@/lib/utils";
import type { Card } from "@/lib/types";

interface CardWrapperProps {
  card: Card;
  children: React.ReactNode;
  onDelete?: (id: string) => void;
  onColorChange?: (id: string, color: string) => void;
  isCreator?: boolean;
  boardMode?: "open" | "view_only";
  isCreatorOrOpen?: boolean;
}

export default function CardWrapper({
  card,
  children,
  onDelete,
  onColorChange,
  isCreator = false,
  boardMode = "open",
  isCreatorOrOpen = false,
}: CardWrapperProps) {
  const [hovered, setHovered] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [localColor, setLocalColor] = useState(card.card_color);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setLocalColor(card.card_color);
  }, [card.card_color]);

  // Permission rule: Board owner (creator) can edit/delete any card; visitors can only edit/delete their own cards
  const isMine = isMyCard(card);
  const canEditOrDelete = isCreator || isMine;
  const canDrag = isCreator; // Only the board creator can reorder cards

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card.id,
    disabled: !canDrag,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  async function handleColorChange(color: string) {
    if (!canEditOrDelete) return;
    const prevColor = localColor;
    setLocalColor(color);
    setShowColorPicker(false);
    onColorChange?.(card.id, color);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase
        .from("cards")
        .update({ card_color: color })
        .eq("id", card.id);
      if (error) throw error;
    } catch (err) {
      console.error("Failed to update card color:", err);
      setLocalColor(prevColor);
      onColorChange?.(card.id, prevColor);
      toast.error("Could not save card color");
    }
  }

  async function confirmDelete() {
    if (!canEditOrDelete || !onDelete || deleting) return;
    setDeleting(true);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.from("cards").delete().eq("id", card.id);
      if (error) throw error;

      removeMyCard(card.id);
      setShowDeleteModal(false);
      onDelete(card.id);
      toast.success("Card deleted");
    } catch (err) {
      console.error("Failed to delete card:", err);
      toast.error("Could not delete card from server");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="relative group"
    >
      <div
        className="muralis-card"
        style={{ "--card-bg": localColor } as React.CSSProperties}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => {
          setHovered(false);
          setShowColorPicker(false);
        }}
      >
        {/* Drag handle (only if user owns the card or is creator) */}
        {canDrag && (
          <div
            {...attributes}
            {...listeners}
            className="absolute top-2 left-2 p-1.5 rounded-md cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity z-10"
            style={{ color: "#A1A1AA" }}
            title="Drag to reorder"
          >
            <GripVertical size={14} />
          </div>
        )}

        {/* Action menu (Color Picker + Delete) — strictly for card author or creator */}
        {canEditOrDelete && (
          <div className="absolute top-2 right-2 flex gap-1 z-10 opacity-70 group-hover:opacity-100 transition-opacity">
            {/* Color picker toggle */}
            <button
              type="button"
              onClick={() => setShowColorPicker((v) => !v)}
              className="p-1.5 rounded-lg transition-colors hover:bg-white shadow-xs"
              style={{
                background: "rgba(255,255,255,0.85)",
                border: "1px solid #EAEAEF",
                color: "#71717A",
              }}
              title="Change your card color"
            >
              <Palette size={13} />
            </button>

            {/* Delete button */}
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              disabled={deleting}
              className="p-1.5 rounded-lg transition-colors hover:bg-red-50 hover:text-red-600 shadow-xs"
              style={{
                background: "rgba(255,255,255,0.85)",
                border: "1px solid #EAEAEF",
                color: "#71717A",
              }}
              title="Delete card"
            >
              <Trash2 size={13} />
            </button>
          </div>
        )}

        {/* Inline color picker popover */}
        <AnimatePresence>
          {showColorPicker && canEditOrDelete && (
            <motion.div
              className="absolute top-10 right-2 z-20 p-3 rounded-xl"
              style={{
                background: "#FFFFFF",
                border: "1px solid #EAEAEF",
                boxShadow: "0 8px 24px rgba(24,24,27,0.12)",
              }}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.15 }}
            >
              <ColorPicker value={localColor} onChange={handleColorChange} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Card content */}
        {children}
      </div>

      {/* Delete confirmation modal */}
      <Modal
        open={showDeleteModal}
        onClose={() => {
          if (!deleting) setShowDeleteModal(false);
        }}
        title="Delete card"
        maxWidth={400}
      >
        <p className="font-sans text-sm mb-5" style={{ color: "#71717A" }}>
          Are you sure you want to delete this card? This action cannot be undone.
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            disabled={deleting}
            onClick={() => setShowDeleteModal(false)}
            className="px-4 py-2 rounded-xl font-sans text-sm font-medium transition-colors"
            style={{
              background: "#F4F4F6",
              color: "#18181B",
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={confirmDelete}
            className="px-4 py-2 rounded-xl font-sans text-sm font-semibold transition-colors"
            style={{
              background: "#DC2626",
              color: "#FFFFFF",
              opacity: deleting ? 0.6 : 1,
            }}
          >
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </Modal>
    </div>
  );
}
