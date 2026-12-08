import type { ModerationInput } from "@/lib/moderation";

export interface ClientModerationResponse {
  allowed: boolean;
  reason?: string;
}

export async function checkContentModeration(
  input: ModerationInput
): Promise<ClientModerationResponse> {
  try {
    const res = await fetch("/api/moderate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });

    const data = (await res.json()) as { allowed?: boolean; reason?: string };

    if (!res.ok || data.allowed === false) {
      return {
        allowed: false,
        reason: data.reason ?? "Your post was flagged as inappropriate and cannot be published.",
      };
    }

    return { allowed: true };
  } catch (err) {
    console.error("Moderation request failed:", err);
    return {
      allowed: false,
      reason: "Unable to verify content right now. Please try again.",
    };
  }
}
