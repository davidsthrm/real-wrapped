"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { forgetHistory, historyInfo } from "@/lib/data/store";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Which history is loaded, and a way to delete it from this browser. */
export function DataMenu() {
  const [source, setSource] = useState<"upload" | "sample" | null>(null);

  useEffect(() => {
    historyInfo().then((info) => setSource(info?.source ?? null));
  }, []);

  if (!source) return null;

  async function forget() {
    const what = source === "sample" ? "the sample data" : "your history";
    if (!window.confirm(`Delete ${what} from this browser?`)) return;
    await forgetHistory();
    window.location.assign(`${BASE}/`);
  }

  return (
    <button
      type="button"
      onClick={forget}
      className="h-9 rounded-full inline-flex items-center gap-2 px-3 text-sm text-white/60 hover:text-white bg-white/[0.06] hover:bg-white/[0.1] transition-colors"
      title={source === "sample" ? "Sample data: remove it to use your own export" : "Delete your history from this browser"}
    >
      <span className="hidden sm:inline">{source === "sample" ? "sample data" : "your data"}</span>
      <Trash2 className="w-4 h-4" />
    </button>
  );
}
