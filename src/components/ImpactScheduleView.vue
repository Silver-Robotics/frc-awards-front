<template>
  <v-container class="py-4" style="max-width:680px">

    <!-- ── Page header ───────────────────────────────────────────────────────── -->
    <v-row align="center" no-gutters class="mb-5">
      <v-col>
        <div class="text-overline text-grey-darken-1 mb-n1">CRONOGRAMA DE ENTREVISTAS</div>
        <div class="text-h5 font-weight-black" style="color:#007FBC; line-height:1.2">
          FIRST Impact Award
        </div>
      </v-col>
      <v-col cols="auto">
        <v-btn
          size="small" variant="text" color="grey"
          prepend-icon="mdi-refresh"
          :loading="loading"
          @click="refresh"
        >atualizar</v-btn>
      </v-col>
    </v-row>

    <!-- ── No schedule yet ───────────────────────────────────────────────────── -->
    <v-card v-if="!loading && days.length === 0"
      variant="tonal" color="grey" class="pa-8 text-center"
    >
      <v-icon size="40" color="grey-lighten-1" class="mb-3">mdi-calendar-remove-outline</v-icon>
      <div class="text-body-2 text-grey-darken-1">
        Cronograma não configurado ainda.<br>
        Aguarde instruções da organização.
      </div>
    </v-card>

    <template v-else-if="days.length > 0">
      <!-- ── Day chips ──────────────────────────────────────────────────────── -->
      <div class="selector-row mb-2">
        <span class="dim-label">DIA</span>
        <v-chip
          v-for="day in days" :key="day.idDay"
          :color="selectedDayId === day.idDay ? '#007FBC' : undefined"
          :variant="selectedDayId === day.idDay ? 'flat' : 'tonal'"
          size="small"
          class="cursor-pointer"
          @click="selectDay(day.idDay)"
        >{{ day.label }}</v-chip>
      </div>

      <!-- ── Room chips ─────────────────────────────────────────────────────── -->
      <div class="selector-row mb-5">
        <span class="dim-label">SALA</span>
        <v-chip
          v-for="room in rooms" :key="room.idRoom"
          :color="selectedRoomId === room.idRoom ? '#007FBC' : undefined"
          :variant="selectedRoomId === room.idRoom ? 'flat' : 'tonal'"
          size="small"
          class="cursor-pointer"
          @click="selectRoom(room.idRoom)"
        >{{ room.name }}</v-chip>
      </div>

      <!-- ── Skeleton ───────────────────────────────────────────────────────── -->
      <div v-if="loading" class="slot-list">
        <v-skeleton-loader v-for="n in 8" :key="n" type="list-item" class="mb-1" />
      </div>

      <!-- ── Empty day/room ─────────────────────────────────────────────────── -->
      <div v-else-if="sortedSlots.length === 0"
        class="text-center text-grey pa-8 text-body-2"
      >
        Nenhum horário cadastrado para esta sala neste dia.
      </div>

      <!-- ── Schedule list ──────────────────────────────────────────────────── -->
      <div v-else class="slot-list">
        <div
          v-for="slot in sortedSlots"
          :key="slot.idSlot"
          class="slot-row"
        >
          <!-- Time column -->
          <div class="slot-time">{{ slot.slotTime }}</div>

          <!-- Content column -->
          <div class="slot-content">
            <template v-if="slot.slotType === 'lunch'">
              <v-icon size="16" class="mr-1" color="orange-darken-2">mdi-food-fork-drink</v-icon>
              <span class="special-label">LUNCH</span>
            </template>
            <template v-else-if="slot.slotType === 'break'">
              <v-icon size="16" class="mr-1" color="blue-grey">mdi-coffee-outline</v-icon>
              <span class="special-label">BREAK</span>
            </template>
            <template v-else>
              <span class="team-number">#{{ slot.teamNumber }}</span>
              <span class="team-name">{{ slot.teamName }}</span>
            </template>
          </div>
        </div>
      </div>
    </template>

  </v-container>
</template>

<script setup>
import { ref, computed, watch } from "vue";
import { useImpactSchedule } from "@/composables/useImpactSchedule";

const {
  days, rooms, slots, loading,
  fetchSlots,
} = useImpactSchedule();

// ── Selection ──────────────────────────────────────────────────────────────
const selectedDayId  = ref(null);
const selectedRoomId = ref(null);

const selectDay  = (id) => { selectedDayId.value  = id; loadSlots(); };
const selectRoom = (id) => { selectedRoomId.value = id; loadSlots(); };

const loadSlots = () => {
  if (selectedDayId.value && selectedRoomId.value)
    fetchSlots(selectedDayId.value, selectedRoomId.value);
};

const refresh = () => loadSlots();

// Auto-select first day/room when lists load
watch(days,  (v) => { if (v.length && !selectedDayId.value)  selectedDayId.value  = v[0].idDay; });
watch(rooms, (v) => { if (v.length && !selectedRoomId.value) selectedRoomId.value = v[0].idRoom; });
watch([selectedDayId, selectedRoomId], ([d, r]) => { if (d && r) fetchSlots(d, r); }, { immediate: true });

// ── Sorted slots ───────────────────────────────────────────────────────────
const toMin = (t = "0") => { const [h, m = 0] = t.split(":").map(Number); return h * 60 + m; };
const sortedSlots = computed(() =>
  [...slots.value].sort((a, b) => toMin(a.slotTime) - toMin(b.slotTime))
);
</script>

<style scoped>
.selector-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.dim-label {
  font-size: 0.65rem;
  font-weight: 700;
  color: #9e9e9e;
  letter-spacing: 0.1em;
  white-space: nowrap;
}

/* ── Slot rows ─────────────────────────────────────────────────────────── */
.slot-list { display: flex; flex-direction: column; gap: 4px; }

.slot-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border-radius: 10px;
  border: 1.5px solid #e0e0e0;
  background: #fff;
}

/* ── Slot columns ─────────────────────────────────────────────────────── */
.slot-time {
  font-size: 1.15rem;
  font-weight: 700;
  min-width: 52px;
  font-variant-numeric: tabular-nums;
  color: #333;
}

.slot-content {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
}

.team-number {
  font-size: 1.1rem;
  font-weight: 800;
  color: #007FBC;
  white-space: nowrap;
}

.team-name {
  font-size: 0.95rem;
  color: #444;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.special-label {
  font-weight: 700;
  font-size: 0.85rem;
  color: #757575;
  letter-spacing: 0.05em;
}
</style>
