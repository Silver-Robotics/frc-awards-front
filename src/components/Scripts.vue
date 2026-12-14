<template>
  <v-container fluid>
    <!-- Background refresh indicator -->
    <v-progress-linear
      v-if="refreshing"
      indeterminate
      color="primary"
      height="2"
      class="refresh-bar"
    />

    <CardTitlePage
      :titulo="$t('scripts.title')"
      icon="mdi-script-text-outline"
      :body="$t('scripts.description')"
    />

    <!-- Toolbar: summary chips + PDF export -->
    <div v-if="!loading" class="d-flex flex-wrap align-center justify-space-between mb-5" style="gap:8px; row-gap:8px">
      <div class="d-flex flex-wrap" style="gap:8px">
        <v-chip size="small" color="primary" variant="tonal" prepend-icon="mdi-trophy-outline">
          {{ winners.length }} {{ $t('scripts.winnersCount') }}
        </v-chip>
        <v-chip size="small" color="warning" variant="tonal" prepend-icon="mdi-clock-outline">
          {{ pendingCount }} {{ $t('scripts.pendingCount') }}
        </v-chip>
        <v-chip size="small" color="success" variant="tonal" prepend-icon="mdi-check-circle-outline">
          {{ acceptedCount }} {{ $t('scripts.acceptedCount') }}
        </v-chip>
      </div>
      <v-btn
        size="small"
        variant="tonal"
        color="error"
        prepend-icon="mdi-file-pdf-box"
        :loading="pdfLoading"
        @click="exportPdf"
      >
        {{ $t('scripts.exportPdf') }}
      </v-btn>
    </div>

    <!-- Loading -->
    <v-row v-if="loading">
      <v-col v-for="n in 4" :key="n" cols="12" md="6">
        <v-skeleton-loader type="card" elevation="1" />
      </v-col>
    </v-row>

    <template v-else>

      <!-- ══════════════════════════════════════════════════════════════════ -->
      <!-- IMPACT AWARD — FRC only, outside the nominations system           -->
      <!-- ══════════════════════════════════════════════════════════════════ -->
      <v-card v-if="!isFTC" elevation="3" class="script-card mb-6 impact-card" :class="cardBorderClass('Impact Award')">

        <!-- Header -->
        <v-card-title class="pb-1 pt-3 px-4 d-flex align-center" style="gap:8px; flex-wrap:wrap">
          <v-chip size="x-small" color="#B8860B" variant="flat" label style="color:#fff">
            {{ $t('scripts.impact.badge') }}
          </v-chip>
          <v-icon icon="mdi-crown" color="#B8860B" size="18" />
          <span class="text-subtitle-1 font-weight-bold">{{ $t('scripts.impact.name') }}</span>
        </v-card-title>

        <!-- Winner subtitle (once declared) -->
        <template v-if="impactScript">
          <!-- Editing winner -->
          <div v-if="editingImpactWinner" class="px-4 pb-3 pt-1 d-flex align-center flex-wrap" style="gap:8px">
            <v-autocomplete
              v-model="impactWinnerTeam"
              :items="teams"
              :item-title="t => `#${t.value} — ${t.text}`"
              :item-value="t => t"
              :loading="teamsLoading"
              :label="$t('scripts.impact.selectTeam')"
              variant="outlined"
              density="compact"
              clearable
              return-object
              hide-details
              style="min-width:220px; flex:1"
            />
            <v-btn
              size="small" variant="flat" color="primary"
              :loading="savingImpactWinner"
              :disabled="!impactWinnerTeam"
              @click="handleImpactUpdateWinner"
            >{{ $t('scripts.impact.confirmWinner') }}</v-btn>
            <v-btn
              size="small" variant="text"
              @click="editingImpactWinner = false; impactWinnerTeam = null"
            >{{ $t('scripts.cancel') }}</v-btn>
          </div>
          <!-- Static display -->
          <v-card-subtitle v-else class="px-4 pb-2 d-flex align-center" style="gap:6px">
            <strong>#{{ impactScript.teamNumber }}</strong>
            <span class="text-medium-emphasis">{{ impactScript.teamName }}</span>
            <v-btn
              v-if="isAdmin"
              size="x-small" variant="text" icon="mdi-pencil-outline"
              density="compact"
              style="margin-left:2px"
              @click="editingImpactWinner = true"
            />
          </v-card-subtitle>
        </template>

        <v-divider />

        <v-card-text class="px-4 pt-3 pb-4">

          <!-- ── No winner declared yet ──────────────────────────────── -->
          <template v-if="!impactScript">

            <!-- Non-admin: locked -->
            <div v-if="!isAdmin" class="d-flex align-center justify-center py-5" style="gap:8px">
              <v-icon icon="mdi-lock-outline" color="#B8860B" size="20" />
              <span class="text-medium-emphasis text-body-2">{{ $t('scripts.impact.notAnnounced') }}</span>
            </div>

            <!-- Admin: declare winner form -->
            <div v-else>
              <p class="text-caption text-medium-emphasis mb-3">{{ $t('scripts.impact.declareHint') }}</p>
              <v-row dense>
                <v-col cols="12">
                  <v-autocomplete
                    v-model="impactForm.selectedTeam"
                    :items="teams"
                    :item-title="t => `#${t.value} — ${t.text}`"
                    :item-value="t => t"
                    :label="$t('scripts.impact.selectTeam')"
                    :loading="teamsLoading"
                    variant="outlined"
                    density="compact"
                    clearable
                    return-object
                  />
                </v-col>
                <v-col cols="12">
                  <v-textarea
                    v-model="impactForm.scriptText"
                    :label="$t('scripts.impact.scriptOptional')"
                    variant="outlined"
                    density="comfortable"
                    rows="4"
                    auto-grow
                    class="script-textarea"
                  />
                </v-col>
              </v-row>
              <v-btn
                color="#B8860B"
                variant="flat"
                size="small"
                prepend-icon="mdi-crown"
                style="color:#fff"
                :loading="savingImpact"
                :disabled="!impactForm.selectedTeam"
                @click="handleImpactDeclare"
              >
                {{ $t('scripts.impact.declareWinner') }}
              </v-btn>
            </div>
          </template>

          <!-- ── Winner declared, no script submitted yet ───────────── -->
          <template v-else-if="!impactScript.scriptText && !isEditing('Impact Award')">
            <div class="d-flex align-center justify-center py-4" style="gap:8px">
              <v-icon icon="mdi-file-edit-outline" color="#B8860B" size="18" />
              <span class="text-body-2 text-medium-emphasis">{{ $t('scripts.impact.noScriptYet') }}</span>
            </div>
            <div class="d-flex justify-center">
              <v-btn
                prepend-icon="mdi-pencil-plus-outline"
                variant="tonal"
                color="#B8860B"
                size="small"
                @click="openEditor('Impact Award')"
              >
                {{ $t('scripts.writeScript') }}
              </v-btn>
            </div>
          </template>

          <!-- ── Inline editor ──────────────────────────────────────── -->
          <template v-else-if="isEditing('Impact Award')">
            <v-textarea
              v-model="editingDraft['Impact Award']"
              :placeholder="$t('scripts.placeholder')"
              rows="6"
              auto-grow
              variant="outlined"
              density="comfortable"
              class="script-textarea mb-3"
            />
            <div class="d-flex" style="gap:8px">
              <v-btn
                color="primary"
                size="small"
                variant="flat"
                :loading="saving['Impact Award']"
                :disabled="!editingDraft['Impact Award']?.trim()"
                @click="handleImpactSubmitScript"
              >
                {{ $t('scripts.submit') }}
              </v-btn>
              <v-btn size="small" variant="text" @click="closeEditor('Impact Award')">
                {{ $t('scripts.cancel') }}
              </v-btn>
            </div>
          </template>

          <!-- ── Script display ─────────────────────────────────────── -->
          <template v-else>
            <!-- Status row -->
            <div class="d-flex align-center flex-wrap mb-3" style="gap:8px">
              <v-chip
                size="small"
                :color="statusColor(impactScript.status)"
                variant="flat"
                :prepend-icon="statusIcon(impactScript.status)"
                style="color:#fff"
              >
                {{ $t(`scripts.status.${impactScript.status}`) }}
              </v-chip>
              <span v-if="impactScript.submittedBy" class="text-caption text-medium-emphasis">
                {{ $t('scripts.by') }} {{ impactScript.submittedBy }}
              </span>
            </div>

            <!-- Script text -->
            <div class="script-display mb-4">{{ impactScript.scriptText }}</div>

            <!-- Actions -->
            <div class="d-flex flex-wrap" style="gap:8px">

              <!-- Accepted: copy -->
              <v-btn
                v-if="impactScript.status === 'accepted'"
                size="small"
                variant="tonal"
                :color="copiedAward === 'Impact Award' ? 'success' : '#B8860B'"
                :prepend-icon="copiedAward === 'Impact Award' ? 'mdi-check' : 'mdi-content-copy'"
                @click="copyScript('Impact Award', impactScript.scriptText)"
              >
                {{ copiedAward === 'Impact Award' ? $t('scripts.copied') : $t('scripts.copy') }}
              </v-btn>

              <!-- Accepted (admin): edit or send back -->
              <template v-if="isAdmin && impactScript.status === 'accepted'">
                <v-btn
                  size="small" variant="tonal" color="warning"
                  prepend-icon="mdi-pencil-outline"
                  @click="openEditor('Impact Award', impactScript.scriptText)"
                >{{ $t('scripts.edit') }}</v-btn>
                <v-btn
                  size="small" variant="tonal" color="error"
                  prepend-icon="mdi-arrow-u-left-top"
                  :loading="saving['Impact Award_reject']"
                  @click="handleReject('Impact Award')"
                >{{ $t('scripts.sendBack') }}</v-btn>
              </template>

              <!-- Rejected: edit -->
              <v-btn
                v-if="impactScript.status === 'rejected'"
                size="small" variant="tonal" color="warning"
                prepend-icon="mdi-pencil-outline"
                @click="openEditor('Impact Award', impactScript.scriptText)"
              >{{ $t('scripts.edit') }}</v-btn>

              <!-- Admin: accept / reject when pending -->
              <template v-if="isAdmin && impactScript.status === 'pending'">
                <v-btn
                  size="small" variant="flat" color="success"
                  prepend-icon="mdi-check-circle-outline"
                  :loading="saving['Impact Award_accept']"
                  @click="handleAccept('Impact Award')"
                >{{ $t('scripts.accept') }}</v-btn>
                <v-btn
                  size="small" variant="flat" color="error"
                  prepend-icon="mdi-arrow-u-left-top"
                  :loading="saving['Impact Award_reject']"
                  @click="handleReject('Impact Award')"
                >{{ $t('scripts.sendBack') }}</v-btn>
              </template>

            </div>
          </template>

        </v-card-text>
      </v-card>

      <!-- ══════════════════════════════════════════════════════════════════ -->
      <!-- INSPIRE AWARD — FTC only, one card per allowed placement           -->
      <!-- ══════════════════════════════════════════════════════════════════ -->
      <v-card
        v-if="isFTC"
        v-for="placement in inspirePlacements"
        :key="`inspire-${placement}`"
        elevation="3"
        class="script-card mb-4 inspire-card"
        :class="cardBorderClass('Inspire Award')"
      >
        <!-- Header -->
        <v-card-title class="pb-1 pt-3 px-4 d-flex align-center" style="gap:8px; flex-wrap:wrap">
          <v-chip size="x-small" color="#5C2D91" variant="flat" label style="color:#fff">
            {{ $t('scripts.inspire.badge') }}
          </v-chip>
          <v-icon icon="mdi-star-circle" color="#5C2D91" size="18" />
          <span class="text-subtitle-1 font-weight-bold">
            {{ $t('scripts.inspire.name') }}
            <span v-if="maxInspirePlacements > 1" class="text-caption text-medium-emphasis ml-1">— {{ placementLabel(placement) }}</span>
          </span>
        </v-card-title>

        <!-- Winner subtitle (once declared) -->
        <template v-if="inspireScripts.get(placement)">
          <div v-if="editingInspireWinner[placement]" class="px-4 pb-3 pt-1 d-flex align-center flex-wrap" style="gap:8px">
            <v-autocomplete
              v-model="inspireWinnerTeam[placement]"
              :items="inspireTeamOptions"
              :item-title="t => `#${t.value} — ${t.text}`"
              :item-value="t => t"
              :loading="teamsLoading"
              :label="$t('scripts.inspire.selectTeam')"
              variant="outlined"
              density="compact"
              clearable
              return-object
              hide-details
              style="min-width:220px; flex:1"
            />
            <v-btn
              size="small" variant="flat" color="#5C2D91"
              :loading="savingInspireWinner[placement]"
              :disabled="!inspireWinnerTeam[placement]"
              style="color:#fff"
              @click="handleInspireUpdateWinner(placement)"
            >{{ $t('scripts.inspire.confirmWinner') }}</v-btn>
            <v-btn size="small" variant="text" @click="editingInspireWinner[placement] = false; inspireWinnerTeam[placement] = null">
              {{ $t('scripts.cancel') }}
            </v-btn>
          </div>
          <v-card-subtitle v-else class="px-4 pb-2 d-flex align-center" style="gap:6px">
            <strong>#{{ inspireScripts.get(placement).teamNumber }}</strong>
            <span class="text-medium-emphasis">{{ inspireScripts.get(placement).teamName }}</span>
            <v-btn
              v-if="isAdmin"
              size="x-small" variant="text" icon="mdi-pencil-outline"
              density="compact"
              style="margin-left:2px"
              @click="editingInspireWinner[placement] = true"
            />
          </v-card-subtitle>
        </template>

        <v-divider />

        <v-card-text class="px-4 pt-3 pb-4">

          <!-- No winner declared yet -->
          <template v-if="!inspireScripts.get(placement)">
            <div v-if="!isAdmin" class="d-flex align-center justify-center py-5" style="gap:8px">
              <v-icon icon="mdi-lock-outline" color="#5C2D91" size="20" />
              <span class="text-medium-emphasis text-body-2">{{ $t('scripts.inspire.notAnnounced') }}</span>
            </div>
            <div v-else>
              <p class="text-caption text-medium-emphasis mb-3">{{ $t('scripts.inspire.declareHint') }}</p>
              <v-row dense>
                <v-col cols="12">
                  <v-autocomplete
                    v-model="getInspireForm(placement).selectedTeam"
                    :items="inspireTeamOptions"
                    :item-title="t => `#${t.value} — ${t.text}`"
                    :item-value="t => t"
                    :label="$t('scripts.inspire.selectTeam')"
                    :loading="teamsLoading"
                    variant="outlined"
                    density="compact"
                    clearable
                    return-object
                  />
                </v-col>
                <v-col cols="12">
                  <v-textarea
                    v-model="getInspireForm(placement).scriptText"
                    :label="$t('scripts.inspire.scriptOptional')"
                    variant="outlined"
                    density="comfortable"
                    rows="4"
                    auto-grow
                    class="script-textarea"
                  />
                </v-col>
              </v-row>
              <v-btn
                color="#5C2D91" variant="flat" size="small"
                prepend-icon="mdi-star-circle" style="color:#fff"
                :loading="savingInspire[placement]"
                :disabled="!getInspireForm(placement).selectedTeam"
                @click="handleInspireDeclare(placement)"
              >{{ $t('scripts.inspire.declareWinner') }}</v-btn>
            </div>
          </template>

          <!-- Winner declared, no script yet -->
          <template v-else-if="!inspireScripts.get(placement).scriptText && !isEditing(`Inspire Award_${placement}`)">
            <div class="d-flex align-center justify-center py-4" style="gap:8px">
              <v-icon icon="mdi-file-edit-outline" color="#5C2D91" size="18" />
              <span class="text-body-2 text-medium-emphasis">{{ $t('scripts.inspire.noScriptYet') }}</span>
            </div>
            <div class="d-flex justify-center">
              <v-btn prepend-icon="mdi-pencil-plus-outline" variant="tonal" color="#5C2D91" size="small"
                @click="openEditor(`Inspire Award_${placement}`)">
                {{ $t('scripts.writeScript') }}
              </v-btn>
            </div>
          </template>

          <!-- Inline editor -->
          <template v-else-if="isEditing(`Inspire Award_${placement}`)">
            <v-textarea
              v-model="editingDraft[`Inspire Award_${placement}`]"
              :placeholder="$t('scripts.placeholder')"
              rows="6" auto-grow variant="outlined" density="comfortable"
              class="script-textarea mb-3"
            />
            <div class="d-flex" style="gap:8px">
              <v-btn
                color="primary" size="small" variant="flat"
                :loading="saving[`Inspire Award_${placement}`]"
                :disabled="!editingDraft[`Inspire Award_${placement}`]?.trim()"
                @click="handleInspireSubmitScript(placement)"
              >{{ $t('scripts.submit') }}</v-btn>
              <v-btn size="small" variant="text" @click="closeEditor(`Inspire Award_${placement}`)">{{ $t('scripts.cancel') }}</v-btn>
            </div>
          </template>

          <!-- Script display -->
          <template v-else>
            <div class="d-flex align-center flex-wrap mb-3" style="gap:8px">
              <v-chip
                size="small"
                :color="statusColor(inspireScripts.get(placement).status)"
                variant="flat"
                :prepend-icon="statusIcon(inspireScripts.get(placement).status)"
                style="color:#fff"
              >{{ $t(`scripts.status.${inspireScripts.get(placement).status}`) }}</v-chip>
              <span v-if="inspireScripts.get(placement).submittedBy" class="text-caption text-medium-emphasis">
                {{ $t('scripts.by') }} {{ inspireScripts.get(placement).submittedBy }}
              </span>
            </div>
            <div class="script-display mb-4">{{ inspireScripts.get(placement).scriptText }}</div>
            <div class="d-flex flex-wrap" style="gap:8px">
              <v-btn
                v-if="inspireScripts.get(placement).status === 'accepted'"
                size="small" variant="tonal"
                :color="copiedAward === `Inspire Award_${placement}` ? 'success' : '#5C2D91'"
                :prepend-icon="copiedAward === `Inspire Award_${placement}` ? 'mdi-check' : 'mdi-content-copy'"
                @click="copyScript(`Inspire Award_${placement}`, inspireScripts.get(placement).scriptText)"
              >{{ copiedAward === `Inspire Award_${placement}` ? $t('scripts.copied') : $t('scripts.copy') }}</v-btn>

              <template v-if="isAdmin && inspireScripts.get(placement).status === 'accepted'">
                <v-btn size="small" variant="tonal" color="warning" prepend-icon="mdi-pencil-outline"
                  @click="openEditor(`Inspire Award_${placement}`, inspireScripts.get(placement).scriptText)">{{ $t('scripts.edit') }}</v-btn>
                <v-btn size="small" variant="tonal" color="error" prepend-icon="mdi-arrow-u-left-top"
                  :loading="saving[`Inspire Award_${placement}_reject`]"
                  @click="handleReject('Inspire Award', inspireScripts.get(placement).idScripts)">{{ $t('scripts.sendBack') }}</v-btn>
              </template>

              <v-btn
                v-if="inspireScripts.get(placement).status === 'rejected'"
                size="small" variant="tonal" color="warning" prepend-icon="mdi-pencil-outline"
                @click="openEditor(`Inspire Award_${placement}`, inspireScripts.get(placement).scriptText)">{{ $t('scripts.edit') }}</v-btn>

              <template v-if="isAdmin && inspireScripts.get(placement).status === 'pending'">
                <v-btn size="small" variant="flat" color="success" prepend-icon="mdi-check-circle-outline"
                  :loading="saving[`Inspire Award_${placement}_accept`]"
                  @click="handleAccept('Inspire Award', inspireScripts.get(placement).idScripts)">{{ $t('scripts.accept') }}</v-btn>
                <v-btn size="small" variant="flat" color="error" prepend-icon="mdi-arrow-u-left-top"
                  :loading="saving[`Inspire Award_${placement}_reject`]"
                  @click="handleReject('Inspire Award', inspireScripts.get(placement).idScripts)">{{ $t('scripts.sendBack') }}</v-btn>
              </template>
            </div>
          </template>

        </v-card-text>
      </v-card>
      <div v-if="isFTC" class="mb-6" />

      <!-- ══════════════════════════════════════════════════════════════════ -->
      <!-- FIRST LEADERSHIP AWARD — FTC only, free-text winner entry         -->
      <!-- ══════════════════════════════════════════════════════════════════ -->
      <v-card v-if="isFTC" elevation="3" class="script-card mb-6 leadership-card" :class="cardBorderClass('FIRST Leadership Award')">

        <!-- Header -->
        <v-card-title class="pb-1 pt-3 px-4 d-flex align-center" style="gap:8px; flex-wrap:wrap">
          <v-chip size="x-small" color="#1565C0" variant="flat" label style="color:#fff">
            FIRST Leadership Award
          </v-chip>
          <v-icon icon="mdi-account-star" color="#1565C0" size="18" />
          <span class="text-subtitle-1 font-weight-bold">FIRST Leadership Award</span>
        </v-card-title>

        <!-- Winner subtitle (once declared) -->
        <template v-if="leadershipScript">
          <div v-if="editingLeadershipWinner" class="px-4 pb-3 pt-1 d-flex align-center flex-wrap" style="gap:8px">
            <v-text-field
              v-model="leadershipWinnerName"
              label="Nome do estudante"
              variant="outlined"
              density="compact"
              hide-details
              style="min-width:180px; flex:1"
            />
            <v-text-field
              v-model="leadershipWinnerTeam"
              label="Equipe"
              variant="outlined"
              density="compact"
              hide-details
              style="max-width:120px"
            />
            <v-btn
              size="small" variant="flat" color="#1565C0"
              :loading="savingLeadershipWinner"
              :disabled="!leadershipWinnerName.trim()"
              style="color:#fff"
              @click="handleLeadershipUpdateWinner"
            >Confirmar</v-btn>
            <v-btn size="small" variant="text" @click="editingLeadershipWinner = false">
              {{ $t('scripts.cancel') }}
            </v-btn>
          </div>
          <v-card-subtitle v-else class="px-4 pb-2 d-flex align-center" style="gap:6px">
            <strong>{{ leadershipScript.teamName }}</strong>
            <span v-if="leadershipScript.teamNumber !== '—'" class="text-medium-emphasis">· Equipe #{{ leadershipScript.teamNumber }}</span>
            <v-btn
              v-if="isAdmin"
              size="x-small" variant="text" icon="mdi-pencil-outline"
              density="compact"
              style="margin-left:2px"
              @click="editingLeadershipWinner = true; leadershipWinnerName = leadershipScript.teamName; leadershipWinnerTeam = leadershipScript.teamNumber !== '—' ? leadershipScript.teamNumber : ''"
            />
          </v-card-subtitle>
        </template>

        <v-divider />

        <v-card-text class="px-4 pt-3 pb-4">

          <!-- No winner declared yet -->
          <template v-if="!leadershipScript">
            <div v-if="!isAdmin" class="d-flex align-center justify-center py-5" style="gap:8px">
              <v-icon icon="mdi-lock-outline" color="#1565C0" size="20" />
              <span class="text-medium-emphasis text-body-2">Vencedor ainda não anunciado</span>
            </div>
            <div v-else>
              <p class="text-caption text-medium-emphasis mb-3">Digite o nome do vencedor para liberar o script.</p>
              <v-row dense>
                <v-col cols="8">
                  <v-text-field
                    v-model="leadershipForm.studentName"
                    label="Nome do estudante"
                    variant="outlined"
                    density="compact"
                  />
                </v-col>
                <v-col cols="4">
                  <v-text-field
                    v-model="leadershipForm.teamNumber"
                    label="Equipe (nº)"
                    variant="outlined"
                    density="compact"
                  />
                </v-col>
              </v-row>
              <v-btn
                color="#1565C0"
                variant="flat"
                size="small"
                prepend-icon="mdi-account-star"
                style="color:#fff"
                :loading="savingLeadership"
                :disabled="!leadershipForm.studentName.trim()"
                @click="handleLeadershipDeclare"
              >Declarar vencedor</v-btn>
            </div>
          </template>

          <!-- Winner declared, no script yet -->
          <template v-else-if="!leadershipScript.scriptText && !isEditing(LEADERSHIP_AWARD)">
            <div class="d-flex align-center justify-center py-4" style="gap:8px">
              <v-icon icon="mdi-file-edit-outline" color="#1565C0" size="18" />
              <span class="text-body-2 text-medium-emphasis">Nenhum script escrito ainda.</span>
            </div>
            <div class="d-flex justify-center">
              <v-btn prepend-icon="mdi-pencil-plus-outline" variant="tonal" color="#1565C0" size="small" @click="openEditor(LEADERSHIP_AWARD)">
                {{ $t('scripts.writeScript') }}
              </v-btn>
            </div>
          </template>

          <!-- Inline editor -->
          <template v-else-if="isEditing(LEADERSHIP_AWARD)">
            <v-textarea
              v-model="editingDraft[LEADERSHIP_AWARD]"
              :placeholder="$t('scripts.placeholder')"
              rows="6"
              auto-grow
              variant="outlined"
              density="comfortable"
              class="script-textarea mb-3"
            />
            <div class="d-flex" style="gap:8px">
              <v-btn
                color="primary" size="small" variant="flat"
                :loading="saving[LEADERSHIP_AWARD]"
                :disabled="!editingDraft[LEADERSHIP_AWARD]?.trim()"
                @click="handleLeadershipSubmitScript"
              >{{ $t('scripts.submit') }}</v-btn>
              <v-btn size="small" variant="text" @click="closeEditor(LEADERSHIP_AWARD)">{{ $t('scripts.cancel') }}</v-btn>
            </div>
          </template>

          <!-- Script display -->
          <template v-else>
            <div class="d-flex align-center flex-wrap mb-3" style="gap:8px">
              <v-chip
                size="small"
                :color="statusColor(leadershipScript.status)"
                variant="flat"
                :prepend-icon="statusIcon(leadershipScript.status)"
                style="color:#fff"
              >{{ $t(`scripts.status.${leadershipScript.status}`) }}</v-chip>
              <span v-if="leadershipScript.submittedBy" class="text-caption text-medium-emphasis">
                {{ $t('scripts.by') }} {{ leadershipScript.submittedBy }}
              </span>
            </div>

            <div class="script-display mb-4">{{ leadershipScript.scriptText }}</div>

            <div class="d-flex flex-wrap" style="gap:8px">
              <v-btn
                v-if="leadershipScript.status === 'accepted'"
                size="small" variant="tonal"
                :color="copiedAward === LEADERSHIP_AWARD ? 'success' : '#1565C0'"
                :prepend-icon="copiedAward === LEADERSHIP_AWARD ? 'mdi-check' : 'mdi-content-copy'"
                @click="copyScript(LEADERSHIP_AWARD, leadershipScript.scriptText)"
              >{{ copiedAward === LEADERSHIP_AWARD ? $t('scripts.copied') : $t('scripts.copy') }}</v-btn>

              <template v-if="isAdmin && leadershipScript.status === 'accepted'">
                <v-btn size="small" variant="tonal" color="warning" prepend-icon="mdi-pencil-outline"
                  @click="openEditor(LEADERSHIP_AWARD, leadershipScript.scriptText)">{{ $t('scripts.edit') }}</v-btn>
                <v-btn size="small" variant="tonal" color="error" prepend-icon="mdi-arrow-u-left-top"
                  :loading="saving[LEADERSHIP_AWARD + '_reject']"
                  @click="handleReject(LEADERSHIP_AWARD)">{{ $t('scripts.sendBack') }}</v-btn>
              </template>

              <v-btn
                v-if="leadershipScript.status === 'rejected'"
                size="small" variant="tonal" color="warning" prepend-icon="mdi-pencil-outline"
                @click="openEditor(LEADERSHIP_AWARD, leadershipScript.scriptText)">{{ $t('scripts.edit') }}</v-btn>

              <template v-if="isAdmin && leadershipScript.status === 'pending'">
                <v-btn size="small" variant="flat" color="success" prepend-icon="mdi-check-circle-outline"
                  :loading="saving[LEADERSHIP_AWARD + '_accept']"
                  @click="handleAccept(LEADERSHIP_AWARD)">{{ $t('scripts.accept') }}</v-btn>
                <v-btn size="small" variant="flat" color="error" prepend-icon="mdi-arrow-u-left-top"
                  :loading="saving[LEADERSHIP_AWARD + '_reject']"
                  @click="handleReject(LEADERSHIP_AWARD)">{{ $t('scripts.sendBack') }}</v-btn>
              </template>
            </div>
          </template>

        </v-card-text>
      </v-card>

      <!-- ══════════════════════════════════════════════════════════════════ -->
      <!-- NOMINATION-BASED WINNERS                                          -->
      <!-- ══════════════════════════════════════════════════════════════════ -->

      <!-- No winners yet -->
      <v-alert
        v-if="winners.length === 0"
        type="info"
        variant="tonal"
        icon="mdi-information-outline"
        class="mb-4"
      >
        {{ $t('scripts.noWinners') }}
      </v-alert>

      <!-- Winner cards -->
      <v-row v-else dense>
        <v-col
          v-for="winner in winners"
          :key="winner.awardName"
          cols="12"
          md="6"
        >
          <v-card
            elevation="2"
            class="script-card mb-3"
            :class="cardBorderClass(winner.awardName)"
          >

            <!-- Award header -->
            <v-card-title class="pb-1 pt-3 px-4 d-flex align-center" style="gap:8px; flex-wrap:wrap">
              <v-chip
                v-if="!isFTC"
                size="x-small"
                :color="isMci(winner.awardName) ? 'primary' : 'teal'"
                variant="flat"
                label
                style="color:#fff"
              >{{ isMci(winner.awardName) ? 'MCI' : 'TA' }}</v-chip>
              <span class="text-subtitle-1 font-weight-bold">{{ winner.awardName }}</span>
            </v-card-title>

            <v-card-subtitle class="px-4 pb-2 d-flex align-center" style="gap:6px">
              <strong>#{{ winner.team.teamNumber }}</strong>
              <span class="text-medium-emphasis">{{ winner.team.teamName }}</span>
            </v-card-subtitle>

            <v-divider />

            <!-- Script section -->
            <v-card-text class="px-4 pt-3 pb-4">

              <!-- No script yet -->
              <div v-if="!scriptByAward.get(winner.awardName) && !isEditing(winner.awardName)" class="d-flex justify-center py-4">
                <v-btn
                  prepend-icon="mdi-pencil-plus-outline"
                  variant="tonal"
                  color="primary"
                  size="small"
                  @click="openEditor(winner.awardName)"
                >
                  {{ $t('scripts.writeScript') }}
                </v-btn>
              </div>

              <!-- Inline editor -->
              <div v-else-if="isEditing(winner.awardName)">
                <v-textarea
                  v-model="editingDraft[winner.awardName]"
                  :placeholder="$t('scripts.placeholder')"
                  rows="6"
                  auto-grow
                  variant="outlined"
                  density="comfortable"
                  class="script-textarea mb-3"
                />
                <div class="d-flex" style="gap:8px">
                  <v-btn
                    color="primary"
                    size="small"
                    variant="flat"
                    :loading="saving[winner.awardName]"
                    :disabled="!editingDraft[winner.awardName]?.trim()"
                    @click="handleSubmit(winner)"
                  >
                    {{ $t('scripts.submit') }}
                  </v-btn>
                  <v-btn
                    v-if="scriptByAward.get(winner.awardName)"
                    size="small"
                    variant="text"
                    @click="closeEditor(winner.awardName)"
                  >
                    {{ $t('scripts.cancel') }}
                  </v-btn>
                </div>
              </div>

              <!-- Script display -->
              <div v-else>
                <div class="d-flex align-center flex-wrap mb-3" style="gap:8px">
                  <v-chip
                    size="small"
                    :color="statusColor(scriptByAward.get(winner.awardName).status)"
                    variant="flat"
                    :prepend-icon="statusIcon(scriptByAward.get(winner.awardName).status)"
                    style="color:#fff"
                  >
                    {{ $t(`scripts.status.${scriptByAward.get(winner.awardName).status}`) }}
                  </v-chip>
                  <span
                    v-if="scriptByAward.get(winner.awardName).submittedBy"
                    class="text-caption text-medium-emphasis"
                  >
                    {{ $t('scripts.by') }} {{ scriptByAward.get(winner.awardName).submittedBy }}
                  </span>
                </div>

                <div class="script-display mb-4">{{ scriptByAward.get(winner.awardName).scriptText }}</div>

                <div class="d-flex flex-wrap" style="gap:8px">

                  <!-- Accepted: copy -->
                  <v-btn
                    v-if="scriptByAward.get(winner.awardName).status === 'accepted'"
                    size="small"
                    variant="tonal"
                    :color="copiedAward === winner.awardName ? 'success' : 'primary'"
                    :prepend-icon="copiedAward === winner.awardName ? 'mdi-check' : 'mdi-content-copy'"
                    @click="copyScript(winner.awardName, scriptByAward.get(winner.awardName).scriptText)"
                  >
                    {{ copiedAward === winner.awardName ? $t('scripts.copied') : $t('scripts.copy') }}
                  </v-btn>

                  <!-- Accepted (admin): edit or send back -->
                  <template v-if="isAdmin && scriptByAward.get(winner.awardName).status === 'accepted'">
                    <v-btn
                      size="small" variant="tonal" color="warning"
                      prepend-icon="mdi-pencil-outline"
                      @click="openEditor(winner.awardName, scriptByAward.get(winner.awardName).scriptText)"
                    >{{ $t('scripts.edit') }}</v-btn>
                    <v-btn
                      size="small" variant="tonal" color="error"
                      prepend-icon="mdi-arrow-u-left-top"
                      :loading="saving[winner.awardName + '_reject']"
                      @click="handleReject(winner.awardName)"
                    >{{ $t('scripts.sendBack') }}</v-btn>
                  </template>

                  <!-- Rejected: edit -->
                  <v-btn
                    v-if="scriptByAward.get(winner.awardName).status === 'rejected'"
                    size="small" variant="tonal" color="warning"
                    prepend-icon="mdi-pencil-outline"
                    @click="openEditor(winner.awardName, scriptByAward.get(winner.awardName).scriptText)"
                  >{{ $t('scripts.edit') }}</v-btn>

                  <!-- Admin: accept / reject when pending -->
                  <template v-if="isAdmin && scriptByAward.get(winner.awardName).status === 'pending'">
                    <v-btn
                      size="small" variant="flat" color="success"
                      prepend-icon="mdi-check-circle-outline"
                      :loading="saving[winner.awardName + '_accept']"
                      @click="handleAccept(winner.awardName)"
                    >{{ $t('scripts.accept') }}</v-btn>
                    <v-btn
                      size="small" variant="flat" color="error"
                      prepend-icon="mdi-arrow-u-left-top"
                      :loading="saving[winner.awardName + '_reject']"
                      @click="handleReject(winner.awardName)"
                    >{{ $t('scripts.sendBack') }}</v-btn>
                  </template>

                </div>
              </div>

            </v-card-text>
          </v-card>
        </v-col>
      </v-row>

    </template>

  </v-container>
