import { UtensilsCrossed } from 'lucide-react'

/* ─────────────────────────────────────────────────────
   Logo — UtensilsCrossed accent + wordmark lockup
   Icon-left, two-line text right: sub “Ravintola”
   above bold main “Tarantupa”.
───────────────────────────────────────────────────── */
export default function Logo() {
  return (
    <>
      <UtensilsCrossed
        className="logo__icon"
        size={20}
        strokeWidth={2}
        aria-hidden="true"
        focusable="false"
      />
      <span className="logo__text" aria-hidden="true">
        <span className="logo__sub">Ravintola</span>
        <span className="logo__main">Tarantupa</span>
      </span>
    </>
  )
}
