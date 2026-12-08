/**
 * Generate a URL-friendly slug from a title + random suffix.
 */
export function generateSlug(title?: string): string {
  const base = title
    ? title
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .slice(0, 40)
    : "board";
  const suffix = Math.random().toString(36).slice(2, 8);
  return `${base}-${suffix}`;
}

/**
 * Get or generate a persistent anonymous user ID for this browser device.
 */
export function getUserId(): string {
  if (typeof window !== "undefined") {
    let id = localStorage.getItem("muralis_user_id");
    if (!id) {
      id = "usr_" + Math.random().toString(36).slice(2, 9) + "_" + Date.now().toString(36);
      localStorage.setItem("muralis_user_id", id);
    }
    return id;
  }
  return "usr_server";
}

/**
 * Recent board interface for returning visitors without accounts.
 */
export interface RecentBoard {
  id: string;
  slug: string;
  title: string;
  updatedAt: string;
}

/**
 * Save board to recent boards in localStorage.
 */
export function saveRecentBoard(board: { id: string; slug: string; title: string }): void {
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem("muralis_recent_boards");
      const list: RecentBoard[] = raw ? JSON.parse(raw) : [];
      const filtered = list.filter((b) => b.id !== board.id && b.slug !== board.slug);
      filtered.unshift({
        id: board.id,
        slug: board.slug,
        title: board.title || "Untitled Board",
        updatedAt: new Date().toISOString(),
      });
      localStorage.setItem("muralis_recent_boards", JSON.stringify(filtered.slice(0, 8)));
    } catch {}
  }
}

/**
 * Load recent boards list from localStorage.
 */
export function getRecentBoards(): RecentBoard[] {
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem("muralis_recent_boards");
      return raw ? JSON.parse(raw) : [];
    } catch {}
  }
  return [];
}

/**
 * Remove a board from recent boards in localStorage.
 */
export function removeRecentBoard(boardId: string): void {
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem("muralis_recent_boards");
      const list: RecentBoard[] = raw ? JSON.parse(raw) : [];
      const filtered = list.filter((b) => b.id !== boardId);
      localStorage.setItem("muralis_recent_boards", JSON.stringify(filtered));
    } catch {}
  }
}

/**
 * Save author name to localStorage.
 */
export function saveAuthorName(name: string): void {
  if (typeof window !== "undefined") {
    localStorage.setItem("muralis_author_name", name.trim());
  }
}

/**
 * Load saved author name from localStorage.
 */
export function loadAuthorName(): string {
  if (typeof window !== "undefined") {
    return localStorage.getItem("muralis_author_name") ?? "";
  }
  return "";
}

/**
 * Check if the user has liked a given card locally.
 */
export function hasLikedCard(cardId: string): boolean {
  if (typeof window !== "undefined") {
    const raw = localStorage.getItem("muralis_liked_cards");
    const list: string[] = raw ? JSON.parse(raw) : [];
    return list.includes(cardId);
  }
  return false;
}

/**
 * Record or remove a like for a card in localStorage.
 */
export function setCardLiked(cardId: string, liked: boolean): void {
  if (typeof window !== "undefined") {
    const raw = localStorage.getItem("muralis_liked_cards");
    let list: string[] = raw ? JSON.parse(raw) : [];
    if (liked) {
      if (!list.includes(cardId)) list.push(cardId);
    } else {
      list = list.filter((id) => id !== cardId);
    }
    localStorage.setItem("muralis_liked_cards", JSON.stringify(list));
  }
}

/**
 * Check if the user has commented on a given card locally.
 */
export function hasCommentedCard(cardId: string): boolean {
  if (typeof window !== "undefined") {
    const raw = localStorage.getItem("muralis_commented_cards");
    const list: string[] = raw ? JSON.parse(raw) : [];
    return list.includes(cardId);
  }
  return false;
}

/**
 * Record that the user commented on a card in localStorage.
 */
