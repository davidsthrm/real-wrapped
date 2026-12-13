"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ArtistDetail } from "@/components/ArtistDetail";

/** /artist?name=… : a query parameter instead of a path segment, so the site can be static. */
function Page() {
  const name = useSearchParams().get("name");
  if (!name) return null;
  return <ArtistDetail key={name} name={name} />;
}

export default function ArtistDetailPage() {
  return (
    <Suspense>
      <Page />
    </Suspense>
  );
}
