import { ref, watch, onScopeDispose } from "vue";
import { useApi } from "@/composables/useApi";
import { useEventStore } from "@/stores/eventStore";
import { useSocket } from "@/composables/useSocket";

export function useFTCLeadership() {
  const nominees = ref([]);
  const loading  = ref(false);
  const error    = ref(null);

  const { apiRequest } = useApi();
  const eventStore = useEventStore();

  const load = async () => {
    if (!eventStore.selectedEvent?.value) return;
    loading.value = true;
    error.value = null;
    try {
      nominees.value = await apiRequest("ftc-leadership", {
        method: "GET",
        headers: { eventCode: eventStore.selectedEvent.value },
      });
    } catch (err) {
      error.value = err.message;
    } finally {
      loading.value = false;
    }
  };

  const addNominee = async (studentName, teamNumber, teamName) => {
    const result = await apiRequest("ftc-leadership", {
      method: "POST",
      headers: { eventCode: eventStore.selectedEvent.value },
      body: JSON.stringify({ studentName, teamNumber, teamName }),
    });
    await load();
    return result;
  };

  const updateNominee = async (id, fields) => {
    await apiRequest(`ftc-leadership/${id}`, {
      method: "PUT",
      headers: { eventCode: eventStore.selectedEvent.value },
      body: JSON.stringify(fields),
    });
    await load();
  };

  const removeNominee = async (id) => {
    await apiRequest(`ftc-leadership/${id}`, {
      method: "DELETE",
      headers: { eventCode: eventStore.selectedEvent.value },
    });
    nominees.value = nominees.value.filter((n) => n.idNominee !== id);
  };

  watch(
    () => eventStore.selectedEvent,
    (newVal, oldVal) => {
      if (newVal?.value !== oldVal?.value) load();
    },
    { immediate: true }
  );

  const socket = useSocket();
  socket.on("ftcleadership:changed", load);
  onScopeDispose(() => socket.off("ftcleadership:changed", load));

  return { nominees, loading, error, load, addNominee, updateNominee, removeNominee };
}
