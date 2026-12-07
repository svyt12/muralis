export interface Board {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  cover_image_url: string | null;
  mode: "open" | "view_only";
  created_at: string;
}

export interface Card {
  id: string;
  board_id: string;
  type: "text" | "image" | "section";
  author_name: string;
  title: string | null;
  body: string | null;
  image_url: string | null;
  card_color: string;
  order_index: number;
  section_label: string | null;
  created_at: string;
  // Client-side only: reaction count and comment count
  reaction_count?: number;
  comment_count?: number;
}

export interface Reaction {
  id: string;
  card_id: string;
  user_id?: string;
  created_at: string;
}

export interface Comment {
  id: string;
  card_id: string;
  author_name: string;
  user_id?: string;
  content: string;
  created_at: string;
}

export type ViewMode = "stream" | "moodboard" | "leaderboard";

export const PASTEL_COLORS: { label: string; value: string }[] = [
  { label: "Crisp White", value: "#FFFFFF" },
  { label: "Pastel Peach", value: "#FDECE4" },
  { label: "Pastel Buttercream", value: "#FDF6D8" },
  { label: "Pastel Mint", value: "#E4F5EC" },
  { label: "Pastel Sky", value: "#E4F1FD" },
  { label: "Pastel Lilac", value: "#EFE6FD" },
];
