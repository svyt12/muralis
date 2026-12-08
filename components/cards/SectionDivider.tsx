"use client";

import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Pencil, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import Modal from "@/components/ui/Modal";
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
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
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

  function openEdit() {
    if (!isCreator) return;
    setDraft(card.section_label ?? "");
    setShowEditModal(true);
  }

  async function saveLabel(nextValue?: string | null) {
    if (!isCreator || saving) return;
    const raw = nextValue !== undefined ? nextValue : draft;
    const trimmed = raw ? raw.trim() : "";
    const nextLabel = trimmed.length > 0 ? trimmed : null;

    if (nextLabel === (card.section_label ?? null)) {
      setShowEditModal(false);
      return;
    }

    setSaving(true);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase
        .from("cards")
        .update({ section_label: nextLabel })
        .eq("id", card.id);
      if (error) throw error;

      onUpdateLabel?.(card.id, nextLabel);
      setShowEditModal(false);
      toast.success(nextLabel ? "Section label updated" : "Section label cleared");
    } catch (err) {
      console.error("Failed to update section label:", err);
      toast.error("Could not update section label");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!isCreator || !onDelete || deleting) return;
    setDeleting(true);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.from("cards").delete().eq("id", card.id);
      if (error) throw error;

      setShowDeleteModal(false);
      onDelete(card.id);
      toast.success("Section deleted");
    } catch (err) {
      console.error("Failed to delete section:", err);
      toast.error("Could not delete section from server");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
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

        {card.section_label && (
          <span
            onClick={openEdit}
            className={`font-sans text-xs font-semibold uppercase tracking-widest whitespace-nowrap px-1 ${
              isCreator ? "cursor-pointer hover:text-zinc-700 transition-colors" : ""
            }`}
            style={{ color: "#A1A1AA", letterSpacing: "0.12em" }}
            title={isCreator ? "Click to edit section label" : undefined}
          >
            {card.section_label}
          </span>
        )}

        <div className="flex-1 h-px" style={{ background: "#EAEAEF" }} />

        {isCreator && (
          <div className="flex items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={openEdit}
              className="p-1 rounded-md hover:bg-white transition-colors"
              style={{ color: "#71717A" }}
              title="Edit section label"
              aria-label="Edit section label"
            >
              <Pencil size={12} />
            </button>
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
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

      {/* Edit section label modal */}
      <Modal
        open={showEditModal}
        onClose={() => {
          if (!saving) setShowEditModal(false);
        }}
        title="Edit section label"
        maxWidth={420}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveLabel();
          }}
        >
          <label
            className="block font-sans text-xs font-medium mb-1.5"
            style={{ color: "#71717A" }}
          >
            Section label (leave blank for a plain divider line)
          </label>
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="e.g. Inspiration, Ideas, Week 1"
            autoFocus
            disabled={saving}
            className="w-full px-3.5 py-2.5 rounded-xl font-sans text-sm outline-none transition-colors mb-5"
            style={{
              background: "#F9F9FB",
              border: "1px solid #EAEAEF",
              color: "#18181B",
            }}
          />
          <div className="flex items-center justify-between gap-2">
            <div>
              {card.section_label && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveLabel(null)}
                  className="px-3 py-2 rounded-xl font-sans text-xs font-medium transition-colors hover:bg-red-50"
                  style={{ color: "#DC2626" }}
                >
                  Remove label
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setShowEditModal(false)}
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
                disabled={saving}
                className="px-4 py-2 rounded-xl font-sans text-sm font-semibold transition-colors"
                style={{
                  background: "#18181B",
                  color: "#FFFFFF",
                  opacity: saving ? 0.6 : 1,
                }}
              >
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Delete section confirmation modal */}
      <Modal
        open={showDeleteModal}
        onClose={() => {
          if (!deleting) setShowDeleteModal(false);
        }}
        title="Delete section"
        maxWidth={400}
      >
        <p className="font-sans text-sm mb-5" style={{ color: "#71717A" }}>
          Are you sure you want to delete{" "}
          {card.section_label ? (
            <span className="font-semibold" style={{ color: "#18181B" }}>
              &ldquo;{card.section_label}&rdquo;
            </span>
          ) : (
            "this section divider"
          )}
          ? This action cannot be undone.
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
    </>
  );
}
