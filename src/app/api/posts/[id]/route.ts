import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { verifySameOrigin } from "@/lib/security";
import { invalidateServerCache } from "@/lib/server-cache";

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  try {
    if (!verifySameOrigin(req)) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

    // authorId in the filter means only the author's own post can ever match
    const result = await prisma.post.deleteMany({ where: { id: params.id, authorId: user.id } });
    if (result.count === 0) return NextResponse.json({ error: "Post not found." }, { status: 404 });

    invalidateServerCache("posts:");
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Post delete error:", error);
    return NextResponse.json({ error: "Failed to delete post." }, { status: 500 });
  }
}
