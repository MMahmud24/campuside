"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { formatDistanceToNow, format } from "date-fns";
import { toast } from "sonner";
import { CATEGORY_COLORS } from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { StarRating, InteractiveStarRating } from "@/components/star-rating";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { MapPin, Clock, DollarSign, Calendar, CheckCircle2 } from "lucide-react";
import Link from "next/link";

interface Applicant {
  id: string;
  applicant: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
    ratingAvg: string;
    ratingCount: number;
  };
  message: string;
  status: string;
  createdAt: string;
}

interface GigDetail {
  id: string;
  title: string;
  description: string;
  category: string;
  payAmount: string;
  location: string | null;
  deadline: string | null;
  status: string;
  createdAt: string;
  posterId: string;
  acceptedApplicantId: string | null;
  poster: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
    university: string;
    ratingAvg: string;
    ratingCount: number;
    createdAt: string;
  };
  applications: Applicant[];
  _count: { applications: number };
}

function ApplicantCard({
  applicant,
  isAccepted,
  onAccept,
  accepting,
}: {
  applicant: Applicant;
  isAccepted: boolean;
  onAccept: (id: string) => void;
  accepting: boolean;
}) {
  const initials = applicant.applicant.fullName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="flex flex-col sm:flex-row gap-4 p-4 border rounded-lg bg-white">
      <Link href={`/profile/${applicant.applicant.id}`}>
        <Avatar className="h-10 w-10">
          <AvatarImage src={applicant.applicant.avatarUrl ?? undefined} />
          <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>
      </Link>
      <div className="flex-1">
        <div className="flex items-center justify-between">
          <div>
            <Link
              href={`/profile/${applicant.applicant.id}`}
              className="font-medium hover:text-blue-700"
            >
              {applicant.applicant.fullName}
            </Link>
            <div className="mt-0.5">
              <StarRating
                rating={Number(applicant.applicant.ratingAvg)}
                count={applicant.applicant.ratingCount}
              />
            </div>
          </div>
          {applicant.status === "pending" && (
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={() => onAccept(applicant.applicant.id)}
                disabled={accepting}
              >
                Accept
              </Button>
            </div>
          )}
          {applicant.status === "accepted" && (
            <Badge className="bg-green-100 text-green-800">Accepted</Badge>
          )}
          {applicant.status === "rejected" && (
            <Badge variant="outline" className="text-gray-400">
              Declined
            </Badge>
          )}
        </div>
        <p className="text-sm text-gray-600 mt-2">{applicant.message}</p>
        <p className="text-xs text-gray-400 mt-1">
          Applied {formatDistanceToNow(new Date(applicant.createdAt), { addSuffix: true })}
        </p>
      </div>
    </div>
  );
}

