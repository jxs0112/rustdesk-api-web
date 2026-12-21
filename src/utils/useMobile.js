// Shared narrow-screen detection. Keep the breakpoint in sync with
// src/styles/responsive.scss ($mobile-breakpoint).
import { onMounted, onUnmounted, ref } from 'vue'

export const MOBILE_QUERY = '(max-width: 768px)'

export function useMobile () {
  const mq = window.matchMedia(MOBILE_QUERY)
  const isMobile = ref(mq.matches)
  const onChange = (e) => { isMobile.value = e.matches }
  onMounted(() => mq.addEventListener('change', onChange))
  onUnmounted(() => mq.removeEventListener('change', onChange))
  return { isMobile }
}
