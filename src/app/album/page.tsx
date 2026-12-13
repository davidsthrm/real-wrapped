"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AlbumDetail } from "@/components/AlbumDetail";

/** /album?id=… : a query parameter instead of a path segment, so the site can be static. */
function Page() {
  const id = useSearchParams().get("id");
  if (!id) return null;
  return <AlbumDetail key={id} id={id} />;
}

export default function AlbumDetailPage() {
  return (
    <Suspense>
      <Page />
    </Suspense>
  );
}
