<script setup lang="ts">
import type { IconName } from './icon-names'

defineProps<{
  name: IconName
}>()
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <g v-if="name === 'spark'">
      <path d="M12 3.5l1.7 4.2 4.2 1.7-4.2 1.7L12 15.3l-1.7-4.2L6.1 9.4l4.2-1.7z" />
      <path d="M17.8 15.4l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
    </g>

    <g v-else-if="name === 'chat'">
      <path d="M5 6h14v10H10l-4.5 3.2V6z" />
      <path d="M9 10h6M9 13h4" />
    </g>

    <g v-else-if="name === 'lock'">
      <rect x="5" y="10" width="14" height="9" rx="2" />
      <path d="M8.5 10V8a3.5 3.5 0 017 0v2" />
      <path d="M12 13.5v2" />
    </g>

    <g v-else-if="name === 'search'">
      <circle cx="11" cy="11" r="5.5" />
      <path d="M15.2 15.2L20 20" />
    </g>

    <g v-else-if="name === 'alert'">
      <path d="M12 4.5l8 15H4z" />
      <path d="M12 10v4.5" />
      <circle cx="12" cy="17" r="0.6" fill="currentColor" stroke="none" />
    </g>

    <g v-else-if="name === 'checklist'">
      <rect x="5.5" y="4.5" width="13" height="15" rx="2" />
      <path d="M8.5 9.5l1.5 1.5 2.5-2.5M8.5 15l1.5 1.5 2.5-2.5" />
      <path d="M14.5 10.2h1.5M14.5 15.7h1.5" />
    </g>

    <g v-else-if="name === 'repeat'">
      <path d="M4 9.5A5.5 5.5 0 019.5 4H17" />
      <path d="M14.5 1.8L17 4.2l-2.5 2.4" />
      <path d="M20 14.5a5.5 5.5 0 01-5.5 5.5H7" />
      <path d="M9.5 17.8L7 20.2l2.5 2.4" />
    </g>

    <g v-else-if="name === 'briefcase'">
      <rect x="4" y="8" width="16" height="11" rx="2" />
      <path d="M9 8V6.5A1.5 1.5 0 0110.5 5h3A1.5 1.5 0 0115 6.5V8" />
      <path d="M4 12.5h16M12 12.5v2" />
    </g>

    <g v-else-if="name === 'headset'">
      <path d="M5 13v-1a7 7 0 0114 0v1" />
      <rect x="4" y="13" width="3.5" height="5.5" rx="1.5" />
      <rect x="16.5" y="13" width="3.5" height="5.5" rx="1.5" />
      <path d="M19.5 18.5v.5a4 4 0 01-4 4H13" />
    </g>

    <g v-else-if="name === 'bag'">
      <path d="M5.5 8h13l1 12h-15z" />
      <path d="M9 8V6.5a3 3 0 016 0V8" />
    </g>

    <g v-else-if="name === 'gift'">
      <rect x="4" y="11.5" width="16" height="8.5" rx="1.5" />
      <path d="M3.5 8h17v3.5h-17z" />
      <path d="M12 8v12" />
      <path d="M12 8c-1.5 0-4-.6-4-2.5S10.5 3.5 12 8zM12 8c1.5 0 4-.6 4-2.5S13.5 3.5 12 8z" />
    </g>

    <g v-else-if="name === 'users'">
      <circle cx="9" cy="9" r="3" />
      <path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5" />
      <circle cx="17" cy="10" r="2.2" />
      <path d="M16.5 14.2c2.4.3 4 1.9 4 4.3" />
    </g>

    <g v-else-if="name === 'arrow'">
      <path d="M4 12h15M13.5 6.5L20 12l-6.5 5.5" />
    </g>
  </svg>
</template>
