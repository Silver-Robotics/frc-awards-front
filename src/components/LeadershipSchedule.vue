<template>
  <div>
    <!-- ── Top action bar ─────────────────────────────────────────────────── -->
    <v-row align="center" no-gutters class="mb-4">
      <v-col class="d-flex" style="gap:8px">
        <v-btn
          size="small" variant="tonal" color="#007FBC"
          prepend-icon="mdi-calendar-plus"
          @click="addDayDialog = true"
        >Novo Dia</v-btn>
        <v-btn
          size="small" variant="tonal" color="#007FBC"
          prepend-icon="mdi-door-open"
          @click="addRoomDialog = true"
        >Nova Sala</v-btn>
      </v-col>
      <v-col class="text-right">
        <v-btn
          size="small" variant="flat" color="#c62828"
          prepend-icon="mdi-file-pdf-box"
          :loading="pdfLoading"
          :disabled="days.length === 0 || rooms.length === 0"
          @click="downloadPdf"
          style="color:#fff"
        >Baixar PDF</v-btn>
      </v-col>
    </v-row>

    <!-- ── Initial loading skeleton ───────────────────────────────────────── -->
    <div v-if="initialLoading" class="label-row mb-2">
      <v-skeleton-loader type="chip" v-for="n in 3" :key="n" class="mr-1" />
    </div>
    <div v-if="initialLoading" class="label-row mb-4">
      <v-skeleton-loader type="chip" v-for="n in 2" :key="n" class="mr-1" />
    </div>
    <v-skeleton-loader v-if="initialLoading" type="card" />

    <!-- ── Empty state ─────────────────────────────────────────────────────── -->
    <v-card v-else-if="days.length === 0 || rooms.length === 0"
      variant="tonal" color="grey" class="pa-8 text-center"
    >
      <v-icon size="40" color="grey-lighten-1">mdi-calendar-clock</v-icon>
      <div class="mt-3 text-body-2 text-grey-darken-1">
        Adicione ao menos <strong>um dia</strong> e <strong>uma sala</strong>
        para começar a montar o cronograma.
      </div>
    </v-card>

    <template v-else-if="!initialLoading">
      <!-- ── Day chips ────────────────────────────────────────────────────── -->
      <div class="label-row mb-2">
        <span class="dim-label">DIAS</span>
        <v-chip
          v-for="day in days" :key="day.idDay"
          :color="selectedDayId === day.idDay ? '#007FBC' : undefined"
          :variant="selectedDayId === day.idDay ? 'flat' : 'tonal'"
          size="small"
          class="selectable-chip"
          @click="selectDay(day.idDay)"
        >
          {{ day.label }}
          <v-icon size="12" class="ml-1" @click.stop="openRenameDay(day)">mdi-pencil</v-icon>
          <v-icon size="12" class="ml-1" @click.stop="confirmDeleteDay(day)">mdi-close-circle</v-icon>
        </v-chip>
      </div>

      <!-- ── Room chips ────────────────────────────────────────────────────── -->
      <div class="label-row mb-4">
        <span class="dim-label">SALAS</span>
        <v-chip
          v-for="room in rooms" :key="room.idRoom"
          :color="selectedRoomId === room.idRoom ? '#007FBC' : undefined"
          :variant="selectedRoomId === room.idRoom ? 'flat' : 'tonal'"
          size="small"
          class="selectable-chip"
          @click="selectRoom(room.idRoom)"
        >
          <span>{{ room.name }}</span>
          <span v-if="room.judges?.length" class="room-judges-hint ml-1">
            · {{ room.judges.map(j => j.judgeName).join(', ') }}
          </span>
          <v-icon size="12" class="ml-1" @click.stop="openRenameRoom(room)">mdi-pencil</v-icon>
          <v-icon size="12" class="ml-1" @click.stop="confirmDeleteRoom(room)">mdi-close-circle</v-icon>
        </v-chip>
      </div>

      <!-- ── Slot editor ──────────────────────────────────────────────────── -->
      <v-card v-if="selectedDayId && selectedRoomId" variant="outlined" class="pa-4">
        <!-- Editor header -->
        <div class="d-flex align-center mb-4">
          <v-icon icon="mdi-clock-outline" color="#007FBC" class="mr-2" />
          <span class="font-weight-bold">
            {{ selectedDay?.label }} · {{ selectedRoom?.name }}
          </span>
          <v-chip size="x-small" class="ml-3" color="grey">
            {{ sortedSlots.length }} horários
          </v-chip>
          <v-spacer />
          <v-btn
            v-if="sortedSlots.length >= 2"
            size="small"
            :variant="swapMode ? 'flat' : 'tonal'"
            :color="swapMode ? 'warning' : '#007FBC'"
            prepend-icon="mdi-swap-horizontal"
            :loading="swapping"
            @click="toggleSwapMode"
          >Trocar horários</v-btn>
        </div>

        <!-- ── Add slot form ─────────────────────────────────────────────── -->
        <v-card variant="tonal" color="#007FBC" class="pa-3 mb-4">
          <v-row dense align="end">
            <v-col cols="12" sm="2">
              <v-text-field
                v-model="form.slotTime"
                label="Horário"
                placeholder="09:30"
                density="compact"
                variant="outlined"
                bg-color="white"
                hide-details
              />
            </v-col>

            <v-col cols="12" sm="3">
              <v-select
                v-model="form.slotType"
                :items="slotTypeOptions"
                item-title="label"
                item-value="value"
                label="Tipo"
                density="compact"
                variant="outlined"
                bg-color="white"
                hide-details
              />
            </v-col>

            <template v-if="form.slotType === 'team'">
              <v-col cols="12" sm="3">
                <v-text-field
                  v-model="form.personName"
                  label="Nome"
                  placeholder="ex: Maria Silva"
                  density="compact"
                  variant="outlined"
                  bg-color="white"
                  hide-details
                />
              </v-col>

              <v-col cols="12" sm="3">
                <v-autocomplete
                  v-model="form.selectedTeam"
                  :items="teamOptions"
                  item-title="label"
                  item-value="id"
                  label="Equipe"
                  density="compact"
                  variant="outlined"
                  bg-color="white"
                  hide-details
                  clearable
                  return-object
                  no-data-text="Nenhuma equipe encontrada"
                />
              </v-col>
            </template>

            <v-col cols="12" :sm="form.slotType === 'team' ? 1 : 7" class="d-flex justify-end">
              <v-btn
                color="#007FBC"
                variant="flat"
                style="color:#fff"
                :disabled="!canAdd"
                :loading="addingSlot"
                @click="submitSlot"
              >
                <v-icon>mdi-plus</v-icon> Adicionar
              </v-btn>
            </v-col>
          </v-row>
        </v-card>

        <!-- ── Swap mode banner ──────────────────────────────────────────── -->
        <v-alert
          v-if="swapMode"
          :color="swapFirst ? 'success' : '#007FBC'"
          variant="tonal"
          density="compact"
          class="mb-3"
          :icon="swapFirst ? 'mdi-cursor-pointer' : 'mdi-swap-horizontal'"
        >
          <span v-if="!swapFirst">Clique no <strong>primeiro horário</strong> que deseja trocar.</span>
          <span v-else>Agora clique no <strong>segundo horário</strong> para confirmar a troca.</span>
          <v-btn size="x-small" variant="text" class="ml-2" @click="cancelSwap">Cancelar</v-btn>
        </v-alert>

        <!-- ── Slots list ────────────────────────────────────────────────── -->
        <v-skeleton-loader v-if="loading" type="table-row@5" />

        <div v-else-if="sortedSlots.length === 0"
          class="text-center text-grey pa-6 text-body-2"
        >
          Nenhum horário cadastrado. Use o formulário acima para adicionar.
        </div>

        <table v-else class="slot-table">
          <thead>
            <tr>
              <th style="width:28px"></th>
              <th style="width:90px">Horário</th>
              <th>Nome / Equipe / Tipo</th>
              <th style="width:80px"></th>
            </tr>
          </thead>
          <draggable
            v-model="draggableSlots"
            tag="tbody"
            item-key="idSlot"
            handle=".drag-handle"
            :animation="150"
            ghost-class="drag-ghost"
            @start="onDragStart"
            @end="onDragEnd"
          >
            <template #item="{ element: slot }">
              <tr
                :class="[
                  slot.slotType !== 'team' ? 'special-row' : '',
                  swapMode ? 'swap-row' : '',
                  swapFirst?.idSlot === slot.idSlot ? 'swap-selected' : '',
                ]"
                @click="onSlotClick(slot)"
              >
                <td>
                  <v-icon class="drag-handle" size="16" color="grey-lighten-1">
                    mdi-drag-vertical
                  </v-icon>
                </td>
                <td class="font-weight-bold">{{ slot.slotTime }}</td>
                <td>
                  <v-chip
                    v-if="slot.slotType === 'lunch'"
                    size="small" color="orange" variant="tonal"
                    prepend-icon="mdi-food-fork-drink"
                  >LUNCH</v-chip>
                  <v-chip
                    v-else-if="slot.slotType === 'break'"
                    size="small" color="blue-grey" variant="tonal"
                    prepend-icon="mdi-coffee-outline"
                  >BREAK</v-chip>
                  <span v-else>
                    <span class="person-name">{{ slot.personName }}</span>
                    <span class="mx-1 text-grey-lighten-1">·</span>
                    <span class="font-weight-bold" style="color:#007FBC">#{{ slot.teamNumber }}</span>
                    <span class="ml-1 text-grey-darken-1">{{ slot.teamName }}</span>
                  </span>
                </td>
                <td @click.stop>
                  <v-btn
                    icon size="x-small" variant="text" color="grey-darken-1"
                    :disabled="swapMode"
                    @click="openEdit(slot)"
                  >
                    <v-icon>mdi-pencil-outline</v-icon>
                  </v-btn>
                  <v-btn
                    icon size="x-small" variant="text" color="error"
                    :disabled="swapMode"
                    @click="removeSlot(slot.idSlot)"
                  >
                    <v-icon>mdi-delete-outline</v-icon>
                  </v-btn>
                </td>
              </tr>
            </template>
          </draggable>
        </table>
      </v-card>

      <v-card v-else variant="tonal" color="grey" class="pa-6 text-center text-body-2">
        Selecione um <strong>dia</strong> e uma <strong>sala</strong> para ver e editar os horários.
      </v-card>
    </template>

    <!-- ── Edit Slot dialog ───────────────────────────────────────────────── -->
    <v-dialog v-model="editDialog" max-width="480">
      <v-card>
        <v-card-title class="pt-4 pb-2">Editar Horário</v-card-title>
        <v-card-text>
          <v-row dense>
            <v-col cols="12" sm="5">
              <v-text-field
                v-model="editForm.slotTime"
                label="Horário"
                placeholder="09:30"
                density="compact"
                variant="outlined"
                autofocus
                hide-details
              />
            </v-col>
            <v-col cols="12" sm="7">
              <v-select
                v-model="editForm.slotType"
                :items="slotTypeOptions"
                item-title="label"
                item-value="value"
                label="Tipo"
                density="compact"
                variant="outlined"
                hide-details
              />
            </v-col>
            <template v-if="editForm.slotType === 'team'">
              <v-col cols="12" class="mt-2">
                <v-text-field
                  v-model="editForm.personName"
                  label="Nome"
                  density="compact"
                  variant="outlined"
                  hide-details
                />
              </v-col>
              <v-col cols="12" class="mt-2">
                <v-autocomplete
                  v-model="editForm.selectedTeam"
                  :items="teamOptions"
                  item-title="label"
                  item-value="id"
                  label="Equipe"
                  density="compact"
                  variant="outlined"
                  hide-details
                  clearable
                  return-object
                  no-data-text="Nenhuma equipe encontrada"
                />
              </v-col>
            </template>
          </v-row>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="editDialog = false">Cancelar</v-btn>
          <v-btn
            color="#007FBC" variant="flat" style="color:#fff"
            :loading="savingEdit"
            :disabled="!editForm.slotTime.trim() || (editForm.slotType === 'team' && (!editForm.personName?.trim() || !editForm.selectedTeam))"
            @click="saveEdit"
          >Salvar</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ── Add Day dialog ────────────────────────────────────────────────── -->
    <v-dialog v-model="addDayDialog" max-width="380">
      <v-card>
        <v-card-title class="pt-4 pb-2">Novo Dia</v-card-title>
        <v-card-text>
          <v-text-field
            v-model="newDayLabel"
            label="Nome do dia"
            placeholder="ex: Sexta-feira"
            variant="outlined"
            autofocus
            @keyup.enter="createDay"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="addDayDialog = false">Cancelar</v-btn>
          <v-btn color="#007FBC" variant="flat" style="color:#fff"
            :disabled="!newDayLabel.trim()" @click="createDay"
          >Criar</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ── Add Room dialog ───────────────────────────────────────────────── -->
    <v-dialog v-model="addRoomDialog" max-width="420">
      <v-card>
        <v-card-title class="pt-4 pb-2">Nova Sala</v-card-title>
        <v-card-text class="d-flex flex-column gap-3">
          <v-text-field
            v-model="newRoomName"
            label="Nome da sala"
            placeholder="ex: Room A"
            variant="outlined"
            autofocus
            @keyup.enter="createRoom"
          />
          <v-autocomplete
            v-model="newRoomJudges"
            :items="judgeOptions"
            item-title="judgeName"
            item-value="idJudges"
            label="Juízes (opcional)"
            variant="outlined"
            multiple
            chips
            closable-chips
            no-data-text="Nenhum juiz cadastrado"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="addRoomDialog = false">Cancelar</v-btn>
          <v-btn color="#007FBC" variant="flat" style="color:#fff"
            :disabled="!newRoomName.trim()" @click="createRoom"
          >Criar</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ── Rename Day dialog ─────────────────────────────────────────────── -->
    <v-dialog v-model="renameDayDialog" max-width="380">
      <v-card>
        <v-card-title class="pt-4 pb-2">Renomear Dia</v-card-title>
        <v-card-text>
          <v-text-field
            v-model="renameDayLabel"
            label="Novo nome"
            variant="outlined"
            autofocus
            @keyup.enter="saveRenameDay"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="renameDayDialog = false">Cancelar</v-btn>
          <v-btn color="#007FBC" variant="flat" style="color:#fff"
            :disabled="!renameDayLabel.trim()" @click="saveRenameDay"
          >Salvar</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ── Edit Room dialog ────────────────────────────────────────────── -->
    <v-dialog v-model="renameRoomDialog" max-width="420">
      <v-card>
        <v-card-title class="pt-4 pb-2">Editar Sala</v-card-title>
        <v-card-text class="d-flex flex-column gap-3">
          <v-text-field
            v-model="renameRoomName"
            label="Nome da sala"
            variant="outlined"
            autofocus
            @keyup.enter="saveRenameRoom"
          />
          <v-autocomplete
            v-model="renameRoomJudges"
            :items="judgeOptions"
            item-title="judgeName"
            item-value="idJudges"
            label="Juízes"
            variant="outlined"
            multiple
            chips
            closable-chips
            no-data-text="Nenhum juiz cadastrado"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="renameRoomDialog = false">Cancelar</v-btn>
          <v-btn color="#007FBC" variant="flat" style="color:#fff"
            :disabled="!renameRoomName.trim()" @click="saveRenameRoom"
          >Salvar</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
