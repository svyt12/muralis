"use client";

import { useState, useEffect, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, X } from "lucide-react";
import toast from "react-hot-toast";
import Modal from "@/components/ui/Modal";
import ColorPicker from "@/components/cards/ColorPicker";
import { getSupabaseClient } from "@/lib/supabase";
import { checkContentModeration } from "@/lib/clientModeration";
import { loadAuthorName, saveAuthorName, getUserId, saveMyCard } from "@/lib/utils";
import type { Card } from "@/lib/types";

interface ImageComposerProps {
  open: boolean;
  onClose: () => void;
  boardId: string;
  boardSlug: string;
  nextOrderIndex: number;
  onCardCreated: (card: Card) => void;
}

export default function ImageComposer({
  open,
  onClose,
  boardId,
  boardSlug,
  nextOrderIndex,
  onCardCreated,
}: ImageComposerProps) {
  const [authorName, setAuthorName] = useState("");
  const [caption, setCaption] = useState("");
  const [cardColor, setCardColor] = useState("#FFFFFF");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [nameBlurred, setNameBlurred] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string>("");

  useEffect(() => {
    if (open) {
      setAuthorName(loadAuthorName());
      setCaption("");
      setCardColor("#FFFFFF");
      setFile(null);
      setPreview(null);
      setNameBlurred(false);
      setUploadProgress("");
    }
  }, [open]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const f = acceptedFiles[0];
    if (!f) return;
    setFile(f);
    const url = URL.createObjectURL(f);
    setPreview(url);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [] },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024, // 10MB
  });

  const canSubmit = authorName.trim().length > 0 && file !== null;

  async function handleSubmit() {
    if (!canSubmit || submitting || !file) return;
    setSubmitting(true);
    const name = authorName.trim();
    saveAuthorName(name);

    try {
      setUploadProgress("Checking content...");
      const mod = await checkContentModeration({
        authorName: name,
        body: caption.trim() || undefined,
        contextType: "card",
      });
      if (!mod.allowed) {
        setUploadProgress("");
        toast.error(mod.reason ?? "Your post was flagged as inappropriate.");
        return;
      }

      const supabase = getSupabaseClient();

      // Upload image to Supabase Storage
      setUploadProgress("Uploading image...");
      const ext = file.name.split(".").pop() ?? "jpg";
      const fileName = `${boardSlug}/${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("board-images")
        .upload(fileName, file, { contentType: file.type });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("board-images")
        .getPublicUrl(fileName);

      const imageUrl = urlData.publicUrl;

      setUploadProgress("Saving card...");

      const userId = getUserId();
      let res = await supabase
        .from("cards")
        .insert({
          board_id: boardId,
          type: "image",
          author_name: name,
          user_id: userId,
          image_url: imageUrl,
          body: caption.trim() || null,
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
            type: "image",
            author_name: name,
            image_url: imageUrl,
            body: caption.trim() || null,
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
      console.error("Failed to upload image card:", err);
      setUploadProgress("Upload failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add Image Card">
      <div className="space-y-4">
        {/* Author name */}
        <div>
          <label
            htmlFor="img-author-name"
            className="block text-xs font-sans font-medium mb-1.5"
            style={{ color: "#71717A" }}
          >
            Your Name *
          </label>
          <input
            id="img-author-name"
            type="text"
            placeholder="e.g. Alex"
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            onBlur={() => setNameBlurred(true)}
            className="w-full px-3 py-2.5 rounded-xl text-sm font-sans outline-none"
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

        {/* Dropzone */}
        {preview ? (
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={preview}
              alt="Preview"
              className="w-full rounded-xl object-cover"
              style={{ maxHeight: 240 }}
            />
            <button
              type="button"
              onClick={() => { setFile(null); setPreview(null); }}
              className="absolute top-2 right-2 p-1.5 rounded-full"
              style={{ background: "rgba(24,24,27,0.7)", color: "#FFFFFF" }}
            >
              <X size={14} />
            </button>
          </div>
        ) : (
          <div
            {...getRootProps()}
            className="flex flex-col items-center justify-center gap-2 py-8 rounded-xl cursor-pointer transition-all"
            style={{
              border: `2px dashed ${isDragActive ? "#7C6EF0" : "#EAEAEF"}`,
              background: isDragActive ? "#F3F0FF" : "#F9F9FB",
            }}
          >
            <input {...getInputProps()} id="img-file-input" />
            <Upload size={24} style={{ color: isDragActive ? "#7C6EF0" : "#A1A1AA" }} />
            <p className="font-sans text-sm text-center" style={{ color: "#71717A" }}>
              {isDragActive
                ? "Drop it!"
                : "Drag & drop an image, or click to browse"}
            </p>
            <p className="font-sans text-xs" style={{ color: "#A1A1AA" }}>
              Max 10MB · JPG, PNG, GIF, WebP
            </p>
          </div>
        )}

        {/* Caption */}
        <div>
          <label
            htmlFor="img-caption"
            className="block text-xs font-sans font-medium mb-1.5"
            style={{ color: "#71717A" }}
          >
            Caption <span style={{ color: "#A1A1AA" }}>(optional)</span>
          </label>
          <input
            id="img-caption"
            type="text"
            placeholder="A short caption..."
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl text-sm font-sans outline-none"
            style={{
              background: "#F9F9FB",
              border: "1px solid #EAEAEF",
              color: "#18181B",
            }}
          />
        </div>

        {/* Color picker */}
        <ColorPicker value={cardColor} onChange={setCardColor} />

        {/* Submit */}
        <div className="flex justify-end items-center gap-3 pt-1">
          {uploadProgress && (
            <p className="text-xs font-sans" style={{ color: "#71717A" }}>
              {uploadProgress}
            </p>
          )}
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
            {submitting ? "Uploading..." : "Post →"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