</template>

<script setup>
import { computed, reactive, ref } from "vue";
import { useAuth0 } from "@auth0/auth0-vue";
import { useAwards } from "@/composables/useAwards";
import { awardTypeForFTC, maxPlacementsForAward } from "@/constants/awards";
import { useScripts } from "@/composables/useScripts";
import { useTeams } from "@/composables/useTeams";
import { useEventStore } from "@/stores/eventStore";
import { useScriptsPdf } from "@/composables/useScriptsPdf";
import { MCI_AWARDS } from "@/constants/awards";
import CardTitlePage from "./CardTitlePage.vue";

const { user } = useAuth0();
const isAdmin = computed(() =>
  (user.value?.["https://myapp.example.com/roles"] ?? []).includes("admin")
);

const eventStore = useEventStore();
const isFTC = computed(() => eventStore.selectedEvent?.program === "ftc");

const { groupedAwards, loading: awardsLoading, refreshing: awardsRefreshing } = useAwards();
const { scriptByAward, impactScript, inspireScript, inspireScripts, leadershipScript, loading: scriptsLoading, refreshing: scriptsRefreshing, submit, resubmit, updateWinner, accept, reject, syncPlacementForWinner } = useScripts();
const { teams, loading: teamsLoading } = useTeams();

const loading    = computed(() => awardsLoading.value || scriptsLoading.value);
const refreshing = computed(() => awardsRefreshing.value || scriptsRefreshing.value);

