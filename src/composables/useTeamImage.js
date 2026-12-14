import { computed } from "vue";
import { useSeasonLogo } from "@/composables/useSeasonLogo";

export function useTeamImage(teams, index) {
  const { seasonLogo } = useSeasonLogo();

  const teamImageSrc = computed(() => {
    const team = teams.value[index.value];
    if (!team) return seasonLogo.value;
    return team.imageLink || seasonLogo.value;
  });

  return { teamImageSrc };
}
