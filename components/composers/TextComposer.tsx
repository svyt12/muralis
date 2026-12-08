"use client";

import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import Modal from "@/components/ui/Modal";
import ColorPicker from "@/components/cards/ColorPicker";
import { getSupabaseClient } from "@/lib/supabase";
import { checkContentModeration } from "@/lib/clientModeration";
import { loadAuthorName, saveAuthorName, getUserId, saveMyCard } from "@/lib/utils";
import type { Card } from "@/lib/types";

interface TextComposerProps {
  open: boolean;
  onClose: () => void;
  boardId: string;
  nextOrderIndex: number;
  onCardCreated: (card: Card) => void;
}

export default function TextComposer({
  open,
  onClose,
  boardId,
  nextOrderIndex,
  onCardCreated,
}: TextComposerProps) {
  const [authorName, setAuthorName] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [cardColor, setCardColor] = useState("#FFFFFF");
  const [submitting, setSubmitting] = useState(false);
  const [nameBlurred, setNameBlurred] = useState(false);

  useEffect(() => {
    if (open) {
      setAuthorName(loadAuthorName());
      setTitle("");
      setBody("");
      setCardColor("#FFFFFF");
      setNameBlurred(false);
    }
  }, [open]);

  const canSubmit = authorName.trim().length > 0 && body.trim().length > 0;

  async function handleSubmit() {
    if (!canSubmit || submitting) return;
    setSubmitting(true);
    const name = authorName.trim();
    saveAuthorName(name);

    try {
      const mod = await checkContentModeration({
        authorName: name,
        title: title.trim() || undefined,
        body: body.trim(),
        contextType: "card",
      });
      if (!mod.allowed) {
        toast.error(mod.reason ?? "Your post was flagged as inappropriate.");
        return;
      }

      const supabase = getSupabaseClient();
      const userId = getUserId();
      let res = await supabase
        .from("cards")
        .insert({
          board_id: boardId,
          type: "text",
          author_name: name,
          user_id: userId,
          title: title.trim() || null,
          body: body.trim(),
          card_color: cardColor,
          order_index: nextOrderIndex,
        })
        .select("*")
        .single();

      if (res.error) {
        // Fallback without user_id if column not in cards table
        res = await supabase
          .from("cards")
          .insert({
            board_id: boardId,
            type: "text",
            author_name: name,
            title: title.trim() || null,
            body: body.trim(),
            card_color: cardColor,
            order_index: nextOrderIndex,
          })
          .select("*")
          .single();
      }

      if (res.error) throw res.error;
      if (res.data) {
        saveMyCard(res.data.id);
        onCardCreated({ ...res.data, reaction_count: 0, comment_count: 0 });
      }
      onClose();
    } catch (err) {
      console.error("Failed to create card:", err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add Text Card">
      <div className="space-y-4">
        {/* Author name */}
        <div>
          <label
            htmlFor="text-author-name"
            className="block text-xs font-sans font-medium mb-1.5"
            style={{ color: "#71717A" }}
          >
            Your Name *
          </label>
          <input
            id="text-author-name"
            type="text"
            placeholder="e.g. Alex"
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            onBlur={() => setNameBlurred(true)}
            className="w-full px-3 py-2.5 rounded-xl text-sm font-sans outline-none transition-shadow"
            style={{
              background: "#F9F9FB",
              border: `1px solid ${nameBlurred && !authorName.trim() ? "#EF4444" : "#EAEAEF"}`,
              color: "#18181B",
            }}
            autoComplete="name"
          />
          {nameBlurred && !authorName.trim() && (
            <p className="text-xs mt-1" style={{ color: "#EF4444" }}>
              Your name is required.
            </p>
          )}
        </div>

        {/* Title (optional) */}
        <div>
          <label
            htmlFor="text-title"
            className="block text-xs font-sans font-medium mb-1.5"
            style={{ color: "#71717A" }}
          >
            Title <span style={{ color: "#A1A1AA" }}>(optional)</span>
          </label>
          <input
            id="text-title"
            type="text"
            placeholder="A short headline..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl text-sm font-sans outline-none"
            style={{
              background: "#F9F9FB",
              border: "1px solid #EAEAEF",
              color: "#18181B",
            }}
          />
        </div>

        {/* Body */}
        <div>
          <label
            htmlFor="text-body"
            className="block text-xs font-sans font-medium mb-1.5"
            style={{ color: "#71717A" }}
          >
            Text *
          </label>
          <textarea
            id="text-body"
            placeholder="Write something..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={5}
            className="w-full px-3 py-2.5 rounded-xl text-sm font-sans outline-none resize-none"
            style={{
              background: "#F9F9FB",
              border: "1px solid #EAEAEF",
              color: "#18181B",
              lineHeight: "1.6",
            }}
          />
        </div>

        {/* Color picker */}
        <ColorPicker value={cardColor} onChange={setCardColor} />

        {/* Submit */}
        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit || submitting}
            className="px-5 py-2.5 rounded-xl font-sans font-semibold text-sm transition-all"
            style={{
              background: canSubmit && !submitting ? "#18181B" : "#EAEAEF",
              color: canSubmit && !submitting ? "#FFFFFF" : "#A1A1AA",
              cursor: canSubmit && !submitting ? "pointer" : "not-allowed",
            }}
          >
            {submitting ? "Posting..." : "Post →"}
          </button>
        </div>

        {!canSubmit && (authorName.trim() || nameBlurred) && (
          <p className="text-xs text-center" style={{ color: "#A1A1AA" }}>
            {!authorName.trim()
              ? "Add your name to post."
              : "Add some text to post."}
          </p>
        )}
      </div>
    </Modal>
  );
}