// Inspire Award: placements available based on team count
const teamCount = computed(() => teams.value?.length ?? 0);
const maxInspirePlacements = computed(() =>
  isFTC.value ? maxPlacementsForAward(awardTypeForFTC("Inspire Award"), teamCount.value) : 0
);
const inspirePlacements = computed(() =>
  Array.from({ length: maxInspirePlacements.value }, (_, i) => i + 1)
);
const placementLabel = (p) => p === 1 ? '1st Place' : p === 2 ? '2nd Place' : '3rd Place';

// ── Winners ───────────────────────────────────────────────────────────────────
// FTC: winner is the team with awarded=true in any group
// FRC: winner is the single nominated team in a group
const winners = computed(() => {
  if (isFTC.value) {
    return groupedAwards.value
      .map((award) => {
        const winner = award.teams.find((t) => t.awarded);
        return winner ? { awardName: award.name, team: winner } : null;
      })
      .filter(Boolean);
  }
  return groupedAwards.value
    .map((award) => {
      const nominated = award.teams.filter((t) => t.nominated);
      return nominated.length === 1
        ? { awardName: award.name, team: nominated[0] }
        : null;
    })
    .filter(Boolean);
});

// ── Summary counts (include Impact Award when it has a script) ────────────────
const pendingCount = computed(() => {
  let n = winners.value.filter((w) => scriptByAward.value.get(w.awardName)?.status === "pending").length;
  if (impactScript.value?.scriptText && impactScript.value.status === "pending") n++;
  // Include all Inspire placements
  for (const s of inspireScripts.value.values()) {
    if (s.scriptText && s.status === "pending") n++;
  }
  return n;
});
const acceptedCount = computed(() => {
  let n = winners.value.filter((w) => scriptByAward.value.get(w.awardName)?.status === "accepted").length;
  if (impactScript.value?.status === "accepted") n++;
  for (const s of inspireScripts.value.values()) {
    if (s.status === "accepted") n++;
  }
  return n;
});

