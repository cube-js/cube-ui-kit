---
"@cube-dev/ui-kit": patch
---

Screen readers announce overlay notifications: a notification's live region now shows its content one frame after it appears, as toasts do. Before, the region arrived together with its content, so NVDA stayed silent although the role said otherwise. A shown notification is `aria-hidden` for its first frame, so a test that queries its content or actions by role right after raising it waits for that frame (`findByRole`). A `NotificationItem` rendered on its own is announced the same way; render `NotificationCard` for a static preview that announces nothing.
