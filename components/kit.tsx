"use client"

// Small shared pieces, in the look of the clinic portal.
import Link from "next/link"
import { ArrowRight, Ban, CircleCheck, Clock3, Eye, Hourglass, Search, type LucideIcon } from "lucide-react"
import { Input } from "@/components/ui/input"
import type { Branch, Clinic, SubStatus, Ticket } from "@/lib/data"
import { initials } from "@/lib/format"
import { cn } from "@/lib/utils"

export const TONES = {
  blue: "bg-primary/10 text-primary",
  amber: "bg-amber-500/15 text-amber-800",
  rose: "bg-rose-500/12 text-rose-700",
  emerald: "bg-emerald-500/12 text-emerald-800",
  zinc: "bg-zinc-500/12 text-zinc-700",
}
export type Tone = keyof typeof TONES

export const SUB: Record<SubStatus, { label: string; tone: Tone; hint: string; icon: LucideIcon }> = {
  Trial: { label: "Trial", tone: "blue", hint: "Free until the end date", icon: Hourglass },
  Active: { label: "Active", tone: "emerald", hint: "Paid and working", icon: CircleCheck },
  PastDue: { label: "Past due", tone: "amber", hint: "Payment is late; the clinic still works", icon: Clock3 },
  ReadOnly: { label: "Read only", tone: "rose", hint: "The clinic can see its records but not add or change", icon: Eye },
  Cancelled: { label: "Cancelled", tone: "zinc", hint: "Nobody from the clinic can sign in", icon: Ban },
}
export const BRANCH: Record<Branch["status"], { label: string; tone: Tone }> = {
  Active: { label: "Active", tone: "emerald" },
  Onboarding: { label: "Being set up", tone: "blue" },
  Inactive: { label: "Inactive", tone: "zinc" },
}
export const TICKET: Record<Ticket["status"], { label: string; tone: Tone }> = {
  open: { label: "Open", tone: "amber" },
  answered: { label: "Answered", tone: "blue" },
  closed: { label: "Closed", tone: "zinc" },
}

export const Badge = ({ tone, className, children }: { tone: Tone; className?: string; children: React.ReactNode }) => <span className={cn("inline-flex h-5.5 items-center rounded-full px-2 text-xs font-medium whitespace-nowrap", TONES[tone], className)}>{children}</span>
export const SubBadge = ({ status }: { status: SubStatus }) => <Badge tone={SUB[status].tone}>{SUB[status].label}</Badge>

/** The bar above already names the page, so the title is for screen readers unless it is `big`. */
export function PageTitle({ title, note, big, children }: { title: React.ReactNode; note?: React.ReactNode; big?: boolean; children?: React.ReactNode }) {
  if (!big && !note && !children) return <h1 className="sr-only">{title}</h1>
  return (
    <header className="flex flex-wrap items-center gap-3">
      <div className="min-w-0 flex-1 basis-60">
        <h1 className={big ? "text-xl font-semibold tracking-tight" : "sr-only"}>{title}</h1>
        {note && <p className={cn("text-sm text-muted-foreground", big && "mt-0.5")}>{note}</p>}
      </div>
      {children}
    </header>
  )
}

/** The one thing people come to the page for. */
export function BigButton({ icon: Icon, children, onClick }: { icon: LucideIcon; children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="group flex h-13 shrink-0 items-center gap-2.5 rounded-2xl bg-linear-to-br from-primary to-sidebar py-2 pr-4 pl-2 text-left text-white shadow-sm transition-all outline-none hover:shadow-lg hover:shadow-primary/25 focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-chart-3 text-slate-900 transition-transform duration-300 group-hover:scale-105">
        <Icon className="size-[18px]" aria-hidden />
      </span>
      <span className="text-sm font-semibold">{children}</span>
      <ArrowRight className="size-4 text-white/75 transition-transform duration-300 group-hover:translate-x-1" aria-hidden />
    </button>
  )
}

export function Pane({ icon: Icon, title, note, actions, className, bodyClassName, children }: { icon?: LucideIcon; title: React.ReactNode; note?: React.ReactNode; actions?: React.ReactNode; className?: string; bodyClassName?: string; children: React.ReactNode }) {
  return (
    <section className={cn("flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-card shadow-xs", className)}>
      <header className="flex min-h-13 flex-wrap items-center gap-x-2.5 gap-y-2 border-b px-3 py-2">
        {Icon && (
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <Icon className="size-4" aria-hidden />
          </span>
        )}
        <div className="min-w-0 flex-1 basis-40">
          <h2 className="text-sm leading-tight font-semibold">{title}</h2>
          {note && <p className="mt-0.5 text-xs text-muted-foreground">{note}</p>}
        </div>
        {actions}
      </header>
      <div className={cn("min-w-0 flex-1 p-4", bodyClassName)}>{children}</div>
    </section>
  )
}

const tile = "flex min-w-0 items-center gap-2.5 rounded-xl px-2 py-1.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
function TileBody({ icon: Icon, tone = "blue", value, label, note }: { icon: LucideIcon; tone?: Tone; value: React.ReactNode; label: string; note?: React.ReactNode }) {
  return (
    <>
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", TONES[tone])}>
        <Icon className="size-4" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-lg leading-tight font-semibold tabular-nums">{value}</span>
        <span className="block text-xs text-muted-foreground">
          <span className="block whitespace-nowrap">{label}</span>
          {note && <span className="block">{note}</span>}
        </span>
      </span>
    </>
  )
}

