"use client";

import { Heatmap } from "@/components/Heatmap";
import { TimelineChart } from "@/components/TimelineChart";
import { Streaks } from "@/components/Streaks";
import { StatsListLayout } from "@/components/StatsListLayout";

export default function Page() {
  return (
    <StatsListLayout title="Stream-Aktivität">
      <Streaks />
      <Heatmap />
      <TimelineChart />
    </StatsListLayout>
  );
}
