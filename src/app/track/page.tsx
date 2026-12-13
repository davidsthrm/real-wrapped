"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { TrackDetail } from "@/components/TrackDetail";

/** /track?id=… : a query parameter instead of a path segment, so the site can be static. */
function Page() {
  const id = useSearchParams().get("id");
  if (!id) return null;
  return <TrackDetail key={id} id={id} />;
}

export default function TrackDetailPage() {
  return (
    <Suspense>
      <Page />
    </Suspense>
  );
}
