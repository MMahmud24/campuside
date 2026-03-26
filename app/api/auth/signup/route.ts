import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { APPROVED_DOMAINS } from "@/lib/constants";
import { z } from "zod";

const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(2),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = signupSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request data" },
        { status: 400 }
      );
    }

    const { email, password, fullName } = parsed.data;

    // Extract and validate domain
    const domain = email.split("@")[1]?.toLowerCase();

    if (!domain || !domain.endsWith(".edu")) {
      return NextResponse.json(
        { error: "Only university email addresses (.edu) are accepted." },
        { status: 400 }
      );
    }

    const university = APPROVED_DOMAINS[domain];
    if (!university) {
      return NextResponse.json(
        {
          error:
            "Your university is not yet on CampusSide. We're expanding soon — check back later!",
        },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // Create auth user
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/auth/callback`,
        data: { full_name: fullName },
      },
    });

    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 400 });
    }

    if (!authData.user) {
      return NextResponse.json(
        { error: "Failed to create user" },
        { status: 500 }
      );
    }

    // Insert profile row
    await prisma.user.create({
      data: {
        id: authData.user.id,
        email,
        fullName,
        university,
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Signup error:", err);
    return NextResponse.json(
      { error: "An unexpected error occurred. Please try again." },
      { status: 500 }
    );
  }
}