export function recordCardComment(cardId: string): void {
  if (typeof window !== "undefined") {
    const raw = localStorage.getItem("muralis_commented_cards");
    const list: string[] = raw ? JSON.parse(raw) : [];
    if (!list.includes(cardId)) {
      list.push(cardId);
      localStorage.setItem("muralis_commented_cards", JSON.stringify(list));
    }
  }
}

/**
 * Remove comment record if a comment was deleted.
 */
export function removeCardCommentRecord(cardId: string): void {
  if (typeof window !== "undefined") {
    const raw = localStorage.getItem("muralis_commented_cards");
    let list: string[] = raw ? JSON.parse(raw) : [];
    list = list.filter((id) => id !== cardId);
    localStorage.setItem("muralis_commented_cards", JSON.stringify(list));
  }
}

/**
 * Record a card ID as created by this user/browser.
 */
export function saveMyCard(cardId: string): void {
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem("muralis_my_cards");
      const list: string[] = raw ? JSON.parse(raw) : [];
      if (!list.includes(cardId)) {
        list.push(cardId);
        localStorage.setItem("muralis_my_cards", JSON.stringify(list));
      }
    } catch {}
  }
}

/**
 * Remove a card ID from this user's cards.
 */
export function removeMyCard(cardId: string): void {
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem("muralis_my_cards");
      let list: string[] = raw ? JSON.parse(raw) : [];
      list = list.filter((id) => id !== cardId);
      localStorage.setItem("muralis_my_cards", JSON.stringify(list));
    } catch {}
  }
}

/**
 * Check if a card belongs to the current browser/user.
 */
export function isMyCard(card: { id: string; author_name?: string; user_id?: string | null }): boolean {
  if (typeof window !== "undefined") {
    // 1. Check local device cards list
    try {
      const raw = localStorage.getItem("muralis_my_cards");
      const list: string[] = raw ? JSON.parse(raw) : [];
      if (list.includes(card.id)) return true;
    } catch {}

    // 2. Check user_id
    const myUserId = getUserId();
    if (card.user_id && card.user_id === myUserId) return true;

    // 3. Check author_name
    const myName = loadAuthorName().trim().toLowerCase();
    if (myName && card.author_name && card.author_name.trim().toLowerCase() === myName) {
      return true;
    }
  }
  return false;
}

/**
 * Save board creator token to localStorage.
 */
export function saveCreatorToken(boardId: string): void {
  if (typeof window !== "undefined") {
    const tokens: string[] = JSON.parse(
      localStorage.getItem("muralis_creator_tokens") ?? "[]"
    );
    if (!tokens.includes(boardId)) {
      tokens.push(boardId);
      localStorage.setItem("muralis_creator_tokens", JSON.stringify(tokens));
    }
  }
}

/**
 * Check if current device is the creator of a board.
 */
export function isCreator(boardId: string): boolean {
  if (typeof window !== "undefined") {
    const tokens: string[] = JSON.parse(
      localStorage.getItem("muralis_creator_tokens") ?? "[]"
    );
    return tokens.includes(boardId);
  }
  return false;
}

/**
 * Save preferred view mode per board.
 */
export function saveViewMode(slug: string, mode: string): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(`muralis_view_${slug}`, mode);
  }
}

/**
 * Load preferred view mode per board.
 */
export function loadViewMode(slug: string): string {
  if (typeof window !== "undefined") {
    const saved = localStorage.getItem(`muralis_view_${slug}`);
    // If older storage had "columns", upgrade it to "leaderboard"
    if (saved === "columns") return "leaderboard";
    return saved ?? "stream";
  }
  return "stream";
}

/**
 * Format a timestamp as a friendly relative time string.
 */
export function timeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diff = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/**
 * Generate evenly spaced order_index values for reordering.
 */
export function getNewOrderIndex(
  items: { order_index: number }[],
  targetIndex: number
): number {
  if (items.length === 0) return 1000;
  if (targetIndex === 0) return items[0].order_index - 1000;
  if (targetIndex >= items.length) return items[items.length - 1].order_index + 1000;
  const before = items[targetIndex - 1].order_index;
  const after = items[targetIndex].order_index;
  return (before + after) / 2;
}
