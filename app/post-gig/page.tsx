"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { GIG_CATEGORIES } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useState } from "react";

const gigSchema = z.object({
  title: z
    .string()
    .min(3, "Title must be at least 3 characters")
    .max(100, "Title must be under 100 characters"),
  description: z
    .string()
    .min(20, "Description must be at least 20 characters")
    .max(1000, "Description must be under 1000 characters"),
  category: z.string().min(1, "Please select a category"),
  payAmount: z
    .number()
    .min(1, "Minimum pay is $1")
    .max(500, "Maximum pay is $500"),
  location: z.string().optional(),
  deadline: z.string().optional(),
});

type GigForm = z.infer<typeof gigSchema>;

export default function PostGigPage() {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState("");

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<GigForm>({
    resolver: zodResolver(gigSchema),
  });

  const titleValue = watch("title") || "";
  const descValue = watch("description") || "";

  async function onSubmit(data: GigForm) {
    const res = await fetch("/api/gigs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...data,
        deadline: data.deadline
          ? new Date(data.deadline).toISOString()
          : undefined,
      }),
    });

    const result = await res.json();

    if (!res.ok) {
      toast.error(result.error ?? "Failed to post gig");
      return;
    }

    toast.success("Gig posted successfully!");
    router.push(`/gigs/${result.id}`);
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Post a Gig</CardTitle>
          <p className="text-gray-600 text-sm">
            Describe what you need help with and how much you&apos;ll pay.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Title */}
            <div className="space-y-1">
              <div className="flex justify-between">
                <Label htmlFor="title">Title</Label>
                <span className="text-xs text-gray-400">
                  {titleValue.length}/100
                </span>
              </div>
              <Input
                id="title"
                placeholder='e.g. "Need my laundry done this Saturday"'
                maxLength={100}
                {...register("title")}
              />
              {errors.title && (
                <p className="text-sm text-red-600">{errors.title.message}</p>
              )}
            </div>

            {/* Description */}
            <div className="space-y-1">
              <div className="flex justify-between">
                <Label htmlFor="description">Description</Label>
                <span className="text-xs text-gray-400">
                  {descValue.length}/1000
                </span>
              </div>
              <Textarea
                id="description"
                placeholder="What exactly needs to be done? Any physical requirements? When does it need to happen?"
                rows={5}
                maxLength={1000}
                {...register("description")}
              />
              {errors.description && (
                <p className="text-sm text-red-600">
                  {errors.description.message}
                </p>
              )}
            </div>

            {/* Category */}
            <div className="space-y-1">
              <Label htmlFor="category">Category</Label>
              <Select
                value={selectedCategory}
                onValueChange={(val) => {
                  if (!val) return;
                  setSelectedCategory(val);
                  setValue("category", val, { shouldValidate: true });
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {GIG_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.category && (
                <p className="text-sm text-red-600">{errors.category.message}</p>
              )}
            </div>

            {/* Pay Amount */}
            <div className="space-y-1">
              <Label htmlFor="payAmount">Pay Amount</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                  $
                </span>
                <Input
                  id="payAmount"
                  type="number"
                  min={1}
                  max={500}
                  step={0.01}
                  placeholder="0.00"
                  className="pl-7"
                  {...register("payAmount", { valueAsNumber: true })}
                />
              </div>
              {errors.payAmount && (
                <p className="text-sm text-red-600">{errors.payAmount.message}</p>
              )}
            </div>

            {/* Location */}
            <div className="space-y-1">
              <Label htmlFor="location">Campus Location (optional)</Label>
              <Input
                id="location"
                placeholder='e.g. "North Campus, Hinman College" — be specific!'
                {...register("location")}
              />
            </div>

            {/* Deadline */}
            <div className="space-y-1">
              <Label htmlFor="deadline">Deadline</Label>
              <Input
                id="deadline"
                type="datetime-local"
                min={new Date().toISOString().slice(0, 16)}
                {...register("deadline")}
              />
              {errors.deadline && (
                <p className="text-sm text-red-600">{errors.deadline.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Posting…" : "Post Gig"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
