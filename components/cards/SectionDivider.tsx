"use client";

import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Pencil, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { getSupabaseClient } from "@/lib/supabase";
import type { Card } from "@/lib/types";

interface SectionDividerProps {
  card: Card;
  isCreator?: boolean;
  onDelete?: (id: string) => void;
  onUpdateLabel?: (id: string, label: string | null) => void;
}

export default function SectionDivider({
  card,
  isCreator = false,
  onDelete,
  onUpdateLabel,
}: SectionDividerProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(card.section_label ?? "");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card.id,
    disabled: !isCreator,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  async function saveLabel() {
    if (!isCreator || saving) return;
    const trimmed = draft.trim();
    const nextLabel = trimmed.length > 0 ? trimmed : null;
    setEditing(false);

    if (nextLabel === (card.section_label ?? null)) return;

    onUpdateLabel?.(card.id, nextLabel);
    setSaving(true);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase
        .from("cards")
        .update({ section_label: nextLabel })
        .eq("id", card.id);
      if (error) throw error;
    } catch (err) {
      console.error("Failed to update section label:", err);
      toast.error("Could not update section label");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!isCreator || !onDelete || deleting) return;
    const confirmed = window.confirm("Delete this section divider?");
    if (!confirmed) return;

    setDeleting(true);
    onDelete(card.id);
    toast.success("Section deleted");

    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.from("cards").delete().eq("id", card.id);
      if (error) throw error;
    } catch (err) {
      console.error("Failed to delete section:", err);
      toast.error("Could not delete section from server");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="group flex items-center gap-3 py-2 w-full"
    >
      {isCreator && (
        <div
          {...attributes}
          {...listeners}
          className="p-1 rounded-md cursor-grab active:cursor-grabbing opacity-60 group-hover:opacity-100 transition-opacity"
          style={{ color: "#A1A1AA" }}
          title="Drag to reorder section"
        >
          <GripVertical size={13} />
        </div>
      )}

      <div className="flex-1 h-px" style={{ background: "#EAEAEF" }} />

      {editing && isCreator ? (
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={saveLabel}
          onKeyDown={(e) => {
            if (e.key === "Enter") saveLabel();
            if (e.key === "Escape") {
              setDraft(card.section_label ?? "");
              setEditing(false);
            }
          }}
          placeholder="Section label (leave blank to clear)"
          autoFocus
          className="font-sans text-xs font-semibold uppercase tracking-widest text-center bg-white border border-zinc-200 rounded-md px-2 py-0.5 outline-none focus:border-zinc-400"
          style={{ color: "#18181B", letterSpacing: "0.12em", minWidth: 160 }}
        />
      ) : (
        card.section_label && (
          <span
            onClick={() => {
              if (!isCreator) return;
              setDraft(card.section_label ?? "");
              setEditing(true);
            }}
            className={`font-sans text-xs font-semibold uppercase tracking-widest whitespace-nowrap px-1 ${
              isCreator ? "cursor-pointer hover:text-zinc-700 transition-colors" : ""
            }`}
            style={{ color: "#A1A1AA", letterSpacing: "0.12em" }}
            title={isCreator ? "Click to edit section label" : undefined}
          >
            {card.section_label}
          </span>
        )
      )}

      <div className="flex-1 h-px" style={{ background: "#EAEAEF" }} />

      {isCreator && !editing && (
        <div className="flex items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={() => {
              setDraft(card.section_label ?? "");
              setEditing(true);
            }}
            className="p-1 rounded-md hover:bg-white transition-colors"
            style={{ color: "#71717A" }}
            title="Edit section label"
            aria-label="Edit section label"
          >
            <Pencil size={12} />
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="p-1 rounded-md hover:bg-red-50 hover:text-red-600 transition-colors"
            style={{ color: "#71717A" }}
            title="Delete section"
            aria-label="Delete section"
          >
            <Trash2 size={12} />
          </button>
        </div>
      )}
    </div>
  );
}