export default function GigDetailPage() {
  const params = useParams();
  const gigId = params.gigId as string;
  const router = useRouter();
  const queryClient = useQueryClient();

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [applyOpen, setApplyOpen] = useState(false);
  const [applyMessage, setApplyMessage] = useState("");
  const [applyError, setApplyError] = useState("");
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);
  const [completeConfirmOpen, setCompleteConfirmOpen] = useState(false);
  const [ratingOpen, setRatingOpen] = useState(false);
  const [stars, setStars] = useState(5);
  const [review, setReview] = useState("");

  useEffect(() => {
    createClient()
      .auth.getUser()
      .then(({ data }) => setCurrentUserId(data.user?.id ?? null));
  }, []);

  const { data: gig, isLoading } = useQuery({
    queryKey: ["gig", gigId],
    queryFn: async () => {
      const res = await fetch(`/api/gigs/${gigId}`);
      if (!res.ok) throw new Error("Gig not found");
      return res.json() as Promise<GigDetail>;
    },
  });

  const applyMutation = useMutation({
    mutationFn: async (message: string) => {
      const res = await fetch(`/api/gigs/${gigId}/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      return data;
    },
    onSuccess: () => {
      toast.success("Application submitted!");
      setApplyOpen(false);
      queryClient.invalidateQueries({ queryKey: ["gig", gigId] });
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });

  const acceptMutation = useMutation({
    mutationFn: async (applicantId: string) => {
      const res = await fetch(`/api/gigs/${gigId}/accept`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicantId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      return data;
    },
    onSuccess: () => {
      toast.success("Applicant accepted! A message thread has been created.");
      queryClient.invalidateQueries({ queryKey: ["gig", gigId] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const closeMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/gigs/${gigId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled" }),
      });
      if (!res.ok) throw new Error("Failed to close gig");
    },
    onSuccess: () => {
      toast.success("Gig closed");
      router.push("/gigs");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const completeMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/gigs/${gigId}/complete`, {
        method: "PATCH",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
    },
    onSuccess: () => {
      toast.success("Gig marked as complete!");
      queryClient.invalidateQueries({ queryKey: ["gig", gigId] });
      setCompleteConfirmOpen(false);
      setRatingOpen(true);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const ratingMutation = useMutation({
    mutationFn: async ({
      rateeId,
      stars,
      review,
    }: {
      rateeId: string;
      stars: number;
      review: string;
    }) => {
      const res = await fetch("/api/ratings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rateeId, stars, review, gigId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
    },
    onSuccess: () => {
      toast.success("Rating submitted!");
      setRatingOpen(false);
      router.push("/gigs");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-4">
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  if (!gig) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 text-center">
        <h1 className="text-xl font-bold">Gig not found</h1>
        <Button className="mt-4" render={<Link href="/gigs" />}>
          Back to gigs
        </Button>
      </div>
    );
  }

  const isPosted = currentUserId === gig.posterId;
  const isAcceptedApplicant = currentUserId === gig.acceptedApplicantId;
  const userApplication = gig.applications.find(
    (a) => a.applicant.id === currentUserId
  );
  const hasApplied = !!userApplication;

  const posterInitials = gig.poster.fullName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const statusBadge = {
    open: <Badge className="bg-green-100 text-green-800">Open</Badge>,
    in_progress: <Badge className="bg-blue-100 text-blue-800">In Progress</Badge>,
    completed: <Badge className="bg-gray-100 text-gray-800">Completed</Badge>,
    cancelled: <Badge variant="outline">Cancelled</Badge>,
  }[gig.status];

  const otherPartyId = isPosted ? gig.acceptedApplicantId : gig.posterId;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-wrap gap-2 items-center mb-3">
                <Badge
                  className={
                    CATEGORY_COLORS[gig.category] ?? "bg-gray-100 text-gray-800"
                  }
                >
                  {gig.category}
                </Badge>
                {statusBadge}
              </div>

              <h1 className="text-2xl font-bold mb-4">{gig.title}</h1>

              <div className="flex flex-wrap gap-4 mb-4 text-sm text-gray-600">
                <span className="flex items-center gap-1 text-green-700 font-semibold text-lg">
                  <DollarSign className="h-5 w-5" />
                  {Number(gig.payAmount).toFixed(2)}
                </span>
                {gig.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {gig.location}
                  </span>
                )}
                {gig.deadline && (
                  <span className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    Due {format(new Date(gig.deadline), "MMM d, yyyy 'at' h:mm a")}
                  </span>
                )}
              </div>

              <Separator className="mb-4" />

              <p className="text-gray-700 whitespace-pre-wrap">{gig.description}</p>

              <p className="text-xs text-gray-400 mt-4">
                Posted {formatDistanceToNow(new Date(gig.createdAt), { addSuffix: true })}
                {" · "}{gig._count.applications} applicant{gig._count.applications !== 1 ? "s" : ""}
              </p>
            </CardContent>
          </Card>

          {/* Action buttons for non-posters */}
          {!isPosted && currentUserId && (
            <div>
              {gig.status === "open" && !hasApplied && (
                <Button className="w-full" onClick={() => setApplyOpen(true)}>
                  Apply for this Gig
                </Button>
              )}
              {gig.status === "open" && hasApplied && (
                <div className="flex items-center gap-2 text-blue-700 bg-blue-50 rounded-lg p-4">
                  <CheckCircle2 className="h-5 w-5" />
                  <span className="font-medium">Application Pending</span>
                </div>
              )}
              {gig.status !== "open" && gig.status !== "in_progress" && (
                <p className="text-gray-500 text-center py-4">
                  This gig is no longer accepting applications.
                </p>
              )}
              {gig.status === "in_progress" && isAcceptedApplicant && (
                <Button
                  className="w-full"
                  variant="outline"
                  onClick={() => setCompleteConfirmOpen(true)}
                >
                  Mark as Complete
                </Button>
              )}
            </div>
          )}

          {/* Poster controls */}
          {isPosted && (
            <div className="flex gap-3">
              {gig.status === "open" && (
                <Button
                  variant="outline"
                  className="text-red-600"
                  onClick={() => setCloseConfirmOpen(true)}
                >
                  Close Gig
                </Button>
              )}
              {gig.status === "in_progress" && (
                <Button
                  variant="outline"
                  onClick={() => setCompleteConfirmOpen(true)}
                >
                  Mark as Complete
                </Button>
              )}
            </div>
          )}

          {/* Applicants panel (poster only) */}
          {isPosted && gig.applications.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold mb-3">
                Applicants ({gig.applications.length})
              </h2>
              <div className="space-y-3">
                {gig.applications.map((app) => (
                  <ApplicantCard
                    key={app.id}
                    applicant={app}
                    isAccepted={app.applicant.id === gig.acceptedApplicantId}
                    onAccept={(id) => acceptMutation.mutate(id)}
                    accepting={acceptMutation.isPending}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Poster card */}
        <div>
          <Card className="sticky top-24">
            <CardHeader>
              <CardTitle className="text-base">Posted by</CardTitle>
            </CardHeader>
            <CardContent>
              <Link href={`/profile/${gig.poster.id}`} className="flex items-center gap-3 hover:opacity-80">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={gig.poster.avatarUrl ?? undefined} />
                  <AvatarFallback>{posterInitials}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">{gig.poster.fullName}</p>
                  <p className="text-sm text-gray-500">{gig.poster.university}</p>
                  <div className="mt-1">
                    <StarRating
                      rating={Number(gig.poster.ratingAvg)}
                      count={gig.poster.ratingCount}
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    Member {formatDistanceToNow(new Date(gig.poster.createdAt), { addSuffix: true })}
                  </p>
                </div>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Apply Modal */}
      <Dialog open={applyOpen} onOpenChange={setApplyOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Apply for this Gig</DialogTitle>
            <DialogDescription>
              Tell the poster why you&apos;re a great fit. Be specific!
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Textarea
              placeholder="Explain why you're a good fit, your availability, and any relevant experience..."
              rows={5}
              value={applyMessage}
              onChange={(e) => {
                setApplyMessage(e.target.value);
                setApplyError("");
              }}
            />
            {applyError && (
              <p className="text-sm text-red-600">{applyError}</p>
            )}
            <p className="text-xs text-gray-400">Min. 20 characters</p>
            <div className="flex gap-3">
              <Button
                onClick={() => {
                  if (applyMessage.length < 20) {
                    setApplyError("Message must be at least 20 characters.");
                    return;
                  }
                  applyMutation.mutate(applyMessage);
                }}
                disabled={applyMutation.isPending}
              >
                {applyMutation.isPending ? "Submitting…" : "Submit Application"}
              </Button>
              <Button variant="outline" onClick={() => setApplyOpen(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Close Gig Confirm */}
      <AlertDialog open={closeConfirmOpen} onOpenChange={setCloseConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Close this gig?</AlertDialogTitle>
            <AlertDialogDescription>
              All pending applications will be cancelled and the gig will be
              removed from the feed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={() => closeMutation.mutate()}
            >
              Close Gig
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Complete Confirm */}
      <AlertDialog open={completeConfirmOpen} onOpenChange={setCompleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark gig as complete?</AlertDialogTitle>
            <AlertDialogDescription>
              Confirm the task was completed successfully. You&apos;ll be asked
              to rate the other person afterward.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => completeMutation.mutate()}>
              Mark Complete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Rating Modal */}
      <Dialog open={ratingOpen} onOpenChange={setRatingOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rate your experience</DialogTitle>
            <DialogDescription>
              How did it go? Your rating helps build trust in the community.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex justify-center">
              <InteractiveStarRating value={stars} onChange={setStars} />
            </div>
            <Textarea
              placeholder="Leave an optional review..."
              rows={3}
              value={review}
              onChange={(e) => setReview(e.target.value)}
            />
            <div className="flex gap-3">
              <Button
                onClick={() => {
                  if (!otherPartyId) return;
                  ratingMutation.mutate({
                    rateeId: otherPartyId,
                    stars,
                    review,
                  });
                }}
                disabled={ratingMutation.isPending}
              >
                {ratingMutation.isPending ? "Submitting…" : "Submit Rating"}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setRatingOpen(false);
                  router.push("/gigs");
                }}
              >
                Skip
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
