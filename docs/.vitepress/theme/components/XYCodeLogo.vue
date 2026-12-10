<script setup lang="ts">
import logoUrl from '../XYCode.png'

withDefaults(defineProps<{ size?: number }>(), { size: 56 })
</script>

<template>
  <img
    class="XYCodeLogo"
    :src="logoUrl"
    :width="size"
    :height="size"
    alt="XY Code"
  />
</template>

<style scoped>
.XYCodeLogo {
  display: block;
  object-fit: contain;
}
</style>