export interface Figure {
  label: string
  value: React.ReactNode
  note?: React.ReactNode
  icon: LucideIcon
  tone?: Tone
  href?: string
}
export function Figures({ items }: { items: Figure[] }) {
  return (
    <div className="grid grid-cols-2 gap-1 rounded-2xl border bg-card p-1 shadow-xs max-sm:[&>:first-child:nth-last-child(odd)]:col-span-2 xl:auto-cols-fr xl:grid-flow-col xl:grid-cols-none">
      {items.map(({ href, ...f }) =>
        href ? (
          <Link key={f.label} href={href} className={cn(tile, "hover:bg-muted")}>
            <TileBody {...f} />
          </Link>
        ) : (
          <div key={f.label} className={tile}>
            <TileBody {...f} />
          </div>
        )
      )}
    </div>
  )
}

export interface Stat<T extends string> {
  id: T
  label: string
  value: number
  icon: LucideIcon
  tone?: Tone
}
/** Counts that also filter the list below. */
export function StatStrip<T extends string>({ label, stats, value, onChange }: { label: string; stats: Stat<T>[]; value: T; onChange: (id: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex min-w-0 flex-1 gap-1 overflow-x-auto rounded-2xl border bg-card p-1 shadow-xs max-xl:basis-full">
      {stats.map((s) => (
        <button key={s.id} type="button" aria-pressed={value === s.id} onClick={() => onChange(s.id)} className={cn(tile, "h-11 min-w-36 flex-1 hover:bg-muted", value === s.id && "bg-primary/10 ring-1 ring-primary/40 ring-inset hover:bg-primary/10")}>
          <TileBody icon={s.icon} tone={s.tone} value={s.value} label={s.label} />
        </button>
      ))}
    </div>
  )
}

export function Segments<T extends string>({ label, options, value, onChange }: { label: string; options: readonly { value: T; label: React.ReactNode }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex w-fit max-w-full shrink-0 overflow-x-auto rounded-lg border bg-card p-0.5">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)} className={cn("h-7 rounded-md px-2.5 text-[13px] whitespace-nowrap text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring", value === o.value && "bg-primary font-medium text-primary-foreground hover:text-primary-foreground")}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Tabs<T extends string>({ label, options, value, onChange }: { label: string; options: readonly { value: T; label: React.ReactNode }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto border-b">
      {options.map((o) => (
        <button key={o.value} type="button" role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)} className={cn("-mb-px h-10 border-b-2 border-transparent px-3 text-sm whitespace-nowrap text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset", value === o.value && "border-primary font-medium text-foreground")}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Field({ label, hint, className, children }: { label: string; hint?: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={cn("block space-y-1 text-[13px]", className)}>
      <span className="font-medium">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  )
}
export const Select = ({ className, ...props }: React.ComponentProps<"select">) => <select className={cn("h-8 w-full rounded-lg border border-input bg-card px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50", className)} {...props} />

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative w-full sm:w-64">
      <Search className="absolute top-2 left-2.5 size-4 text-muted-foreground" aria-hidden />
      <Input type="search" aria-label={placeholder} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} className="bg-card pl-8" />
    </div>
  )
}

export function Table({ head, children, className }: { head: { label: React.ReactNode; right?: boolean; className?: string }[]; children: React.ReactNode; className?: string }) {
  return (
    <div className="relative overflow-x-auto">
      <table className={cn("w-full text-[13px] [&_td]:px-3 [&_td]:py-2.5 [&_td:first-child]:pl-4 [&_td:last-child]:pr-4 [&_tbody_tr]:border-t [&_tbody_tr]:border-border/70 [&_tbody_tr:first-child]:border-t-0", className)}>
        <thead className="border-b bg-muted/50 text-xs text-muted-foreground">
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col" className={cn("px-3 py-2 text-left font-medium whitespace-nowrap first:pl-4 last:pr-4", h.right && "text-right", h.className)}>
                {h.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

const HUES = ["#1d5f9e", "#0f766e", "#7c4a9e", "#a34a28", "#3f6b2a", "#9b2c56", "#4b5aa8", "#7a5c12"]
export function ClinicMark({ clinic, className }: { clinic: Pick<Clinic, "id" | "name">; className?: string }) {
  const hue = HUES[[...clinic.id].reduce((s, ch) => s + ch.charCodeAt(0), 0) % HUES.length]
  return (
    <span aria-hidden className={cn("grid size-9 shrink-0 place-items-center rounded-lg text-xs font-semibold text-white", className)} style={{ background: hue }}>
      {initials(clinic.name)}
    </span>
  )
}
export function ClinicLink({ clinic, note }: { clinic: Clinic; note?: React.ReactNode }) {
  return (
    <Link href={`/clinics/${clinic.id}`} className="group flex min-w-44 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
      <ClinicMark clinic={clinic} />
      <span className="min-w-0 leading-tight">
        <span className="block truncate font-medium group-hover:text-primary group-hover:underline">{clinic.name}</span>
        <span className="block truncate text-xs text-muted-foreground">{note ?? ([clinic.speciality, clinic.city].filter(Boolean).join(", ") || clinic.ownerName)}</span>
      </span>
    </Link>
  )
}
export const Empty = ({ children }: { children: React.ReactNode }) => <p className="py-8 text-center text-sm text-muted-foreground">{children}</p>