import { ref, computed, watch } from "vue";
import draggable                    from "vuedraggable";
import { useLeadershipSchedule }    from "@/composables/useLeadershipSchedule";
import { useLeadershipSchedulePdf } from "@/composables/useLeadershipSchedulePdf";
import { useApi }                   from "@/composables/useApi";
import { useEventStore }            from "@/stores/eventStore";

const { apiRequest } = useApi();
const eventStore     = useEventStore();

const {
  days, rooms, slots, loading, initialLoading,
  fetchDays, addDay, renameDay, deleteDay,
  fetchRooms, addRoom, renameRoom, deleteRoom,
  fetchSlots, fetchSlotsRaw,
  addSlot, updateSlot, deleteSlot,
} = useLeadershipSchedule();

const { generate: generatePdf } = useLeadershipSchedulePdf();

// ── Selection ──────────────────────────────────────────────────────────────
const selectedDayId  = ref(null);
const selectedRoomId = ref(null);

const selectedDay  = computed(() => days.value.find(d => d.idDay   === selectedDayId.value));
const selectedRoom = computed(() => rooms.value.find(r => r.idRoom === selectedRoomId.value));

const selectDay  = (id) => { selectedDayId.value  = id; loadSlots(); };
const selectRoom = (id) => { selectedRoomId.value = id; loadSlots(); };

