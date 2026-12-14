import { computed } from "vue";
import { useEventStore } from "@/stores/eventStore";

import logoFrc2026    from "@/assets/dive_logo.png";
import logoFrc2027    from "@/assets/logo_canopy.png";
import logoFtc2026    from "@/assets/logo_ftc.png";
import logoFtc2027    from "@/assets/logo_ftc_biobuzz_vertical.png";
import standardImg    from "@/assets/fotos_times/standard.webp";

/**
 * Returns the season logo for the currently selected event.
 * Used as the fallback image when a team has no photo.
 */
export function getSeasonLogo(program, year) {
  if (program === "ftc") return year >= 2027 ? logoFtc2027 : logoFtc2026;
  return year >= 2027 ? logoFrc2027 : logoFrc2026;
}

export function useSeasonLogo() {
  const eventStore = useEventStore();

  const seasonLogo = computed(() => {
    const program = eventStore.selectedEvent?.program ?? "frc";
    const year    = eventStore.selectedYear ?? 2026;
    return getSeasonLogo(program, year);
  });

  return { seasonLogo, standardImg };
}
