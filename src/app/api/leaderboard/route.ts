import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { calculateRating } from "@/lib/utils";
import { getServerCached, setServerCached } from "@/lib/server-cache";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const college = searchParams.get("college")?.toLowerCase().trim() || "";
    const department = searchParams.get("department") || "";
    const academicYear = searchParams.get("year") || "";
    const timeframe = searchParams.get("timeframe") || "overall"; // "overall" | "monthly" | "weekly"

    const cacheKey = `leaderboard:${timeframe}|${college}|${department}|${academicYear}`;
    const cached = getServerCached<Record<string, unknown>>(cacheKey);
    if (cached) {
      return NextResponse.json(cached, {
        headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=60" },
      });
    }

    let voteDateFilter: any = {};
    const now = new Date();
    if (timeframe === "weekly") {
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      voteDateFilter = { createdAt: { gte: oneWeekAgo } };
    } else if (timeframe === "monthly") {
      const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      voteDateFilter = { createdAt: { gte: oneMonthAgo } };
    }

    const users = await prisma.user.findMany({
      where: {
        status: "ACTIVE",
        role: "STUDENT",
        profile: {
          isPublic: true,
          ...(department && { department, showDepartment: true }),
          ...(academicYear && { academicYear, showYear: true }),
        },
      },
      include: {
        profile: true,
        _count: {
          select: {
            secretLoversReceived: true,
          },
        },
      },
    });

    const voteGroups = await prisma.vote.groupBy({
      by: ["targetUserId", "type"],
      where: voteDateFilter,
      _count: { _all: true },
    });
    const voteCounts = new Map<string, number>(
      voteGroups.map((g) => [`${g.targetUserId}:${g.type}`, g._count._all])
    );

    const MIN_VOTES_REQUIRED = 2; // Threshold for leaderboard recognition

    const rankedStudents = users
      .filter((u) => {
        if (!college) return true;
        return (u.profile?.college || "").toLowerCase().includes(college);
      })
      .map((u) => {
        const greenCount = voteCounts.get(`${u.id}:GREEN`) ?? 0;
        const redCount = voteCounts.get(`${u.id}:RED`) ?? 0;

        const rating = calculateRating(greenCount, redCount);

        return {
          id: u.id,
          username: u.username,
          displayName: u.profile?.displayName || u.username,
          college: u.profile?.college || "Hive Member",
          department: u.profile?.showDepartment === false ? null : u.profile?.department,
          academicYear: u.profile?.showYear === false ? null : u.profile?.academicYear,
          avatarUrl: u.profile?.avatarUrl,
          greenCount: rating.greenVotes,
          redCount: rating.redVotes,
          greenPercentage: rating.greenPercentage,
          totalVotes: rating.totalVotes,
          secretLoverCount: u._count.secretLoversReceived,
          isEligible: rating.totalVotes >= MIN_VOTES_REQUIRED,
        };
      })
      // Only students meeting minimum votes are eligible for leaderboard rankings
      .filter((s) => s.isEligible && s.greenCount > 0)
      // Rank primarily by greenCount DESC, secondary by greenPercentage DESC, tertiary by totalVotes DESC
      .sort((a, b) => {
        if (b.greenCount !== a.greenCount) {
          return b.greenCount - a.greenCount;
        }
        if (b.greenPercentage !== a.greenPercentage) {
          return b.greenPercentage - a.greenPercentage;
        }
        return b.totalVotes - a.totalVotes;
      })
      .map((student, index) => ({
        ...student,
        rank: index + 1,
      }))
      .slice(0, 100);

    const payload = {
      leaderboard: rankedStudents,
      timeframe,
      minVotesRequired: MIN_VOTES_REQUIRED,
      totalRanked: rankedStudents.length,
    };

    setServerCached(cacheKey, payload, 10_000);

    return NextResponse.json(payload, {
      headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=60" },
    });
  } catch (error) {
    console.error("Leaderboard API error:", error);
    return NextResponse.json({ error: "Failed to generate leaderboard." }, { status: 500 });
  }
}
