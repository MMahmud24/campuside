// Approved university email domains → university name mapping
// Add more domains here as you expand to new universities
export const APPROVED_DOMAINS: Record<string, string> = {
  "binghamton.edu": "Binghamton University",
};

export const GIG_CATEGORIES = [
  "Laundry",
  "Delivery",
  "Tutoring",
  "Moving Help",
  "Cleaning",
  "Pet Care",
  "Tech Help",
  "Photography",
  "Food Pickup",
  "Other",
] as const;

export const MARKETPLACE_CATEGORIES = [
  "Textbooks",
  "Lab Equipment",
  "Clothing & Accessories",
  "Electronics",
  "Furniture",
  "Appliances",
  "Sports & Outdoors",
  "Musical Instruments",
  "Other",
] as const;

export const ITEM_CONDITIONS = [
  { value: "new", label: "New (never used)" },
  { value: "like_new", label: "Like New (used once or twice, no defects)" },
  { value: "good", label: "Good (minor wear but fully functional)" },
  { value: "fair", label: "Fair (visible wear, works fine)" },
  { value: "poor", label: "Poor (significant wear, priced accordingly)" },
] as const;

export const CATEGORY_COLORS: Record<string, string> = {
  Laundry: "bg-blue-100 text-blue-800",
  Delivery: "bg-yellow-100 text-yellow-800",
  Tutoring: "bg-purple-100 text-purple-800",
  "Moving Help": "bg-orange-100 text-orange-800",
  Cleaning: "bg-teal-100 text-teal-800",
  "Pet Care": "bg-pink-100 text-pink-800",
  "Tech Help": "bg-indigo-100 text-indigo-800",
  Photography: "bg-rose-100 text-rose-800",
  "Food Pickup": "bg-amber-100 text-amber-800",
  Other: "bg-gray-100 text-gray-800",
};
