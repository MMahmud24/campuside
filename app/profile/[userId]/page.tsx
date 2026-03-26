import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { StarRating } from "@/components/star-rating";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { MapPin, Calendar, Star } from "lucide-react";

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;

  const supabase = await createClient();
  const {
    data: { user: currentUser },
  } = await supabase.auth.getUser();

  const profile = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      gigPostsCreated: {
        where: { status: "open" },
        orderBy: { createdAt: "desc" },
        take: 5,
      },
      marketplaceListings: {
        where: { status: "available" },
        orderBy: { createdAt: "desc" },
        take: 5,
      },
      ratingsReceived: {
        orderBy: { createdAt: "desc" },
        take: 5,
        include: {
          rater: { select: { fullName: true, avatarUrl: true } },
        },
      },
    },
  });

  if (!profile) {
    notFound();
  }

  const isOwnProfile = currentUser?.id === userId;
  const initials = profile.fullName
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Profile Header */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <Avatar className="h-24 w-24">
              <AvatarImage src={profile.avatarUrl ?? undefined} alt={profile.fullName} />
              <AvatarFallback className="text-2xl">{initials}</AvatarFallback>
            </Avatar>

            <div className="flex-1 text-center sm:text-left">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold">{profile.fullName}</h1>
                  <p className="text-gray-600">{profile.university}</p>
                </div>
                {isOwnProfile && (
                  <Button variant="outline" size="sm" render={<Link href="/profile/edit" />}>
                    Edit Profile
                  </Button>
                )}
              </div>

              <div className="mt-3">
                <StarRating
                  rating={Number(profile.ratingAvg)}
                  count={profile.ratingCount}
                  size="md"
                />
              </div>

              <div className="flex items-center gap-4 mt-3 text-sm text-gray-500 justify-center sm:justify-start">
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  Joined {formatDistanceToNow(profile.createdAt, { addSuffix: true })}
                </span>
              </div>

              {profile.bio && (
                <p className="mt-3 text-gray-700">{profile.bio}</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Gigs */}
        <div>
          <h2 className="text-lg font-semibold mb-3">Active Gigs</h2>
          {profile.gigPostsCreated.length === 0 ? (
            <p className="text-gray-500 text-sm">No active gigs posted.</p>
          ) : (
            <div className="space-y-3">
              {(profile.gigPostsCreated as { id: string; title: string; category: string; payAmount: unknown }[]).map((gig) => (
                <Link key={gig.id} href={`/gigs/${gig.id}`}>
                  <Card className="hover:border-blue-300 transition-colors cursor-pointer">
                    <CardContent className="pt-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium text-sm">{gig.title}</p>
                          <p className="text-xs text-gray-500 mt-1">{gig.category}</p>
                        </div>
                        <span className="text-green-700 font-semibold text-sm">
                          ${Number(gig.payAmount).toFixed(2)}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Active Listings */}
        <div>
          <h2 className="text-lg font-semibold mb-3">Marketplace Listings</h2>
          {profile.marketplaceListings.length === 0 ? (
            <p className="text-gray-500 text-sm">No active listings.</p>
          ) : (
            <div className="space-y-3">
              {(profile.marketplaceListings as { id: string; title: string; category: string; price: unknown }[]).map((listing) => (
                <Link key={listing.id} href={`/marketplace/${listing.id}`}>
                  <Card className="hover:border-blue-300 transition-colors cursor-pointer">
                    <CardContent className="pt-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium text-sm">{listing.title}</p>
                          <p className="text-xs text-gray-500 mt-1">{listing.category}</p>
                        </div>
                        <span className="text-green-700 font-semibold text-sm">
                          ${Number(listing.price).toFixed(2)}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Reviews */}
      {profile.ratingsReceived.length > 0 && (
        <div className="mt-8">
          <Separator className="mb-6" />
          <h2 className="text-lg font-semibold mb-4">Reviews</h2>
          <div className="space-y-4">
            {(profile.ratingsReceived as { id: string; stars: number; review: string | null; createdAt: Date; rater: { fullName: string; avatarUrl: string | null } }[]).map((rating) => {
              const raterInitials = rating.rater.fullName
                .split(" ")
                .map((n: string) => n[0])
                .join("")
                .toUpperCase()
                .slice(0, 2);

              return (
                <Card key={rating.id}>
                  <CardContent className="pt-4">
                    <div className="flex items-start gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={rating.rater.avatarUrl ?? undefined} />
                        <AvatarFallback className="text-xs">{raterInitials}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm">{rating.rater.fullName}</span>
                          <div className="flex">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`h-3 w-3 ${
                                  star <= rating.stars
                                    ? "fill-yellow-400 text-yellow-400"
                                    : "fill-gray-200 text-gray-200"
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        {rating.review && (
                          <p className="text-sm text-gray-600 mt-1">{rating.review}</p>
                        )}
                        <p className="text-xs text-gray-400 mt-1">
                          {formatDistanceToNow(rating.createdAt, { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
