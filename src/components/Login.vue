<template>
  <v-container class="fill-height" fluid>
    <v-row justify="center" align="center">
      <v-col cols="12" sm="6" md="4" class="text-center">
        <v-progress-circular indeterminate color="primary" size="48" class="mb-4" />
        <div class="text-h6 text-medium-emphasis">{{ $t('login.redirecting') }}</div>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
import { onMounted } from "vue";
import { useAuth0 } from "@auth0/auth0-vue";

const { loginWithRedirect } = useAuth0();

onMounted(() => {
  loginWithRedirect();
});
</script>
