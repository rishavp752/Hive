import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const conversations = await prisma.conversation.findMany({
      where: {
        OR: [{ userAId: currentUser.id }, { userBId: currentUser.id }],
      },
      include: {
        userA: {
          select: {
            id: true,
            username: true,
            profile: { select: { displayName: true, avatarUrl: true, department: true } },
          },
        },
        userB: {
          select: {
            id: true,
            username: true,
            profile: { select: { displayName: true, avatarUrl: true, department: true } },
          },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    // Unread counts for all conversations in a single query
    const unread = await prisma.message.groupBy({
      by: ["conversationId"],
      where: {
        conversationId: { in: conversations.map((c) => c.id) },
        senderId: { not: currentUser.id },
        isRead: false,
      },
      _count: { _all: true },
    });
    const unreadMap = new Map(unread.map((u) => [u.conversationId, u._count._all]));

    const formatted = conversations.map((c) => {
        const peer = c.userAId === currentUser.id ? c.userB : c.userA;
        const lastMsg = c.messages[0] || null;

        const unreadCount = unreadMap.get(c.id) ?? 0;

        return {
          id: c.id,
          peer: {
            id: peer.id,
            username: peer.username,
            displayName: peer.profile?.displayName || peer.username,
            avatarUrl: peer.profile?.avatarUrl,
            department: peer.profile?.department,
          },
          lastMessage: lastMsg
            ? {
                id: lastMsg.id,
                content: lastMsg.content,
                createdAt: lastMsg.createdAt,
                isSender: lastMsg.senderId === currentUser.id,
                isRead: lastMsg.isRead,
              }
            : null,
          unreadCount,
          updatedAt: c.updatedAt,
        };
    });

    return NextResponse.json({ conversations: formatted });
  } catch (error) {
    console.error("Messages list error:", error);
    return NextResponse.json({ error: "Failed to fetch conversations." }, { status: 500 });
  }
}
