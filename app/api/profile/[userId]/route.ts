import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params;

  const profile = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      fullName: true,
      university: true,
      avatarUrl: true,
      bio: true,
      ratingAvg: true,
      ratingCount: true,
      createdAt: true,
    },
  });

  if (!profile) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json(profile);
}

const patchSchema = z.object({
  fullName: z.string().min(2).optional(),
  bio: z.string().max(300).optional(),
  avatarUrl: z.string().url().nullable().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || user.id !== userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = patchSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid data" }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(parsed.data.fullName && { fullName: parsed.data.fullName }),
      ...(parsed.data.bio !== undefined && { bio: parsed.data.bio }),
      ...(parsed.data.avatarUrl !== undefined && {
        avatarUrl: parsed.data.avatarUrl,
      }),
    },
    select: {
      id: true,
      fullName: true,
      avatarUrl: true,
      bio: true,
    },
  });

  return NextResponse.json(updated);
}
