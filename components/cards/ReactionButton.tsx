"use client";

import { useState, useEffect } from "react";
import { Heart } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { getSupabaseClient } from "@/lib/supabase";
import { getUserId, hasLikedCard, setCardLiked } from "@/lib/utils";

interface ReactionButtonProps {
  cardId: string;
  initialCount: number;
  onReactionChange?: (delta: number) => void;
}

export default function ReactionButton({
  cardId,
  initialCount,
  onReactionChange,
}: ReactionButtonProps) {
  const [isLiked, setIsLiked] = useState(false);
  const [popping, setPopping] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // 1. Initial local check from localStorage
    const localLiked = hasLikedCard(cardId);
    setIsLiked(localLiked);

    // 2. Sync with Supabase for this device/user
    async function checkServerLike() {
      try {
        const userId = getUserId();
        const supabase = getSupabaseClient();
        const { data, error } = await supabase
          .from("reactions")
          .select("id")
          .eq("card_id", cardId)
          .eq("user_id", userId)
          .maybeSingle();

        if (!error && data) {
          setIsLiked(true);
          setCardLiked(cardId, true);
          if (typeof window !== "undefined") {
            localStorage.setItem(`muralis_reaction_${cardId}`, data.id);
          }
        }
      } catch {
        // Fallback to localStorage state if column or query is unavailable
      }
    }

    checkServerLike();
  }, [cardId]);

  async function handleToggleLike() {
    if (loading) return;
    setLoading(true);

    const userId = getUserId();
    const supabase = getSupabaseClient();

    if (!isLiked) {
      // --- LIKE (+1) ---
      setIsLiked(true);
      setCardLiked(cardId, true);
      setPopping(true);
      onReactionChange?.(1);
      setTimeout(() => setPopping(false), 400);

      try {
        // 1. Insert with user_id
        let res = await supabase
          .from("reactions")
          .insert({ card_id: cardId, user_id: userId })
          .select("id")
          .single();

        // 2. Fallback without user_id if column missing
        if (res.error) {
          res = await supabase
            .from("reactions")
            .insert({ card_id: cardId })
            .select("id")
            .single();
        }

        if (res.error) throw res.error;

        if (res.data?.id && typeof window !== "undefined") {
          localStorage.setItem(`muralis_reaction_${cardId}`, res.data.id);
        }
      } catch (err) {
        console.error("Failed to like card:", err);
        toast.error("Could not record like in database");
        // Rollback
        setIsLiked(false);
        setCardLiked(cardId, false);
        onReactionChange?.(-1);
      } finally {
        setLoading(false);
      }
    } else {
      // --- UNLIKE (-1) ---
      setIsLiked(false);
      setCardLiked(cardId, false);
      onReactionChange?.(-1);

      const savedReactionId =
        typeof window !== "undefined"
          ? localStorage.getItem(`muralis_reaction_${cardId}`)
          : null;

      try {
        let deleted = false;

        // 1. If we have the exact reaction ID, delete by ID (most reliable)
        if (savedReactionId) {
          const { error } = await supabase
            .from("reactions")
            .delete()
            .eq("id", savedReactionId);
          if (!error) deleted = true;
          if (typeof window !== "undefined") {
            localStorage.removeItem(`muralis_reaction_${cardId}`);
          }
        }

        // 2. Otherwise delete by card_id + user_id
        if (!deleted) {
          const { error } = await supabase
            .from("reactions")
            .delete()
            .eq("card_id", cardId)
            .eq("user_id", userId);
          if (!error) deleted = true;
        }

        // 3. Fallback: delete latest reaction on this card
        if (!deleted) {
          const { data: latest } = await supabase
            .from("reactions")
            .select("id")
            .eq("card_id", cardId)
            .limit(1)
            .maybeSingle();

          if (latest) {
            await supabase.from("reactions").delete().eq("id", latest.id);
          }
        }
      } catch (err) {
        console.error("Failed to unlike card:", err);
        // Rollback
        setIsLiked(true);
        setCardLiked(cardId, true);
        onReactionChange?.(1);
      } finally {
        setLoading(false);
      }
    }
  }

  return (
    <button
      type="button"
      onClick={handleToggleLike}
      disabled={loading}
      className="flex items-center gap-1.5 px-2.5 py-1 rounded-full transition-all font-sans text-xs select-none"
      style={{
        color: isLiked ? "#EF4444" : "#A1A1AA",
        background: isLiked ? "rgba(239,68,68,0.09)" : "transparent",
      }}
      onMouseEnter={(e) => {
        if (!isLiked) {
          e.currentTarget.style.background = "rgba(239,68,68,0.08)";
          e.currentTarget.style.color = "#EF4444";
        }
      }}
      onMouseLeave={(e) => {
        if (!isLiked) {
          e.currentTarget.style.background = "transparent";
          e.currentTarget.style.color = "#A1A1AA";
        }
      }}
      title={isLiked ? "Unlike this card" : "Like this card (once per user)"}
      aria-label={isLiked ? `Liked (${initialCount}). Click to unlike.` : `Like (${initialCount}).`}
    >
      <AnimatePresence mode="wait">
        <motion.span
          key={popping ? "pop" : isLiked ? "liked" : "unliked"}
          initial={{ scale: popping ? 0.6 : 1 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 600, damping: 15 }}
        >
          <Heart
            size={13}
            fill={isLiked ? "#EF4444" : "none"}
            stroke={isLiked ? "#EF4444" : "currentColor"}
            style={{ transition: "all 0.2s" }}
          />
        </motion.span>
      </AnimatePresence>
      <span>{initialCount > 0 ? initialCount : ""}</span>
    </button>
  );
}