// ── Inline editor state ───────────────────────────────────────────────────────
const editingDraft = reactive({});
const saving       = reactive({});

const isEditing   = (awardName) => awardName in editingDraft;
const openEditor  = (awardName, initial = "") => { editingDraft[awardName] = initial; };
const closeEditor = (awardName) => { delete editingDraft[awardName]; };

// ── Inspire Award: eligible teams (AE + MCI + Think) ─────────────────────────
const inspireEligibleTeams = computed(() =>
  (groupedAwards.value.find(a => a.name === "Inspire Award")?.teams ?? [])
    .map(t => ({ value: t.teamNumber, text: t.teamName }))
);
const inspireTeamOptions = computed(() =>
  inspireEligibleTeams.value.length ? inspireEligibleTeams.value : teams.value
);

// ── Impact Award: declare winner form ─────────────────────────────────────────
const impactForm         = reactive({ selectedTeam: null, scriptText: "" });
const savingImpact       = ref(false);
const editingImpactWinner = ref(false);
const impactWinnerTeam    = ref(null);
const savingImpactWinner  = ref(false);

const handleImpactDeclare = async () => {
  if (!impactForm.selectedTeam) return;
  savingImpact.value = true;
  try {
    await submit(
      "Impact Award",
      String(impactForm.selectedTeam.value),
      impactForm.selectedTeam.text,
      impactForm.scriptText.trim()
    );
    impactForm.selectedTeam = null;
    impactForm.scriptText   = "";
  } finally {
    savingImpact.value = false;
  }
};

