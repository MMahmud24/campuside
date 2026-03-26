import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const createGigSchema = z.object({
  title: z.string().min(3).max(100),
  description: z.string().min(20).max(1000),
  category: z.string().min(1),
  payAmount: z.number().min(1).max(500),
  location: z.string().optional(),
  deadline: z.string().datetime().optional(),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const categories = searchParams.getAll("category");
  const minPay = searchParams.get("minPay");
  const maxPay = searchParams.get("maxPay");
  const sort = searchParams.get("sort") ?? "newest";
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = 20;

  const where: Record<string, unknown> = {
    status: "open",
    ...(categories.length > 0 && { category: { in: categories } }),
    ...(minPay || maxPay
      ? {
          payAmount: {
            ...(minPay && { gte: parseFloat(minPay) }),
            ...(maxPay && { lte: parseFloat(maxPay) }),
          },
        }
      : {}),
  };

  const orderBy =
    sort === "highest_pay"
      ? { payAmount: "desc" as const }
      : sort === "deadline"
      ? { deadline: "asc" as const }
      : { createdAt: "desc" as const };

  const [gigs, total] = await Promise.all([
    prisma.gigPost.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: {
        poster: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
            ratingAvg: true,
            ratingCount: true,
          },
        },
        _count: { select: { applications: true } },
      },
    }),
    prisma.gigPost.count({ where }),
  ]);

  return NextResponse.json({ gigs, total, page, limit });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = createGigSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid data", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  // Max 5 active open gigs per user
  const activeCount = await prisma.gigPost.count({
    where: { posterId: user.id, status: "open" },
  });

  if (activeCount >= 5) {
    return NextResponse.json(
      { error: "You can only have 5 active open gigs at a time." },
      { status: 400 }
    );
  }

  const gig = await prisma.gigPost.create({
    data: {
      posterId: user.id,
      title: parsed.data.title,
      description: parsed.data.description,
      category: parsed.data.category,
      payAmount: parsed.data.payAmount,
      location: parsed.data.location,
      deadline: parsed.data.deadline ? new Date(parsed.data.deadline) : undefined,
    },
  });

  return NextResponse.json({ id: gig.id }, { status: 201 });
}
