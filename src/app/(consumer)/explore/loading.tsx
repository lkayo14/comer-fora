import { RestaurantGridSkeleton, Skeleton } from "@/shared/ui/skeleton";

export default function ExploreLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 pb-8 pt-6 sm:px-6 sm:pt-10 lg:px-8">
      <div className="space-y-4">
        <Skeleton className="h-10 w-64 rounded-xl" />
        <Skeleton className="h-16 max-w-3xl rounded-3xl" />
      </div>
      <Skeleton className="h-20 rounded-3xl" />
      <RestaurantGridSkeleton count={6} />
    </div>
  );
}
