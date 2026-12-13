import { NextResponse } from "../next-shim";
import { query } from "@/lib/db";

/**
 * Longest streak (days in a row with music) and longest break.
 */
export async function GET() {
  const days = await query<{ day: string }>(`
    SELECT DISTINCT ts::DATE::VARCHAR AS day
    FROM streams
    WHERE ms_played >= 30000
    ORDER BY day
  `);

  if (days.length === 0) {
    return NextResponse.json({
      longestStreak: 0,
      longestStreakStart: null,
      longestStreakEnd: null,
      longestGap: 0,
      totalDaysWithMusic: 0,
    });
  }

  let maxStreak = 0;
  let maxStreakStart: string | null = null;
  let maxStreakEnd: string | null = null;
  let currentStreak = 1;
  let currentStart = days[0].day;
  let lastDate: Date | null = null;

  let maxGap = 0;
  let maxGapStart: string | null = null;
  let maxGapEnd: string | null = null;

  for (let i = 0; i < days.length; i++) {
    const d = new Date(days[i].day);
    if (lastDate) {
      const diff = (d.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24);
      if (diff === 1) {
        currentStreak++;
      } else {
        if (currentStreak > maxStreak) {
          maxStreak = currentStreak;
          maxStreakStart = currentStart;
          maxStreakEnd = days[i - 1].day;
        }
        if (diff - 1 > maxGap) {
          maxGap = diff - 1;
          maxGapStart = days[i - 1].day;
          maxGapEnd = days[i].day;
        }
        currentStreak = 1;
        currentStart = days[i].day;
      }
    }
    lastDate = d;
  }
  if (currentStreak > maxStreak) {
    maxStreak = currentStreak;
    maxStreakStart = currentStart;
    maxStreakEnd = days[days.length - 1].day;
  }

  return NextResponse.json({
    longestStreak: maxStreak,
    longestStreakStart: maxStreakStart,
    longestStreakEnd: maxStreakEnd,
    longestGap: maxGap,
    longestGapStart: maxGapStart,
    longestGapEnd: maxGapEnd,
    totalDaysWithMusic: days.length,
    firstDay: days[0].day,
  });
}