const loadSlots = () => {
  if (selectedDayId.value && selectedRoomId.value)
    fetchSlots(selectedDayId.value, selectedRoomId.value);
};

watch(days,  (v) => { if (v.length && !selectedDayId.value)  selectedDayId.value  = v[0].idDay; });
watch(rooms, (v) => { if (v.length && !selectedRoomId.value) selectedRoomId.value = v[0].idRoom; });
watch([selectedDayId, selectedRoomId], ([d, r]) => { if (d && r) fetchSlots(d, r); }, { immediate: true });

// ── Sorted slots ───────────────────────────────────────────────────────────
const toMin = (t = "0") => { const [h, m = 0] = t.split(":").map(Number); return h * 60 + m; };
const sortedSlots = computed(() =>
  [...slots.value].sort((a, b) => toMin(a.slotTime) - toMin(b.slotTime))
);

// ── Judges list ────────────────────────────────────────────────────────────
const judgeOptions = ref([]);
const loadJudges = async () => {
  if (!eventStore.selectedEvent?.value) return;
  try {
    const data = await apiRequest("judges", {
      headers: { eventCode: eventStore.selectedEvent.value },
    });
    judgeOptions.value = data ?? [];
  } catch { judgeOptions.value = []; }
};
loadJudges();

// ── Teams list ─────────────────────────────────────────────────────────────
const teamOptions = ref([]);
const loadTeams = async () => {
  if (!eventStore.selectedEvent?.value) return;
  try {
    const data = await apiRequest("teams", {
      headers: { eventCode: eventStore.selectedEvent.value },
    });
    teamOptions.value = (data ?? []).map(t => ({
      label: `#${t.value}  ${t.text}`,
      id:     t.idTeams,
      number: t.value,
      name:   t.text,
    }));
  } catch { teamOptions.value = []; }
};
loadTeams();

