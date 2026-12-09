import type { ReactNode } from 'react'

// Shared look-and-feel pieces. Copied from the Figma export (PatientApp.tsx) so every screen uses identical classes/colours.
export function AppIcon({ name, className = 'h-5 w-5' }: { name: string; className?: string }) {
  const paths: Record<string, ReactNode> = {
    arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
    bell: <path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7Zm4 10a2 2 0 0 0 4 0" />,
    calendar: <path d="M7 3v3m10-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1Z" />,
    card: <path d="M4 5h16v14H4zM4 9h16m-12 4h4m-4 3h7" />,
    check: <path d="m5 12 4 4L19 6" />,
    file: <path d="M6 3h8l4 4v14H6V3Zm8 0v5h5M9 13h6m-6 4h6" />,
    home: <path d="m3 11 9-8 9 8v10h-6v-6H9v6H3V11Z" />,
    hospital: <path d="M4 21V5h16v16M9 5V2h6v3m-3 4v6m-3-3h6M8 21v-3h8v3" />,
    plane: <path d="m21 16-8-4V5.5a1.5 1.5 0 0 0-3 0V12l-7 4v2l7-2v4l-2 1v1l3.5-.5L15 22v-1l-2-1v-4l8 2v-2Z" />,
    plus: <path d="M12 5v14M5 12h14" />,
    share: <path d="M8 12 16 7m-8 5 8 5M18 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4ZM6 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm12 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z" />,
    shield: <path d="M12 3 5 6v5c0 4.5 2.8 8.5 7 10 4.2-1.5 7-5.5 7-10V6l-7-3Zm-3 9 2 2 4-4" />,
    upload: <path d="M12 16V4m-4 4 4-4 4 4M5 14v6h14v-6" />,
    users: <path d="M3 20v-2a6 6 0 0 1 12 0v2m-6-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7-1a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v2" />,
    alert: <path d="M12 3 2 20h20L12 3Zm0 6v5m0 3v.5" />,
  }
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  )
}

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  // Tailwind v3 does not let a later arbitrary colour reliably override bg-white / border colour, so only add the defaults when not overridden.
  const bg = /(^|\s)bg-/.test(className) ? '' : 'bg-white'
  const border = /(^|\s)border-\[/.test(className) ? '' : 'border-[#e5ded3]'
  return <div className={`rounded-2xl border ${border} ${bg} p-5 shadow-[0_8px_30px_rgba(55,49,39,0.05)] ${className}`}>{children}</div>
}

export function Label({ children }: { children: ReactNode }) {
  return <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#948d82]">{children}</p>
}

export function Spinner() {
  return (
    <div role="status" className="flex justify-center p-10">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#e7e1d7] border-t-[#a47628]" />
    </div>
  )
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'warn' | 'ok'; children: ReactNode }) {
  const t = {
    info: 'border-[#e5ded3] bg-[#f8f5ef] text-[#5f5a52]',
    ok: 'border-[#d7c49e] bg-[#faf5ea] text-[#5f4a25]',
    warn: 'border-[#e3c9bd] bg-[#fbf3ef] text-[#855a4b]',
  }[tone]
  return <div className={`rounded-2xl border p-4 text-sm ${t}`}>{children}</div>
}

export const fieldClass = 'w-full rounded-xl border border-[#ded7cc] bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#b58a3f] focus:ring-2 focus:ring-[#e8d7b4]'
export const btnDark = 'rounded-xl bg-[#302e2a] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#1f1e1b] disabled:opacity-40'
export const btnGold = 'rounded-xl bg-[#c69a4b] px-4 py-2.5 text-sm font-bold text-[#302e2a] transition hover:bg-[#d4aa59] disabled:opacity-40'
export const btnLine = 'rounded-full border border-[#ded7cc] px-3 py-1.5 text-xs font-bold text-[#514e48] transition hover:border-[#c9ad77] hover:text-[#806024] disabled:opacity-40'

export const STATUS: Record<string, { label: string; cls: string }> = {
  pending: { label: 'Booked', cls: 'bg-[#ece7da] text-[#6f592e]' },
  confirmed: { label: 'Confirmed', cls: 'bg-[#ece7da] text-[#6f592e]' },
  doctor_unavailable: { label: 'Doctor unavailable', cls: 'bg-[#f2e7e2] text-[#855a4b]' },
  rescheduled: { label: 'Rescheduled', cls: 'bg-[#eeeae3] text-[#6f6a61]' },
  cancelled: { label: 'Cancelled', cls: 'bg-[#eeeae3] text-[#6f6a61]' },
}

export const fmtDate = (d: string) => (d ? new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) : '')
export const fmtId = (id: string) => (id && /^\d{12}$/.test(id) ? id.replace(/(\d{4})(?=\d)/g, '$1 ') : id)
export const fmtContact = (c: any) => (c && typeof c === 'object' ? [c.name, c.relation, c.phone].filter(Boolean).join(' · ') : '')

// Brand mark from the supplied MediGo logo: gold ribbon heart on the logo's dark tile.
export function Logo({ size = 40, className = '' }: { size?: number; className?: string }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-[11px] bg-[#1a1917] ${className}`} style={{ height: size, width: size }}>
      <img src="/logo-mark.png" alt="" style={{ width: size * 0.78 }} draggable={false} />
    </span>
  )
}

// Header + page frame for the hospital portal and admin console (same palette as the patient workspace).
export function PortalShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f5f2ec] text-[#292824]">
      <header className="sticky top-0 z-40 border-b border-[#e2dbd0] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[70px] max-w-[1100px] items-center justify-between px-5 lg:px-8">
          <a href="/" className="flex items-center gap-2.5" aria-label="MediGo home">
            <Logo size={36} />
            <span className="text-xl font-bold tracking-[-0.04em]">MediGo</span>
            <span className="hidden border-l border-[#ded7cc] pl-3 text-xs font-medium text-[#777168] sm:block">{title}</span>
          </a>
          <a href="/" className="rounded-full border border-[#ded7cc] px-3 py-2 text-xs font-bold">Back to site</a>
        </div>
      </header>
      <main className="mx-auto max-w-[1100px] space-y-5 px-5 pb-16 pt-8 lg:px-8 lg:pt-10">
        <div><Label>{subtitle}</Label><h1 className="mt-2 font-serif text-4xl text-[#2b2a26]">{title}</h1></div>
        {children}
      </main>
    </div>
  )
}
