import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const acceptSchema = z.object({
  applicantId: z.string().uuid(),
});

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

  if (gig.status !== "open") {
    return NextResponse.json(
      { error: "This gig is not open for acceptance." },
      { status: 400 }
    );
  }

  const body = await request.json();
  const parsed = acceptSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid applicant ID" }, { status: 400 });
  }

  const { applicantId } = parsed.data;

  // Verify the applicant actually applied
  const application = await prisma.gigApplication.findUnique({
    where: { gigId_applicantId: { gigId, applicantId } },
  });

  if (!application) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  // Run everything in a transaction
  await prisma.$transaction([
    // Update gig status and accepted applicant
    prisma.gigPost.update({
      where: { id: gigId },
      data: {
        status: "in_progress",
        acceptedApplicantId: applicantId,
      },
    }),
    // Accept the chosen application
    prisma.gigApplication.update({
      where: { gigId_applicantId: { gigId, applicantId } },
      data: { status: "accepted" },
    }),
    // Reject all other applications
    prisma.gigApplication.updateMany({
      where: { gigId, applicantId: { not: applicantId } },
      data: { status: "rejected" },
    }),
    // Create a message thread between poster and accepted applicant
    prisma.thread.create({
      data: {
        participantAId: user.id,
        participantBId: applicantId,
        gigId,
      },
    }),
  ]);

  return NextResponse.json({ success: true });
}