// ── Add slot form ──────────────────────────────────────────────────────────
const form = ref({ slotTime: "", slotType: "team", personName: "", selectedTeam: null });
const addingSlot = ref(false);

const slotTypeOptions = [
  { label: "Estudante", value: "team"  },
  { label: "Almoço",    value: "lunch" },
  { label: "Intervalo", value: "break" },
];

const canAdd = computed(() => {
  if (!form.value.slotTime.trim()) return false;
  if (form.value.slotType === "team") {
    if (!form.value.personName.trim()) return false;
    if (!form.value.selectedTeam) return false;
  }
  return true;
});

const submitSlot = async () => {
  addingSlot.value = true;
  try {
    await addSlot({
      slotTime:      form.value.slotTime.trim(),
      slotType:      form.value.slotType,
      personName:    form.value.personName.trim() || null,
      teamNumber:    form.value.selectedTeam?.number ?? null,
      teamName:      form.value.selectedTeam?.name   ?? null,
      Teams_idTeams: form.value.selectedTeam?.id     ?? null,
      dayId:         selectedDayId.value,
      roomId:        selectedRoomId.value,
    });
    form.value.slotTime    = "";
    form.value.personName  = "";
    form.value.selectedTeam = null;
    loadSlots();
  } finally { addingSlot.value = false; }
};

