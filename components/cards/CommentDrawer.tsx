"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, MessageCircle, Trash2, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import Modal from "@/components/ui/Modal";
import { getSupabaseClient } from "@/lib/supabase";
import { checkContentModeration } from "@/lib/clientModeration";
import {
  loadAuthorName,
  saveAuthorName,
  timeAgo,
  getUserId,
  hasCommentedCard,
  recordCardComment,
  removeCardCommentRecord,
} from "@/lib/utils";
import type { Card, Comment } from "@/lib/types";

interface CommentDrawerProps {
  card: Card | null;
  open: boolean;
  onClose: () => void;
  onCountChange?: (count: number) => void;
}

export default function CommentDrawer({
  card,
  open,
  onClose,
  onCountChange,
}: CommentDrawerProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(false);
  const [authorName, setAuthorName] = useState("");
  const [content, setContent] = useState("");
  const [nameBlurred, setNameBlurred] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [commentToDelete, setCommentToDelete] = useState<string | null>(null);
  const [deletingComment, setDeletingComment] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const userId = getUserId();

  const cardId = card?.id;

  useEffect(() => {
    setAuthorName(loadAuthorName());
  }, []);

  useEffect(() => {
    if (!open || !cardId) return;
    fetchComments();

    // Real-time subscription for this active card
    const supabase = getSupabaseClient();
    const channel = supabase
      .channel(`active_comments:${cardId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "comments",
          filter: `card_id=eq.${cardId}`,
        },
        (payload) => {
          const newComment = payload.new as Comment;
          setComments((prev) => {
            if (prev.some((c) => c.id === newComment.id)) return prev;
            const updated = [...prev, newComment];
            onCountChange?.(updated.length);
            return updated;
          });
          setTimeout(() => {
            listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
          }, 50);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "comments",
          filter: `card_id=eq.${cardId}`,
        },
        (payload) => {
          setComments((prev) => {
            const updated = prev.filter((c) => c.id !== payload.old.id);
            onCountChange?.(updated.length);
            return updated;
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, cardId]);

  async function fetchComments() {
    if (!cardId) return;
    setLoading(true);
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from("comments")
        .select("*")
        .eq("card_id", cardId)
        .order("created_at", { ascending: true });

      if (error) {
        console.error("Error fetching comments:", error);
      }
      const list = data ?? [];
      setComments(list);
      onCountChange?.(list.length);

      // Check if user already commented
      const userAlreadyCommented = list.some(
        (c: Comment) =>
          (c.user_id && c.user_id === userId) ||
          (authorName.trim() && c.author_name.toLowerCase() === authorName.trim().toLowerCase())
      );
      if (userAlreadyCommented) {
        recordCardComment(cardId);
      }
    } finally {
      setLoading(false);
      setTimeout(() => {
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
      }, 50);
    }
  }

  // Check if current user has already commented
  const userComment = comments.find(
    (c) =>
      (c.user_id && c.user_id === userId) ||
      (authorName.trim() && c.author_name.toLowerCase() === authorName.trim().toLowerCase())
  );
  const alreadyCommented = Boolean(userComment) || (card ? hasCommentedCard(card.id) : false);

  const canSubmit =
    !alreadyCommented &&
    authorName.trim().length > 0 &&
    content.trim().length > 0;

  async function handleSubmit() {
    if (!canSubmit || submitting || !card) return;
    setSubmitting(true);
    const name = authorName.trim();
    const text = content.trim();
    saveAuthorName(name);

    try {
      const mod = await checkContentModeration({
        authorName: name,
        body: text,
        contextType: "comment",
      });
      if (!mod.allowed) {
        toast.error(mod.reason ?? "Your comment was flagged as inappropriate.");
        setSubmitting(false);
        return;
      }
    } catch {
      toast.error("Unable to verify comment right now. Please try again.");
      setSubmitting(false);
      return;
    }

    // Optimistic comment
    const tempId = `temp-${Date.now()}`;
    const optimistic: Comment = {
      id: tempId,
      card_id: card.id,
      author_name: name,
      user_id: userId,
      content: text,
      created_at: new Date().toISOString(),
    };
    setComments((prev) => [...prev, optimistic]);
    setContent("");
    recordCardComment(card.id);
    onCountChange?.(comments.length + 1);

    try {
      const supabase = getSupabaseClient();
      let result = await supabase
        .from("comments")
        .insert({
          card_id: card.id,
          author_name: name,
          user_id: userId,
          content: text,
        })
        .select("*")
        .single();

      // Fallback without user_id if column not yet added in database
      if (result.error) {
        result = await supabase
          .from("comments")
          .insert({
            card_id: card.id,
            author_name: name,
            content: text,
          })
          .select("*")
          .single();
      }

      if (result.error) throw result.error;
      if (result.data) {
        setComments((prev) => prev.map((c) => (c.id === tempId ? result.data : c)));
      }
    } catch (err) {
      console.error("Failed to submit comment:", err);
      toast.error("Could not post comment. Please check database permissions.");
      setComments((prev) => prev.filter((c) => c.id !== tempId));
      removeCardCommentRecord(card.id);
      onCountChange?.(comments.length);
    } finally {
      setSubmitting(false);
    }
  }

  function handleDeleteComment(commentId: string) {
    if (!card || commentId.startsWith("temp-")) return;
    setCommentToDelete(commentId);
  }

  async function confirmDeleteComment() {
    if (!card || !commentToDelete || deletingComment) return;
    setDeletingComment(true);
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from("comments")
        .delete()
        .eq("id", commentToDelete)
        .select("id");

      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error("No comment row deleted (check Supabase RLS delete policy)");
      }

      const nextComments = comments.filter((c) => c.id !== commentToDelete);
      setComments(nextComments);
      removeCardCommentRecord(card.id);
      onCountChange?.(nextComments.length);
      setCommentToDelete(null);
      toast.success("Comment deleted");
    } catch (err) {
      console.error("Failed to delete comment:", err);
      toast.error("Could not delete comment from server");
      fetchComments();
    } finally {
      setDeletingComment(false);
    }
  }

  return (
    <>
      <AnimatePresence>
      {open && card ? (
        <div className="fixed inset-0 z-50 overflow-hidden pointer-events-none">
          {/* Backdrop - lightweight solid alpha without heavy GPU blur */}
          <motion.div
            className="fixed inset-0 pointer-events-auto"
            style={{ background: "rgba(24,24,27,0.3)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
          />

          {/* Drawer Panel */}
          <motion.div
            className="fixed top-0 right-0 bottom-0 w-full max-w-md bg-white shadow-2xl flex flex-col pointer-events-auto z-10"
            style={{ borderLeft: "1px solid #EAEAEF" }}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 350, damping: 32 }}
          >
          {/* Header */}
          <div
            className="flex items-center justify-between px-5 py-4 flex-shrink-0"
            style={{ borderBottom: "1px solid #EAEAEF" }}
          >
            <div className="flex items-center gap-2">
              <MessageCircle size={16} style={{ color: "#71717A" }} />
              <div>
                <span className="font-sans font-semibold text-sm" style={{ color: "#18181B" }}>
                  Comments
                  {comments.length > 0 && (
                    <span className="ml-1.5 text-xs font-normal" style={{ color: "#A1A1AA" }}>
                      ({comments.length})
                    </span>
                  )}
                </span>
                {card.title && (
                  <p className="font-serif text-xs text-zinc-500 truncate max-w-[240px]">
                    {card.title}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg transition-colors hover:bg-zinc-100"
              style={{ color: "#A1A1AA" }}
              aria-label="Close comment drawer"
            >
              <X size={18} />
            </button>
          </div>

          {/* Comments list */}
          <div
            ref={listRef}
            className="flex-1 overflow-y-auto px-5 py-4 smooth-scroll"
            style={{ minHeight: 0 }}
          >
            {loading ? (
              <div className="flex justify-center py-12">
                <div
                  className="w-5 h-5 rounded-full border-2 border-t-transparent animate-spin"
                  style={{ borderColor: "#EAEAEF", borderTopColor: "transparent" }}
                />
              </div>
            ) : comments.length === 0 ? (
              <div className="text-center py-16">
                <MessageCircle size={28} className="mx-auto mb-2 text-zinc-300" />
                <p className="font-sans text-sm font-medium" style={{ color: "#71717A" }}>
                  No comments yet
                </p>
                <p className="font-sans text-xs text-zinc-400 mt-0.5">
                  Be the first to share your thoughts on this card.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {comments.map((comment) => {
                  const isMyComment =
                    (comment.user_id && comment.user_id === userId) ||
                    (authorName.trim() &&
                      comment.author_name.toLowerCase() === authorName.trim().toLowerCase());

                  return (
                    <div key={comment.id} className="group relative">
                      <div className="flex items-baseline justify-between mb-1">
                        <div className="flex items-baseline gap-2">
                          <span
                            className="font-sans font-semibold text-xs"
                            style={{ color: "#18181B" }}
                          >
                            {comment.author_name}
                          </span>
                          {isMyComment && (
                            <span
                              className="font-sans text-[10px] px-1.5 py-0.5 rounded-full"
                              style={{ background: "#E4F5EC", color: "#166534" }}
                            >
                              You
                            </span>
                          )}
                          <span
                            className="font-sans text-xs"
                            style={{ color: "#A1A1AA" }}
                          >
                            {timeAgo(comment.created_at)}
                          </span>
                        </div>

                        {/* Delete my comment option */}
                        {isMyComment && (
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(comment.id)}
                            className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:text-red-500"
                            style={{ color: "#A1A1AA" }}
                            title="Delete your comment"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                      <p
                        className="font-sans text-sm leading-relaxed"
                        style={{ color: "#3F3F46" }}
                      >
                        {comment.content}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Input area */}
          <div
            className="px-5 py-4 flex-shrink-0"
            style={{ borderTop: "1px solid #EAEAEF", background: "#FFFFFF" }}
          >
            {alreadyCommented ? (
              <div
                className="p-3.5 rounded-xl flex items-start gap-2.5"
                style={{
                  background: "#F4FBF7",
                  border: "1px solid #D1F2DF",
                }}
              >
                <CheckCircle2 size={16} className="mt-0.5 flex-shrink-0" style={{ color: "#15803D" }} />
                <div>
                  <p className="font-sans text-xs font-semibold" style={{ color: "#166534" }}>
                    You commented on this card
                  </p>
                  <p className="font-sans text-[11px] mt-0.5" style={{ color: "#4B7A5C" }}>
                    Each user can post one comment per card. To write a different comment, delete your existing comment above.
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Author name */}
                <div className="mb-2">
                  <input
                    type="text"
                    placeholder="Your name *"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    onBlur={() => setNameBlurred(true)}
                    className="w-full px-3 py-2 rounded-lg text-sm font-sans outline-none"
                    style={{
                      background: "#F9F9FB",
                      border: `1px solid ${nameBlurred && !authorName.trim() ? "#EF4444" : "#EAEAEF"}`,
                      color: "#18181B",
                    }}
                  />
                  {nameBlurred && !authorName.trim() && (
                    <p className="text-xs mt-1" style={{ color: "#EF4444" }}>
                      Name is required to comment.
                    </p>
                  )}
                </div>

                {/* Comment text + send */}
                <div className="flex gap-2">
                  <textarea
                    placeholder="Write a comment (1 comment allowed per card)..."
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSubmit();
                      }
                    }}
                    rows={2}
                    className="flex-1 px-3 py-2 rounded-lg text-sm font-sans outline-none resize-none"
                    style={{
                      background: "#F9F9FB",
                      border: "1px solid #EAEAEF",
                      color: "#18181B",
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={!canSubmit || submitting}
                    className="p-2.5 rounded-lg transition-colors self-end"
                    style={{
                      background: canSubmit ? "#18181B" : "#EAEAEF",
                      color: canSubmit ? "#FFFFFF" : "#A1A1AA",
                      cursor: canSubmit ? "pointer" : "not-allowed",
                    }}
                    aria-label="Submit comment"
                  >
                    <Send size={15} />
                  </button>
                </div>
              </>
            )}
          </div>
        </motion.div>
      </div>
    ) : null}
  </AnimatePresence>

      {/* Delete comment confirmation modal */}
      <Modal
        open={Boolean(commentToDelete)}
        onClose={() => {
          if (!deletingComment) setCommentToDelete(null);
        }}
        title="Delete comment"
        maxWidth={380}
      >
        <p className="font-sans text-sm mb-5" style={{ color: "#71717A" }}>
          Are you sure you want to delete your comment? This action cannot be undone.
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            disabled={deletingComment}
            onClick={() => setCommentToDelete(null)}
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
            disabled={deletingComment}
            onClick={confirmDeleteComment}
            className="px-4 py-2 rounded-xl font-sans text-sm font-semibold transition-colors"
            style={{
              background: "#DC2626",
              color: "#FFFFFF",
              opacity: deletingComment ? 0.6 : 1,
            }}
          >
            {deletingComment ? "Deleting..." : "Delete"}
          </button>
        </div>
      </Modal>
    </>
  );
}
