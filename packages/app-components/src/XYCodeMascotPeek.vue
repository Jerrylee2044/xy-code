<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';

const svgRef = ref<SVGSVGElement | null>(null);
let blinkTimer: ReturnType<typeof setTimeout> | undefined;
let enterTimer: ReturnType<typeof setTimeout> | undefined;

function blinkOnce(): void {
  const el = svgRef.value;
  if (!el) return;
  el.classList.remove('blink-now');
  void el.getBoundingClientRect();
  el.classList.add('blink-now');
  clearTimeout(blinkTimer);
  blinkTimer = setTimeout(() => el.classList.remove('blink-now'), 300);
}

function playEntrance(): void {
  const el = svgRef.value;
  if (!el) return;
  el.classList.remove('peek-enter');
  void el.getBoundingClientRect();
  el.classList.add('peek-enter');
  clearTimeout(enterTimer);
  enterTimer = setTimeout(() => el.classList.remove('peek-enter'), 700);
}

defineExpose({ playEntrance });

onBeforeUnmount(() => {
  clearTimeout(blinkTimer);
  clearTimeout(enterTimer);
});
</script>

<template>
  <svg
    ref="svgRef"
    class="mascot-peek"
    viewBox="0 0 65 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    @click="blinkOnce"
  >
    <defs>
      <linearGradient id="xyPeekGradient" x1="8" y1="0" x2="58" y2="36" gradientUnits="userSpaceOnUse">
        <stop stop-color="#B18CFF" />
        <stop offset="1" stop-color="#7B5BFF" />
      </linearGradient>
    </defs>
    <rect x="6" y="0" width="53" height="34" rx="11" fill="url(#xyPeekGradient)" />
    <rect x="13" y="7" width="39" height="20" rx="6" fill="#15131F" />
    <path d="M20 12L24.5 17L20 22" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
    <rect x="28" y="19.5" width="9" height="3" rx="1.5" fill="#F2B02C" />
    <path d="M58 3L59.2 6.2L62.4 7.4L59.2 8.6L58 11.8L56.8 8.6L53.6 7.4L56.8 6.2L58 3Z" fill="#F2B02C" />
  </svg>
</template>

<style scoped>
.mascot-peek {
  display: block;
  width: 100%;
  height: auto;
  cursor: pointer;
  user-select: none;
  touch-action: manipulation;
  transform-origin: bottom center;
}
.mascot-peek.blink-now {
  animation: peek-wink 0.3s var(--ease-in-out);
}
.mascot-peek.peek-enter {
  animation: peek-enter 0.5s var(--ease-out) both;
}
@keyframes peek-wink {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(0.94, 1.04); }
}
@keyframes peek-enter {
  from { transform: translateY(6px) scale(0.92); opacity: 0; }
  to { transform: none; opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .mascot-peek.blink-now,
  .mascot-peek.peek-enter {
    animation: none;
  }
}
</style>