const removeSlot = async (id) => {
  await deleteSlot(id);
  loadSlots();
};

// ── Drag-and-drop ──────────────────────────────────────────────────────────
const draggableSlots = ref([]);
watch(sortedSlots, (v) => { draggableSlots.value = [...v]; }, { immediate: true });

let preDragSlots = [];
const onDragStart = () => { preDragSlots = [...draggableSlots.value]; };

const onDragEnd = async (evt) => {
  if (evt.oldIndex === evt.newIndex) return;
  const slotA = preDragSlots[evt.oldIndex];
  const slotB = preDragSlots[evt.newIndex];
  swapping.value = true;
  try {
    await Promise.all([
      updateSlot(slotA.idSlot, { slotTime: slotB.slotTime, slotType: slotA.slotType, personName: slotA.personName, teamNumber: slotA.teamNumber, teamName: slotA.teamName, Teams_idTeams: slotA.Teams_idTeams }),
      updateSlot(slotB.idSlot, { slotTime: slotA.slotTime, slotType: slotB.slotType, personName: slotB.personName, teamNumber: slotB.teamNumber, teamName: slotB.teamName, Teams_idTeams: slotB.Teams_idTeams }),
    ]);
    loadSlots();
  } finally { swapping.value = false; }
};

// ── Edit slot ──────────────────────────────────────────────────────────────
const editDialog  = ref(false);
const editTarget  = ref(null);
const editForm    = ref({ slotTime: "", slotType: "team", personName: "", selectedTeam: null });
const savingEdit  = ref(false);

