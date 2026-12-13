<template>
  <v-container fluid>
    <!-- Background refresh bar -->
    <v-progress-linear v-if="loading" indeterminate color="primary" height="2" class="refresh-bar" />

    <!-- Header row -->
    <div class="d-flex align-center justify-space-between mb-4">
      <div>
        <div class="text-h6 font-weight-bold">FIRST Leadership Award</div>
        <div class="text-caption text-disabled">Prêmio individual de liderança estudantil</div>
      </div>
      <v-btn
        v-if="isAdmin"
        color="primary"
        prepend-icon="mdi-plus"
        variant="flat"
        size="small"
        @click="openAddDialog"
      >Adicionar Nominado</v-btn>
    </div>

    <!-- Empty state -->
    <v-alert v-if="!loading && nominees.length === 0" type="info" variant="tonal" icon="mdi-account-star-outline">
      Nenhum nominado cadastrado ainda.
    </v-alert>

    <!-- Kanban columns -->
    <v-row v-else dense>
      <v-col
        v-for="col in columns"
        :key="col.status"
        cols="12" sm="6" md="3"
      >
        <v-card elevation="2" class="h-100">
          <v-card-title class="d-flex align-center py-3 px-4" :style="{ background: col.color, gap: '8px' }">
            <v-icon :icon="col.icon" size="18" />
            <span class="text-subtitle-2 font-weight-bold">{{ col.label }}</span>
            <v-spacer />
            <v-chip size="x-small" color="white" variant="flat" style="color:#333">
              {{ byStatus(col.status).length }}
            </v-chip>
          </v-card-title>
          <v-divider />
          <v-card-text class="pa-2">
            <div v-if="byStatus(col.status).length === 0" class="text-caption text-disabled pa-2">
              Nenhum nesta etapa.
            </div>
            <v-card
              v-for="n in byStatus(col.status)"
              :key="n.idNominee"
              class="mb-2 nominee-card"
              variant="outlined"
            >
              <v-card-text class="pa-2">
                <div class="font-weight-bold text-body-2">{{ n.studentName }}</div>
                <div class="text-caption text-disabled">{{ n.teamName ?? n.teamNumber }} · #{{ n.teamNumber }}</div>
              </v-card-text>
              <v-card-actions v-if="isAdmin" class="pa-1 pt-0 justify-end" style="gap:4px">
                <!-- Promote / Demote -->
                <v-btn
                  v-if="col.status !== 'winner'"
                  icon="mdi-arrow-right"
                  size="x-small"
                  variant="text"
                  color="success"
                  :title="'Avançar para ' + nextLabel(col.status)"
                  @click="promote(n)"
                />
                <v-btn
                  v-if="col.status !== 'nominee'"
                  icon="mdi-arrow-left"
                  size="x-small"
                  variant="text"
                  color="warning"
                  :title="'Voltar para ' + prevLabel(col.status)"
                  @click="demote(n)"
                />
                <v-btn
                  icon="mdi-pencil"
                  size="x-small"
                  variant="text"
                  color="primary"
                  @click="openEditDialog(n)"
                />
                <v-btn
                  icon="mdi-trash-can-outline"
                  size="x-small"
                  variant="text"
                  color="error"
                  @click="confirmDelete(n)"
                />
              </v-card-actions>
            </v-card>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Add dialog -->
    <v-dialog v-model="addDialog" max-width="420px">
      <v-card>
        <v-card-title>Adicionar Nominado</v-card-title>
        <v-card-text class="pt-2">
          <v-text-field
            v-model="form.studentName"
            label="Nome do estudante"
            variant="outlined"
            density="comfortable"
            class="mb-3"
          />
          <v-text-field
            v-model="form.teamNumber"
            label="Número da equipe"
            variant="outlined"
            density="comfortable"
            class="mb-3"
          />
          <v-text-field
            v-model="form.teamName"
            label="Nome da equipe (opcional)"
            variant="outlined"
            density="comfortable"
          />
        </v-card-text>
        <v-card-actions class="justify-end px-4 pb-4" style="gap:8px">
          <v-btn variant="text" @click="addDialog = false">Cancelar</v-btn>
          <v-btn color="primary" variant="flat" :loading="saving" @click="submitAdd">Adicionar</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Edit dialog -->
    <v-dialog v-model="editDialog" max-width="420px">
      <v-card v-if="editTarget">
        <v-card-title>Editar Nominado</v-card-title>
        <v-card-text class="pt-2">
          <v-text-field v-model="editForm.studentName" label="Nome do estudante" variant="outlined" density="comfortable" class="mb-3" />
          <v-text-field v-model="editForm.teamNumber"  label="Número da equipe" variant="outlined" density="comfortable" class="mb-3" />
          <v-text-field v-model="editForm.teamName"    label="Nome da equipe"   variant="outlined" density="comfortable" />
        </v-card-text>
        <v-card-actions class="justify-end px-4 pb-4" style="gap:8px">
          <v-btn variant="text" @click="editDialog = false">Cancelar</v-btn>
          <v-btn color="primary" variant="flat" :loading="saving" @click="submitEdit">Salvar</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup>
