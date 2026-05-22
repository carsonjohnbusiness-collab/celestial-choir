import type { Season, ZodiacSign } from "@/types/sky";

const zodiacSigns: ZodiacSign[] = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces"
];

export function normalizeDegrees(degrees: number): number {
  return ((degrees % 360) + 360) % 360;
}

export function longitudeToZodiacSign(longitude: number): ZodiacSign {
  const normalized = normalizeDegrees(longitude);
  return zodiacSigns[Math.floor(normalized / 30)] ?? "Aries";
}

export function getSeasonFromDate(date: Date): Season {
  const month = date.getMonth();
  const day = date.getDate();
  const monthDay = month * 100 + day;

  if (monthDay >= 220 && monthDay < 521) {
    return "spring";
  }

  if (monthDay >= 521 && monthDay < 823) {
    return "summer";
  }

  if (monthDay >= 823 && monthDay < 1122) {
    return "autumn";
  }

  return "winter";
}
