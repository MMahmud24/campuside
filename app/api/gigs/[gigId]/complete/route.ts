import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  _request: Request,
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

  if (gig.status !== "in_progress") {
    return NextResponse.json(
      { error: "Gig is not in progress." },
      { status: 400 }
    );
  }

  // Only poster or accepted applicant can mark complete
  const isParticipant =
    gig.posterId === user.id || gig.acceptedApplicantId === user.id;

  if (!isParticipant) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.gigPost.update({
    where: { id: gigId },
    data: { status: "completed" },
  });

  return NextResponse.json({ success: true });
}
