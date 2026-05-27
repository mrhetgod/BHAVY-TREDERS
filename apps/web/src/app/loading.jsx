import { LoadingCard } from "@/components/loading-card";
function Loading() {
  return <div className="mt-8 grid gap-6 lg:grid-cols-3">
      <LoadingCard />
      <LoadingCard />
      <LoadingCard />
    </div>;
}
export {
  Loading as default
};