const openEdit = (slot) => {
  editTarget.value = slot;
  editForm.value = {
    slotTime:   slot.slotTime,
    slotType:   slot.slotType,
    personName: slot.personName ?? "",
    selectedTeam: slot.slotType === "team"
      ? (teamOptions.value.find(t => t.id === slot.Teams_idTeams) ?? {
          label: `#${slot.teamNumber}  ${slot.teamName}`,
          id: slot.Teams_idTeams,
          number: slot.teamNumber,
          name: slot.teamName,
        })
      : null,
  };
  editDialog.value = true;
};

const saveEdit = async () => {
  savingEdit.value = true;
  try {
    await updateSlot(editTarget.value.idSlot, {
      slotTime:      editForm.value.slotTime.trim(),
      slotType:      editForm.value.slotType,
      personName:    editForm.value.personName?.trim() || null,
      teamNumber:    editForm.value.selectedTeam?.number ?? null,
      teamName:      editForm.value.selectedTeam?.name   ?? null,
      Teams_idTeams: editForm.value.selectedTeam?.id     ?? null,
    });
    editDialog.value = false;
    loadSlots();
  } finally { savingEdit.value = false; }
};

// ── Swap mode ──────────────────────────────────────────────────────────────
const swapMode  = ref(false);
const swapFirst = ref(null);
const swapping  = ref(false);

const toggleSwapMode = () => { swapMode.value = !swapMode.value; swapFirst.value = null; };
const cancelSwap     = () => { swapMode.value = false; swapFirst.value = null; };

const onSlotClick = async (slot) => {
  if (!swapMode.value) return;
  if (!swapFirst.value) { swapFirst.value = slot; return; }
  if (swapFirst.value.idSlot === slot.idSlot) { swapFirst.value = null; return; }
  swapping.value = true;
  try {
    const [a, b] = [swapFirst.value, slot];
    await Promise.all([
      updateSlot(a.idSlot, { slotTime: b.slotTime, slotType: a.slotType, personName: a.personName, teamNumber: a.teamNumber, teamName: a.teamName, Teams_idTeams: a.Teams_idTeams }),
      updateSlot(b.idSlot, { slotTime: a.slotTime, slotType: b.slotType, personName: b.personName, teamNumber: b.teamNumber, teamName: b.teamName, Teams_idTeams: b.Teams_idTeams }),
    ]);
    loadSlots();
  } finally { swapping.value = false; swapFirst.value = null; swapMode.value = false; }
};

