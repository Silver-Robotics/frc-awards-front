import { ref, computed, watch, onScopeDispose } from "vue";
import { useApi } from "@/composables/useApi";
import { useEventStore } from "@/stores/eventStore";
import { useSocket } from "@/composables/useSocket";
import { useTeams } from "@/composables/useTeams";
import { FTC_ALL_AWARDS } from "@/constants/awards";

/**
 * Fetches and groups awards for the selected event.
 * Automatically recalculates the Inspire Award eligibility (FTC only).
 */
export function useAwards() {
  const groupedAwards = ref([]);
  const loading    = ref(false);
  const refreshing = ref(false);
  const error = ref(null);

  const api = useApi();
  const eventStore = useEventStore();
  const { teams } = useTeams();

  const teamCount = computed(() => teams.value.length);

  // Set of team IDs that have any placement across all awards (for A215 indicator)
  const awardedTeamIds = computed(() => {
    const ids = new Set();
    for (const award of groupedAwards.value) {
      for (const team of award.teams) {
        if (team.placement || team.awarded) ids.add(team.Teams_idTeams);
      }
    }
    return ids;
  });

  const loadAwards = async (silent = false) => {
    if (!eventStore.selectedEvent?.value) return;
    if (silent) refreshing.value = true;
    else        loading.value = true;
    error.value = null;
    try {
      const result = await api.apiRequest("awards", {
        method: "GET",
        headers: { eventCode: eventStore.selectedEvent.value },
      });

      const grouped = {};

      result.forEach((item) => {
        item.placement = item.placement ?? null;

        if (!grouped[item.awardName]) {
          grouped[item.awardName] = { name: item.awardName, teams: [], locked: false };
        }
        grouped[item.awardName].locked = !!item.locked;
        grouped[item.awardName].teams.push(item);
      });

      const isFtc = eventStore.selectedEvent?.program === "ftc";
      if (isFtc) {
        // Sort by ceremony order; unknown awards go at the end
        groupedAwards.value = Object.values(grouped).sort((a, b) => {
          const ia = FTC_ALL_AWARDS.indexOf(a.name);
          const ib = FTC_ALL_AWARDS.indexOf(b.name);
          return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
        });
      } else {
        groupedAwards.value = Object.values(grouped);
      }
    } catch (err) {
      error.value = err.message;
    } finally {
      loading.value    = false;
      refreshing.value = false;
    }
  };

  watch(
    () => eventStore.selectedEvent,
    (newVal, oldVal) => {
      if (newVal?.value !== oldVal?.value) loadAwards();
    },
    { immediate: true }
  );

  // Real-time: silent reload so the UI doesn't flash
  const socket = useSocket();
  const silentReload = () => loadAwards(true);
  socket.on("awards:changed", silentReload);
  onScopeDispose(() => socket.off("awards:changed", silentReload));

  return { groupedAwards, loading, refreshing, error, refresh: loadAwards, teamCount, awardedTeamIds };
}