const handleImpactUpdateWinner = async () => {
  if (!impactWinnerTeam.value || !impactScript.value) return;
  savingImpactWinner.value = true;
  try {
    await updateWinner(
      impactScript.value.idScripts,
      String(impactWinnerTeam.value.value),
      impactWinnerTeam.value.text
    );
    editingImpactWinner.value = false;
    impactWinnerTeam.value    = null;
  } finally {
    savingImpactWinner.value = false;
  }
};

// ── Inspire Award: declare winner form ───────────────────────────────────────
// Per-placement state for Inspire Award (keyed by placement number 1/2/3)
const inspireForm          = reactive({});  // { [placement]: { selectedTeam, scriptText } }
const savingInspire        = reactive({});  // { [placement]: bool }
const editingInspireWinner = reactive({});  // { [placement]: bool }
const inspireWinnerTeam    = reactive({});  // { [placement]: team }
const savingInspireWinner  = reactive({});  // { [placement]: bool }

const getInspireForm = (p) => {
  if (!inspireForm[p]) inspireForm[p] = { selectedTeam: null, scriptText: "" };
  return inspireForm[p];
};

const handleInspireDeclare = async (placement) => {
  const form = getInspireForm(placement);
  if (!form.selectedTeam) return;
  savingInspire[placement] = true;
  try {
    await submit(
      "Inspire Award",
      String(form.selectedTeam.value),
      form.selectedTeam.text,
      form.scriptText.trim(),
      placement
    );
    await syncPlacementForWinner(form.selectedTeam.value, "Inspire Award", placement);
    form.selectedTeam = null;
    form.scriptText   = "";
  } finally {
    savingInspire[placement] = false;
  }
};

