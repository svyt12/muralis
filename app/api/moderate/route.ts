import { NextRequest, NextResponse } from "next/server";
import { serverQueue, QueueFullError } from "@/lib/serverQueue";
import { moderateContent, type ModerationInput } from "@/lib/moderation";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ModerationInput;

    const result = await serverQueue.enqueue(async () => {
      return moderateContent({
        authorName: typeof body.authorName === "string" ? body.authorName : undefined,
        title: typeof body.title === "string" ? body.title : undefined,
        body: typeof body.body === "string" ? body.body : undefined,
        contextType: body.contextType,
      });
    });

    if (!result.allowed) {
      return NextResponse.json(
        {
          allowed: false,
          reason: result.reason ?? "Content flagged as inappropriate.",
          source: result.source,
          queue: serverQueue.getStats(),
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      allowed: true,
      source: result.source,
      queue: serverQueue.getStats(),
    });
  } catch (err) {
    if (err instanceof QueueFullError) {
      return NextResponse.json(
        {
          allowed: false,
          reason: err.message,
          queue: serverQueue.getStats(),
        },
        { status: 503 }
      );
    }

    console.error("Moderation route error:", err);
    return NextResponse.json(
      {
        allowed: false,
        reason: "Could not process request. Please try again.",
      },
      { status: 500 }
    );
  }
}
