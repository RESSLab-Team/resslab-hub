import router from '@/router'
import type { createGtag } from 'vue-gtag'

// `initMode: 'manual'`: vue-gtag loads nothing until main.ts calls addGtag(),
// after the visitor accepts the EPFL cookie banner (#264). Then the page
// tracker sends one page_view for the current route and one per navigation.
// vue-gtag already adds `anonymize_ip: true` and `send_page_view: false` to
// the config call, so the first page is not counted twice.
export const options: Parameters<typeof createGtag>[0] = {
  tagId: 'G-HDDWMBZ6XJ',
  initMode: 'manual',
  pageTracker: { router }
}
