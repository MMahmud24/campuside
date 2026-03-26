import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ gigId: string }> }
) {
  const { gigId } = await params;

  const gig = await prisma.gigPost.findUnique({
    where: { id: gigId },
    include: {
      poster: {
        select: {
          id: true,
          fullName: true,
          avatarUrl: true,
          university: true,
          ratingAvg: true,
          ratingCount: true,
          createdAt: true,
        },
      },
      applications: {
        include: {
          applicant: {
            select: {
              id: true,
              fullName: true,
              avatarUrl: true,
              ratingAvg: true,
              ratingCount: true,
            },
          },
        },
        orderBy: { createdAt: "asc" },
      },
      _count: { select: { applications: true } },
    },
  });

  if (!gig) {
    return NextResponse.json({ error: "Gig not found" }, { status: 404 });
  }

  return NextResponse.json(gig);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ gigId: string }> }
) {
  const { gigId } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const gig = await prisma.gigPost.findUnique({ where: { id: gigId } });

  if (!gig || gig.posterId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();

  const updated = await prisma.gigPost.update({
    where: { id: gigId },
    data: {
      ...(body.status && { status: body.status }),
    },
  });

  return NextResponse.json(updated);
}
