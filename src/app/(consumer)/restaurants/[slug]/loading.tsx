import { Skeleton } from "@/shared/ui/skeleton";

export default function RestaurantLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 pb-8 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      <Skeleton className="h-10 w-44 rounded-full" />
      <Skeleton className="h-80 w-full rounded-3xl" />
      <div className="grid gap-6 lg:grid-cols-12">
        <Skeleton className="h-64 rounded-3xl lg:col-span-8" />
        <Skeleton className="h-64 rounded-3xl lg:col-span-4" />
      </div>
    </div>
  );
}