// ── Day CRUD ───────────────────────────────────────────────────────────────
const addDayDialog    = ref(false);
const newDayLabel     = ref("");
const renameDayDialog = ref(false);
const renameDayLabel  = ref("");
const renameDayTarget = ref(null);

const createDay     = async () => { await addDay(newDayLabel.value.trim()); newDayLabel.value = ""; addDayDialog.value = false; };
const openRenameDay = (day) => { renameDayTarget.value = day; renameDayLabel.value = day.label; renameDayDialog.value = true; };
const saveRenameDay = async () => { await renameDay(renameDayTarget.value.idDay, renameDayLabel.value.trim()); renameDayDialog.value = false; };
const confirmDeleteDay = async (day) => {
  if (!confirm(`Excluir o dia "${day.label}"? Todos os horários deste dia serão removidos.`)) return;
  await deleteDay(day.idDay);
  if (selectedDayId.value === day.idDay) selectedDayId.value = days.value[0]?.idDay ?? null;
};

// ── Room CRUD ──────────────────────────────────────────────────────────────
const addRoomDialog    = ref(false);
const newRoomName      = ref("");
const newRoomJudges    = ref([]);
const renameRoomDialog = ref(false);
const renameRoomName   = ref("");
const renameRoomJudges = ref([]);
const renameRoomTarget = ref(null);

const createRoom     = async () => { await addRoom(newRoomName.value.trim(), newRoomJudges.value); newRoomName.value = ""; newRoomJudges.value = []; addRoomDialog.value = false; };
const openRenameRoom = (room) => { renameRoomTarget.value = room; renameRoomName.value = room.name; renameRoomJudges.value = (room.judges ?? []).map(j => j.idJudges); renameRoomDialog.value = true; };
const saveRenameRoom = async () => { await renameRoom(renameRoomTarget.value.idRoom, renameRoomName.value.trim(), renameRoomJudges.value); renameRoomDialog.value = false; };
const confirmDeleteRoom = async (room) => {
  if (!confirm(`Excluir a sala "${room.name}"?`)) return;
  await deleteRoom(room.idRoom);
  if (selectedRoomId.value === room.idRoom) selectedRoomId.value = rooms.value[0]?.idRoom ?? null;
};

// ── PDF ────────────────────────────────────────────────────────────────────
const pdfLoading = ref(false);
const downloadPdf = async () => {
  pdfLoading.value = true;
  try {
    await generatePdf({ days: days.value, rooms: rooms.value, fetchSlotsRaw });
  } finally { pdfLoading.value = false; }
};
</script>

<style scoped>
.label-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.dim-label {
  font-size: 0.68rem;
  font-weight: 700;
  color: #9e9e9e;
  letter-spacing: 0.08em;
  white-space: nowrap;
}

.selectable-chip {
  cursor: pointer;
  transition: transform 0.15s ease;
}
.selectable-chip:hover { transform: scale(1.04); }

.room-judges-hint {
  font-size: 0.65rem;
  opacity: 0.75;
}

.slot-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
}
.slot-table thead th {
  font-weight: 700;
  color: #007FBC;
  border-bottom: 2px solid #007FBC;
  padding: 6px 8px;
  text-align: left;
}
.slot-table tbody tr td {
  padding: 5px 8px;
  border-bottom: 1px solid #eeeeee;
  vertical-align: middle;
}
.slot-table tbody tr:last-child td { border-bottom: none; }
.slot-table tbody tr:hover td { background: #fafafa; }

.special-row td { background: #f5f5f5; font-style: italic; color: #666; }

.person-name {
  font-weight: 600;
  color: #333;
}

.drag-handle { cursor: grab; opacity: 0.4; transition: opacity 0.15s; }
.drag-handle:hover { opacity: 1; }
.drag-ghost { opacity: 0.4; background: #e3f2fd; }

.swap-row { cursor: pointer; }
.swap-row:hover td { background: #e3f2fd !important; }
.swap-selected td { background: #bbdefb !important; font-weight: bold; }
</style>
