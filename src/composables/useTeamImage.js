import { computed } from "vue";
import { useSeasonLogo } from "@/composables/useSeasonLogo";

export function useTeamImage(teams, index) {
  const { seasonLogo } = useSeasonLogo();

  const teamImageSrc = computed(() => {
    const team = teams.value[index.value];
    if (!team) return seasonLogo.value;
    return team.imageLink || seasonLogo.value;
  });

  // true when showing a real photo (use cover), false for the season logo (use contain)
  const teamHasPhoto = computed(() => !!teams.value[index.value]?.imageLink);

  return { teamImageSrc, teamHasPhoto };
}
