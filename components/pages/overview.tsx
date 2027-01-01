"use client"

import Link from "next/link"
import { Activity, Building2, CircleAlert, IndianRupee, LifeBuoy, MapPin, ReceiptText } from "lucide-react"
import { Badge, ClinicLink, Empty, Figures, Pane, PageTitle, type Tone } from "@/components/kit"
import { LoadChart } from "@/components/load-chart"
import { type Clinic, MODULES } from "@/lib/data"
import { date, dateTime, daysBetween, inr, num, percent, plural, today as dayToday } from "@/lib/format"
import { ALL_MODULES, avgMs, errorRate, isBad, series, usage } from "@/lib/load"
import { isLive, isOn, monthly, planOf, usePlatform } from "@/lib/store"

interface Alert {
  clinic: Clinic
  tone: Tone
  label: string
  text: string
  href: string
}

export function Overview() {
  const { clinics, branches: all, payments, tickets } = usePlatform()
  const live = clinics.filter(isLive)
  const late = payments.filter((p) => p.status === "failed")
  const today = usage(live, ALL_MODULES, "today")
  const branches = all.filter((b) => b.status === "Active" && live.some((c) => c.id === b.clinicId))
  const trials = live.filter((c) => c.sub === "Trial")

  const alerts: Alert[] = [
    ...live.flatMap((clinic) =>
      MODULES.filter((m) => isOn(clinic, m.id)).flatMap((m): Alert[] => {
        const u = usage([clinic], [m.id], "today")
        return isBad(u) ? [{ clinic, tone: "rose", label: "Errors", text: `${m.name}: ${percent(errorRate(u))} errors, ${num(avgMs(u))} ms today`, href: "/load" }] : []
      })
    ),
    ...late.flatMap((p): Alert[] => {
      const clinic = live.find((c) => c.id === p.clinicId)
      return clinic ? [{ clinic, tone: clinic.sub === "ReadOnly" ? "rose" : "amber", label: clinic.sub === "ReadOnly" ? "Read only" : "Past due", text: `${inr(p.amount + p.gst)} was due on ${date(p.dueOn)}`, href: "/payments" }] : []
    }),
    ...trials.filter((c) => daysBetween(dayToday(), c.endsOn) <= 7).map((clinic): Alert => ({ clinic, tone: "blue", label: "Trial ending", text: `Ends on ${date(clinic.endsOn)}, no plan bought yet`, href: `/clinics/${clinic.id}` })),
  ]
  const busiest = live.map((c) => ({ c, u: usage([c], ALL_MODULES, "today") })).sort((a, b) => b.u.requests - a.u.requests).slice(0, 6)
  const top = busiest[0]?.u.requests || 1
  const open = tickets.filter((t) => t.status === "open")

  return (
    <>
      <PageTitle title="Overview" note={`Every clinic, ${date(dayToday())}`} />
      <Figures
        items={[
          { label: "Clinics", value: live.length, note: `${trials.length} on trial`, icon: Building2, href: "/clinics" },
          { label: "Active branches", value: branches.length, icon: MapPin, href: "/structure" },
          { label: "Monthly income", value: inr(live.reduce((s, c) => s + monthly(c), 0)), note: "Before GST", icon: IndianRupee, tone: "emerald", href: "/payments" },
          { label: "Payments late", value: inr(late.reduce((s, p) => s + p.amount + p.gst, 0)), note: plural(late.length, "clinic"), icon: ReceiptText, tone: late.length ? "amber" : "emerald", href: "/payments" },
          { label: "Requests today", value: num(today.requests), note: `${percent(errorRate(today))} errors, ${num(avgMs(today))} ms`, icon: Activity, href: "/load" },
        ]}
      />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Pane icon={CircleAlert} title="Needs attention" note={alerts.length ? `${alerts.length} to look at` : undefined} bodyClassName="p-0">
          {!alerts.length && <Empty>Nothing needs you right now.</Empty>}
          <ul className="divide-y">
            {alerts.map((a, i) => (
              <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 text-[13px]">
                <CircleAlert className={a.tone === "rose" ? "size-4 text-rose-600" : a.tone === "amber" ? "size-4 text-amber-600" : "size-4 text-primary"} aria-hidden />
                <span className="min-w-0 flex-1 basis-52">
                                      <Link href={`/clinics/${a.clinic.id}`} className="font-medium hover:text-primary hover:underline">
                      {a.clinic.name}
                    </Link>
                  <span className="block text-xs text-muted-foreground">{a.text}</span>
                </span>
                <Badge tone={a.tone}>{a.label}</Badge>
                <Link href={a.href} aria-label={`Open ${a.label} for ${a.clinic.name}`} className="rounded-md px-2 py-1 font-medium text-primary hover:bg-primary/10">
                  Open
                </Link>
              </li>
            ))}
          </ul>
        </Pane>
        <Pane icon={Activity} title="Requests today" note="All clinics, by hour">
          <LoadChart data={series(live, ALL_MODULES, "today")} className="h-64" />
        </Pane>
        <Pane icon={Building2} title="Busiest clinics today" bodyClassName="space-y-3">
          {busiest.map(({ c, u }) => (
            <div key={c.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_4rem] items-center gap-3 text-[13px]">
              <ClinicLink clinic={c} note={planOf(c).name} />
              <span className="h-2.5 overflow-hidden rounded-full bg-primary/10" aria-hidden>
                <span className="block h-full rounded-full bg-primary" style={{ width: `${(u.requests / top) * 100}%` }} />
              </span>
              <span className="text-right tabular-nums">{num(u.requests)}</span>
            </div>
          ))}
        </Pane>
        <Pane icon={LifeBuoy} title="Open support tickets" actions={<Link href="/support" className="text-[13px] font-medium text-primary hover:underline">See all</Link>} bodyClassName="p-0">
          {!open.length && <Empty>No open tickets.</Empty>}
          <ul className="divide-y">
            {open.map((t) => (
              <li key={t.id} className="px-4 py-3 text-[13px]">
                <p className="flex justify-between gap-3">
                  <b className="font-medium">{t.topic}</b>
                  <span className="shrink-0 text-xs text-muted-foreground">{dateTime(t.at)}</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {clinics.find((c) => c.id === t.clinicId)?.name}, {t.by}
                </p>
              </li>
            ))}
          </ul>
        </Pane>
      </div>
    </>
  )
}
