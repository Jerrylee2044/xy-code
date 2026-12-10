<script setup lang="ts">
</script>

<template>
  <svg
    class="wordmark"
    viewBox="0 0 286 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    aria-label="XY Code"
  >
    <text
      x="0"
      y="49"
      class="wordmark-text"
      font-size="56"
      font-weight="700"
      letter-spacing="-1.5"
      dominant-baseline="alphabetic"
    >
      <tspan fill="currentColor">XY</tspan>
      <tspan fill="#8B6BFF"> Code</tspan>
    </text>
  </svg>
</template>

<style scoped>
.wordmark {
  display: block;
  width: 100%;
  height: auto;
  color: var(--color-text);
}
.wordmark-text {
  font-family: var(--font-sans, system-ui, sans-serif);
}
</style>