const handleInspireUpdateWinner = async (placement) => {
  const script = inspireScripts.value.get(placement);
  const team   = inspireWinnerTeam[placement];
  if (!team || !script) return;
  savingInspireWinner[placement] = true;
  try {
    await updateWinner(script.idScripts, String(team.value), team.text);
    await syncPlacementForWinner(team.value, "Inspire Award", placement);
    editingInspireWinner[placement] = false;
    inspireWinnerTeam[placement]    = null;
  } finally {
    savingInspireWinner[placement] = false;
  }
};

const handleInspireSubmitScript = async (placement) => {
  const key    = `Inspire Award_${placement}`;
  const script = inspireScripts.value.get(placement);
  const text   = editingDraft[key]?.trim();
  if (!text || !script) return;
  saving[key] = true;
  try {
    await resubmit(script.idScripts, text);
    closeEditor(key);
  } finally {
    saving[key] = false;
  }
};

// ── FIRST Leadership Award (FTC): free-text winner ───────────────────────────
const leadershipForm          = reactive({ studentName: "", teamNumber: "" });
const savingLeadership        = ref(false);
const editingLeadershipWinner = ref(false);
const leadershipWinnerName    = ref("");
const leadershipWinnerTeam    = ref("");
const savingLeadershipWinner  = ref(false);

