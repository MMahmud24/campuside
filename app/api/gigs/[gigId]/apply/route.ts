import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const applySchema = z.object({
  message: z.string().min(20, "Application message must be at least 20 characters"),
});

export async function POST(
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

  if (!gig) {
    return NextResponse.json({ error: "Gig not found" }, { status: 404 });
  }

  if (gig.posterId === user.id) {
    return NextResponse.json(
      { error: "You cannot apply to your own gig." },
      { status: 400 }
    );
  }

  if (gig.status !== "open") {
    return NextResponse.json(
      { error: "This gig is no longer accepting applications." },
      { status: 400 }
    );
  }

  const body = await request.json();
  const parsed = applySchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid data" },
      { status: 400 }
    );
  }

  // Check for duplicate application
  const existing = await prisma.gigApplication.findUnique({
    where: { gigId_applicantId: { gigId, applicantId: user.id } },
  });

  if (existing) {
    return NextResponse.json(
      { error: "You have already applied to this gig." },
      { status: 409 }
    );
  }

  const application = await prisma.gigApplication.create({
    data: {
      gigId,
      applicantId: user.id,
      message: parsed.data.message,
    },
  });

  return NextResponse.json(application, { status: 201 });
}
