"use client";

import { useQuery } from "@tanstack/react-query";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { GIG_CATEGORIES, CATEGORY_COLORS } from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { StarRating } from "@/components/star-rating";
import { MapPin, Clock, Users, DollarSign } from "lucide-react";
import { Suspense } from "react";

interface GigPost {
  id: string;
  title: string;
  category: string;
  payAmount: string;
  location: string | null;
  deadline: string | null;
  createdAt: string;
  poster: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
    ratingAvg: string;
    ratingCount: number;
  };
  _count: { applications: number };
}

function GigCard({ gig }: { gig: GigPost }) {
  const initials = gig.poster.fullName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <Link href={`/gigs/${gig.id}`}>
      <Card className="hover:border-blue-300 hover:shadow-md transition-all cursor-pointer group">
        <CardContent className="pt-4">
          <div className="flex justify-between items-start mb-2">
            <Badge
              className={`text-xs ${CATEGORY_COLORS[gig.category] ?? "bg-gray-100 text-gray-800"}`}
            >
              {gig.category}
            </Badge>
            <span className="text-xl font-bold text-green-700">
              ${Number(gig.payAmount).toFixed(2)}
            </span>
          </div>

          <h3 className="font-semibold text-gray-900 group-hover:text-blue-700 transition-colors leading-snug mb-3">
            {gig.title}
          </h3>

          <div className="flex flex-col gap-1.5 text-xs text-gray-500 mb-4">
            {gig.location && (
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {gig.location}
              </span>
            )}
            {gig.deadline && (
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Due {formatDistanceToNow(new Date(gig.deadline), { addSuffix: true })}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Users className="h-3 w-3" />
              {gig._count.applications} applicant{gig._count.applications !== 1 ? "s" : ""}
            </span>
          </div>

          <div className="flex items-center gap-2 border-t pt-3">
            <Avatar className="h-6 w-6">
              <AvatarImage src={gig.poster.avatarUrl ?? undefined} />
              <AvatarFallback className="text-xs">{initials}</AvatarFallback>
            </Avatar>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-gray-700">{gig.poster.fullName}</span>
              <StarRating
                rating={Number(gig.poster.ratingAvg)}
                count={gig.poster.ratingCount}
              />
            </div>
            <span className="ml-auto text-xs text-gray-400">
              {formatDistanceToNow(new Date(gig.createdAt), { addSuffix: true })}
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function GigSkeleton() {
  return (
    <Card>
      <CardContent className="pt-4 space-y-3">
        <div className="flex justify-between">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-6 w-16" />
        </div>
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <div className="flex items-center gap-2 border-t pt-3">
          <Skeleton className="h-6 w-6 rounded-full" />
          <Skeleton className="h-4 w-32" />
        </div>
      </CardContent>
    </Card>
  );
}

function GigFeedContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const categories = searchParams.getAll("category");
  const sort = searchParams.get("sort") ?? "newest";
  const minPay = searchParams.get("minPay") ?? "";
  const maxPay = searchParams.get("maxPay") ?? "";

  const queryKey = ["gigs", { categories, sort, minPay, maxPay }];

  const { data, isLoading } = useQuery({
    queryKey,
    queryFn: async () => {
      const params = new URLSearchParams();
      categories.forEach((c) => params.append("category", c));
      if (sort) params.set("sort", sort);
      if (minPay) params.set("minPay", minPay);
      if (maxPay) params.set("maxPay", maxPay);
      const res = await fetch(`/api/gigs?${params}`);
      return res.json() as Promise<{ gigs: GigPost[]; total: number }>;
    },
  });

  function updateParams(updates: Record<string, string | string[]>) {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, val]) => {
      params.delete(key);
      if (Array.isArray(val)) {
        val.forEach((v) => params.append(key, v));
      } else if (val) {
        params.set(key, val);
      }
    });
    router.push(`${pathname}?${params}`);
  }

  function toggleCategory(cat: string) {
    const current = new Set(categories);
    if (current.has(cat)) {
      current.delete(cat);
    } else {
      current.add(cat);
    }
    updateParams({ category: Array.from(current) });
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Gig Board</h1>
          <p className="text-gray-500 text-sm mt-1">
            Find paid tasks posted by fellow students
          </p>
        </div>
        <Button render={<Link href="/post-gig" />}>
          Post a Gig
        </Button>
      </div>

      <div className="flex gap-6">
        {/* Filter Sidebar */}
        <aside className="w-64 shrink-0 hidden md:block">
          <div className="bg-white border rounded-lg p-4 sticky top-24">
            <h2 className="font-semibold mb-3">Filters</h2>

            {/* Sort */}
            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-2">Sort by</p>
              {[
                { value: "newest", label: "Newest" },
                { value: "highest_pay", label: "Highest Pay" },
                { value: "deadline", label: "Deadline Soonest" },
              ].map((opt) => (
                <label key={opt.value} className="flex items-center gap-2 mb-1 cursor-pointer">
                  <input
                    type="radio"
                    name="sort"
                    value={opt.value}
                    checked={sort === opt.value}
                    onChange={() => updateParams({ sort: opt.value })}
                    className="text-blue-600"
                  />
                  <span className="text-sm">{opt.label}</span>
                </label>
              ))}
            </div>

            {/* Category */}
            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-2">Category</p>
              {GIG_CATEGORIES.map((cat) => (
                <label key={cat} className="flex items-center gap-2 mb-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={categories.includes(cat)}
                    onChange={() => toggleCategory(cat)}
                    className="text-blue-600"
                  />
                  <span className="text-sm">{cat}</span>
                </label>
              ))}
            </div>

            {/* Pay Range */}
            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-2">Pay Range</p>
              <div className="flex gap-2 items-center">
                <div className="relative">
                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-xs">$</span>
                  <input
                    type="number"
                    min={0}
                    placeholder="Min"
                    value={minPay}
                    onChange={(e) => updateParams({ minPay: e.target.value })}
                    className="w-full border rounded pl-5 pr-2 py-1 text-sm"
                  />
                </div>
                <span className="text-gray-400">–</span>
                <div className="relative">
                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-xs">$</span>
                  <input
                    type="number"
                    min={0}
                    placeholder="Max"
                    value={maxPay}
                    onChange={(e) => updateParams({ maxPay: e.target.value })}
                    className="w-full border rounded pl-5 pr-2 py-1 text-sm"
                  />
                </div>
              </div>
            </div>

            {(categories.length > 0 || sort !== "newest" || minPay || maxPay) && (
              <Button
                variant="ghost"
                size="sm"
                className="w-full text-xs text-gray-500"
                onClick={() => router.push(pathname)}
              >
                Clear filters
              </Button>
            )}
          </div>
        </aside>

        {/* Gig Grid */}
        <div className="flex-1">
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <GigSkeleton key={i} />
              ))}
            </div>
          ) : data?.gigs.length === 0 ? (
            <div className="text-center py-16">
              <DollarSign className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <h3 className="text-lg font-medium text-gray-700">No gigs match your filters</h3>
              <p className="text-gray-500 text-sm mt-1">Try removing some filters</p>
              <Button className="mt-4" render={<Link href="/post-gig" />}>
                Post a Gig
              </Button>
            </div>
          ) : (
            <>
              <p className="text-sm text-gray-500 mb-4">
                {data?.total} gig{data?.total !== 1 ? "s" : ""} available
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {data?.gigs.map((gig) => (
                  <GigCard key={gig.id} gig={gig} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function GigsPage() {
  return (
    <Suspense>
      <GigFeedContent />
    </Suspense>
  );
}