const LEADERSHIP_AWARD = "FIRST Leadership Award";

const handleLeadershipDeclare = async () => {
  if (!leadershipForm.studentName.trim()) return;
  savingLeadership.value = true;
  try {
    await submit(LEADERSHIP_AWARD, leadershipForm.teamNumber.trim() || "—", leadershipForm.studentName.trim(), "");
    leadershipForm.studentName = "";
    leadershipForm.teamNumber  = "";
  } finally {
    savingLeadership.value = false;
  }
};

const handleLeadershipUpdateWinner = async () => {
  if (!leadershipWinnerName.value.trim() || !leadershipScript.value) return;
  savingLeadershipWinner.value = true;
  try {
    await updateWinner(leadershipScript.value.idScripts, leadershipWinnerTeam.value.trim() || "—", leadershipWinnerName.value.trim());
    editingLeadershipWinner.value = false;
  } finally {
    savingLeadershipWinner.value = false;
  }
};

const handleLeadershipSubmitScript = async () => {
  const text = editingDraft[LEADERSHIP_AWARD]?.trim();
  if (!text || !leadershipScript.value) return;
  saving[LEADERSHIP_AWARD] = true;
  try {
    await resubmit(leadershipScript.value.idScripts, text);
    closeEditor(LEADERSHIP_AWARD);
  } finally {
    saving[LEADERSHIP_AWARD] = false;
  }
};

