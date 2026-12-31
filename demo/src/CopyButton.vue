<script setup lang="ts">
// @ts-ignore Vue is resolved by the app's bundler.
import { ref } from 'vue'

const props = defineProps<{ text: string; subject: string }>()
const copyStatus = ref<'idle' | 'copied' | 'error'>('idle')

async function copy() {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(props.text)
    } else {
      const textarea = document.createElement('textarea')
      textarea.value = props.text
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      const copied = document.execCommand('copy')
      textarea.remove()
      if (!copied) throw new Error('Copy command failed')
    }
    copyStatus.value = 'copied'
  } catch {
    copyStatus.value = 'error'
  }
  window.setTimeout(() => {
    copyStatus.value = 'idle'
  }, 1500)
}
</script>

<template>
  <button
    class="copy-button"
    type="button"
    :aria-label="copyStatus === 'copied' ? `${subject} copied` : copyStatus === 'error' ? 'Copy failed' : `Copy ${subject.toLowerCase()} to clipboard`"
    :title="copyStatus === 'copied' ? 'Copied' : copyStatus === 'error' ? 'Copy failed' : `Copy ${subject.toLowerCase()} to clipboard`"
    @click="copy"
  >
    <svg v-if="copyStatus !== 'copied'" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="8" y="8" width="11" height="11" rx="2"></rect>
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"></path>
    </svg>
    <svg v-else viewBox="0 0 24 24" aria-hidden="true">
      <path d="m5 12 4 4L19 6"></path>
    </svg>
  </button>
</template>
