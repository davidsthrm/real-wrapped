"use client";

import { TimelineChart } from "@/components/TimelineChart";
import { OnThisDay } from "@/components/OnThisDay";
import { Streaks } from "@/components/Streaks";
import { StatsListLayout } from "@/components/StatsListLayout";
import { ArtistRace } from "@/components/ArtistRace";
import { YearCalendar } from "@/components/YearCalendar";

export default function Page() {
  return (
    <StatsListLayout title="Timeline">
      <ArtistRace />
      <YearCalendar />
      <Streaks />
      <TimelineChart />
      <OnThisDay />
    </StatsListLayout>
  );
}