// ── Impact Award: submit script (when winner is declared but script is empty) ─
const handleImpactSubmitScript = async () => {
  const text = editingDraft["Impact Award"]?.trim();
  if (!text || !impactScript.value) return;
  saving["Impact Award"] = true;
  try {
    await resubmit(impactScript.value.idScripts, text);
    closeEditor("Impact Award");
  } finally {
    saving["Impact Award"] = false;
  }
};

// ── Submit / resubmit (nomination-based awards) ───────────────────────────────
const handleSubmit = async (winner) => {
  const text     = editingDraft[winner.awardName]?.trim();
  const existing = scriptByAward.value.get(winner.awardName);
  if (!text) return;

  saving[winner.awardName] = true;
  try {
    if (existing) {
      await resubmit(existing.idScripts, text);
    } else {
      await submit(winner.awardName, winner.team.teamNumber, winner.team.teamName, text);
    }
    closeEditor(winner.awardName);
  } finally {
    saving[winner.awardName] = false;
  }
};

// ── Admin actions ─────────────────────────────────────────────────────────────
const handleAccept = async (awardName, scriptId = null) => {
  const id = scriptId ?? scriptByAward.value.get(awardName)?.idScripts;
  if (!id) return;
  saving[awardName + "_accept"] = true;
  try { await accept(id); }
  finally { saving[awardName + "_accept"] = false; }
};

const handleReject = async (awardName, scriptId = null) => {
  const id = scriptId ?? scriptByAward.value.get(awardName)?.idScripts;
  if (!id) return;
  saving[awardName + "_reject"] = true;
  try { await reject(id); }
  finally { saving[awardName + "_reject"] = false; }
};

// ── Copy to clipboard ─────────────────────────────────────────────────────────
const copiedAward = ref(null);
const copyScript = async (awardName, text) => {
  try {
    await navigator.clipboard.writeText(text);
    copiedAward.value = awardName;
    setTimeout(() => { copiedAward.value = null; }, 2000);
  } catch { /* clipboard denied */ }
};

// ── PDF export ────────────────────────────────────────────────────────────────
const { generate: generatePdf } = useScriptsPdf();
const pdfLoading = ref(false);

const exportPdf = () => {
  pdfLoading.value = true;
  try {
    generatePdf({
      specialScript:    isFTC.value ? inspireScript.value : impactScript.value,
      specialName:      isFTC.value ? "Inspire Award" : "Impact Award",
      inspireScripts:   isFTC.value ? inspireScripts.value : null,
      leadershipScript: isFTC.value ? leadershipScript.value : null,
      winners:          winners.value,
      scriptByAward:    scriptByAward.value,
      isFTC:            isFTC.value,
    });
  } finally {
    pdfLoading.value = false;
  }
};

// ── Style helpers ─────────────────────────────────────────────────────────────
const isMci = (awardName) => MCI_AWARDS.includes(awardName);

const cardBorderClass = (awardName) => {
  const s = scriptByAward.value.get(awardName)?.status;
  if (s === "accepted") return "border-accepted";
  if (s === "rejected") return "border-rejected";
  if (s === "pending")  return "border-pending";
  return "border-none";
};

const statusColor = (status) => {
  if (status === "accepted") return "success";
  if (status === "rejected") return "error";
  return "warning";
};

const statusIcon = (status) => {
  if (status === "accepted") return "mdi-check-circle";
  if (status === "rejected") return "mdi-arrow-u-left-top";
  return "mdi-clock-outline";
};
</script>

<style scoped>
/* ── Card left-border status indicator ─────────────────────────────────────── */
.script-card { border-left: 4px solid transparent; transition: border-color 0.25s ease; }
.border-accepted { border-left-color: #4CAF50; }
.border-pending  { border-left-color: #FB8C00; }
.border-rejected { border-left-color: #E53935; }
.border-none     { border-left-color: #e0e0e0; }

/* ── Impact Award card extra accent ────────────────────────────────────────── */
.impact-card.border-none { border-left-color: #B8860B; }

/* ── Inspire Award card extra accent ───────────────────────────────────────── */
.inspire-card.border-none    { border-left-color: #5C2D91; }
.leadership-card.border-none { border-left-color: #1565C0; }

.refresh-bar {
  position: sticky;
  top: 0;
  z-index: 10;
  margin: -16px -16px 12px;
}

/* ── Script text display ───────────────────────────────────────────────────── */
.script-display {
  background: #FAFAFA;
  border: 1px solid #EEEEEE;
  border-radius: 6px;
  padding: 14px 16px;
  font-size: 0.88rem;
  line-height: 1.7;
  white-space: pre-wrap;
  color: rgba(0, 0, 0, 0.82);
}

/* ── Textarea ──────────────────────────────────────────────────────────────── */
.script-textarea :deep(textarea) {
  font-size: 0.88rem;
  line-height: 1.7;
}
</style>
