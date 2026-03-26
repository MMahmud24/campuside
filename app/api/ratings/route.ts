import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const ratingSchema = z.object({
  rateeId: z.string().uuid(),
  stars: z.number().int().min(1).max(5),
  review: z.string().max(500).optional(),
  gigId: z.string().uuid().optional(),
  listingId: z.string().uuid().optional(),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = ratingSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid rating data" }, { status: 400 });
  }

  const { rateeId, stars, review, gigId, listingId } = parsed.data;

  if (rateeId === user.id) {
    return NextResponse.json(
      { error: "You cannot rate yourself." },
      { status: 400 }
    );
  }

  // Verify context: if gigId is provided, user must be a participant
  if (gigId) {
    const gig = await prisma.gigPost.findUnique({ where: { id: gigId } });
    if (!gig || gig.status !== "completed") {
      return NextResponse.json(
        { error: "Gig must be completed to leave a rating." },
        { status: 400 }
      );
    }
    const isParticipant =
      gig.posterId === user.id || gig.acceptedApplicantId === user.id;
    if (!isParticipant) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  // Create rating
  await prisma.rating.create({
    data: {
      raterId: user.id,
      rateeId,
      stars,
      review,
      gigId,
      listingId,
    },
  });

  // Recalculate ratee's average rating
  const stats = await prisma.rating.aggregate({
    where: { rateeId },
    _avg: { stars: true },
    _count: { stars: true },
  });

  await prisma.user.update({
    where: { id: rateeId },
    data: {
      ratingAvg: stats._avg.stars ?? 0,
      ratingCount: stats._count.stars,
    },
  });

  return NextResponse.json({ success: true }, { status: 201 });
}
