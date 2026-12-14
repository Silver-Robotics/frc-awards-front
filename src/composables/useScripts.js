import { ref, computed, watch, onScopeDispose } from "vue";
import { useApi } from "./useApi";
import { useEventStore } from "@/stores/eventStore";
import { useSocket } from "@/composables/useSocket";

/**
 * Manages ceremony scripts for award winners.
 * Each script has: idScripts, awardName, teamNumber, teamName,
 *                  scriptText, status ('pending'|'accepted'|'rejected'),
 *                  submittedBy, createdAt, updatedAt
 */
export function useScripts() {
  const scripts    = ref([]);
  const loading    = ref(false);
  const refreshing = ref(false);
  const api        = useApi();
  const eventStore = useEventStore();

  const load = async (silent = false) => {
    if (!eventStore.selectedEvent?.value) return;
    if (silent) refreshing.value = true;
    else        loading.value = true;
    try {
      scripts.value = await api.apiRequest("scripts", {
        method: "GET",
        headers: { eventCode: eventStore.selectedEvent.value },
      });
    } catch {
      scripts.value = [];
    } finally {
      loading.value    = false;
      refreshing.value = false;
    }
  };

  // O(1) lookup: awardName → script
  const scriptByAward = computed(() => {
    const map = new Map();
    for (const s of scripts.value) map.set(s.awardName, s);
    return map;
  });

  const impactScript      = computed(() => scriptByAward.value.get("Impact Award")           ?? null);
  const inspireScript     = computed(() => scriptByAward.value.get("Inspire Award")          ?? null);
  const leadershipScript  = computed(() => scriptByAward.value.get("FIRST Leadership Award") ?? null);

  watch(
    () => eventStore.selectedEvent,
    (newVal, oldVal) => {
      if (newVal?.value !== oldVal?.value) load();
    },
    { immediate: true }
  );

  // Real-time: silent reload so the UI doesn't flash
  const socket = useSocket();
  const silentReload = () => load(true);
  socket.on("scripts:changed", silentReload);
  onScopeDispose(() => socket.off("scripts:changed", silentReload));

  const eventHeaders = () => ({ eventCode: eventStore.selectedEvent?.value });

  // When an Inspire (or similar manual-declared) winner is set, also mirror
  // their placement into the Awards table so A215 enforcement runs and other
  // award groups show them as already-placed.
  const syncPlacementForWinner = async (teamId, awardName, placement) => {
    if (!teamId || !awardName) return;
    const year = eventStore.selectedEvent?.year ?? new Date().getFullYear();
    try {
      await api.apiRequest("awards/awarded", {
        method: "PUT",
        headers: { eventCode: eventStore.selectedEvent?.value, year },
        body: JSON.stringify({ id: teamId, award: awardName, placement }),
      });
    } catch {
      // non-fatal: Awards sync is best-effort
    }
  };

  const submit = async (awardName, teamNumber, teamName, scriptText) => {
    await api.apiRequest("scripts", {
      method: "POST",
      headers: eventHeaders(),
      body: JSON.stringify({ awardName, teamNumber, teamName, scriptText }),
    });
    await load();
  };

  const resubmit = async (scriptId, scriptText) => {
    await api.apiRequest(`scripts/${scriptId}`, {
      method: "PATCH",
      body: JSON.stringify({ scriptText }),
    });
    await load();
  };

  const updateWinner = async (scriptId, teamNumber, teamName) => {
    await api.apiRequest(`scripts/${scriptId}/winner`, {
      method: "PATCH",
      body: JSON.stringify({ teamNumber, teamName }),
    });
    await load();
  };

  const accept = async (scriptId) => {
    await api.apiRequest(`scripts/${scriptId}/accept`, { method: "PATCH" });
    await load();
  };

  const reject = async (scriptId) => {
    await api.apiRequest(`scripts/${scriptId}/reject`, { method: "PATCH" });
    await load();
  };

  return { scripts, scriptByAward, impactScript, inspireScript, leadershipScript, loading, refreshing, load, submit, resubmit, updateWinner, accept, reject, syncPlacementForWinner };
}