import { ref, reactive, computed } from "vue";
import { useAuth0 } from "@auth0/auth0-vue";
import { useFTCLeadership } from "@/composables/useFTCLeadership";

const { user } = useAuth0();
const isAdmin = computed(() =>
  (user.value?.["https://myapp.example.com/roles"] ?? []).includes("admin")
);

const { nominees, loading, addNominee, updateNominee, removeNominee } = useFTCLeadership();

const STATUS_ORDER = ["nominee", "semifinalist", "finalist", "winner"];

const columns = [
  { status: "nominee",      label: "Nominados",      color: "#F5F5F5", icon: "mdi-account-multiple-outline" },
  { status: "semifinalist", label: "Semi-finalistas", color: "#E3F2FD", icon: "mdi-account-filter-outline" },
  { status: "finalist",     label: "Finalistas",      color: "#FFF8E1", icon: "mdi-star-outline" },
  { status: "winner",       label: "Vencedor",        color: "#F3E5F5", icon: "mdi-trophy" },
];

const byStatus = (status) => nominees.value.filter((n) => n.status === status);

const nextStatus = (s) => STATUS_ORDER[STATUS_ORDER.indexOf(s) + 1] ?? s;
const prevStatus = (s) => STATUS_ORDER[STATUS_ORDER.indexOf(s) - 1] ?? s;
const nextLabel  = (s) => columns.find(c => c.status === nextStatus(s))?.label ?? "";
const prevLabel  = (s) => columns.find(c => c.status === prevStatus(s))?.label ?? "";

const promote = (n) => updateNominee(n.idNominee, { status: nextStatus(n.status) });
const demote  = (n) => updateNominee(n.idNominee, { status: prevStatus(n.status) });

// ── Add dialog ────────────────────────────────────────────────────────────────
const addDialog = ref(false);
const saving    = ref(false);
const form = reactive({ studentName: "", teamNumber: "", teamName: "" });

const openAddDialog = () => {
  form.studentName = "";
  form.teamNumber  = "";
  form.teamName    = "";
  addDialog.value  = true;
};

const submitAdd = async () => {
  if (!form.studentName.trim() || !form.teamNumber.trim()) return;
  saving.value = true;
  try {
    await addNominee(form.studentName.trim(), form.teamNumber.trim(), form.teamName.trim() || null);
    addDialog.value = false;
  } finally {
    saving.value = false;
  }
};

// ── Edit dialog ───────────────────────────────────────────────────────────────
const editDialog = ref(false);
const editTarget = ref(null);
const editForm   = reactive({ studentName: "", teamNumber: "", teamName: "" });

const openEditDialog = (n) => {
  editTarget.value       = n;
  editForm.studentName   = n.studentName;
  editForm.teamNumber    = n.teamNumber;
  editForm.teamName      = n.teamName ?? "";
  editDialog.value       = true;
};

const submitEdit = async () => {
  saving.value = true;
  try {
    await updateNominee(editTarget.value.idNominee, {
      studentName: editForm.studentName.trim(),
      teamNumber:  editForm.teamNumber.trim(),
      teamName:    editForm.teamName.trim() || null,
    });
    editDialog.value = false;
  } finally {
    saving.value = false;
  }
};

// ── Delete ────────────────────────────────────────────────────────────────────
const confirmDelete = async (n) => {
  if (!confirm(`Remover ${n.studentName} da lista?`)) return;
  await removeNominee(n.idNominee);
};
</script>

<style scoped>
.refresh-bar {
  position: sticky;
  top: 0;
  z-index: 10;
  margin-bottom: 4px;
}

.nominee-card {
  transition: box-shadow 0.2s;
}
.nominee-card:hover {
  box-shadow: 0 2px 8px rgba(0,0,0,0.15) !important;
}
</style>
