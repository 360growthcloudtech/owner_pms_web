"use client"

import Link from "next/link"
import { useState } from "react"
import { Activity, ArrowLeft, Blocks, Building2, CreditCard, HardDrive, LifeBuoy, MapPin, ReceiptText, UsersRound } from "lucide-react"
import { ClinicMark, Badge, Empty, Figures, PageTitle, Pane, Segments, SUB, SubBadge, Tabs, TICKET } from "@/components/kit"
import { AccessLink } from "@/components/access-link"
import { LoadChart } from "@/components/load-chart"
import { ClinicModules } from "@/components/pages/modules"
import { PaymentTable, SubscriptionDialog } from "@/components/pages/payments"
import { BranchList } from "@/components/pages/structure"
import { Button } from "@/components/ui/button"
import { date, dateTime, inr, num, percent } from "@/lib/format"
import { ALL_MODULES, avgMs, errorRate, type Period, PERIODS, series, usage } from "@/lib/load"
import { monthly, openBranches, planOf, usePlatform, zonesOf } from "@/lib/store"

const TABS = [
  { value: "overview", label: "Overview" },
  { value: "branches", label: "Branches" },
  { value: "modules", label: "Modules" },
  { value: "payments", label: "Subscription" },
  { value: "support", label: "Support" },
] as const

export function ClinicDetail({ id }: { id: string }) {
  const { clinics, branches, payments, tickets } = usePlatform()
  const [tab, setTab] = useState<(typeof TABS)[number]["value"]>("overview")
  const [period, setPeriod] = useState<Period>("today")
  const [editing, setEditing] = useState(false)
  const c = clinics.find((x) => x.id === id)
  if (!c)
    return (
      <Empty>
        This clinic was not found.{" "}
        <Link href="/clinics" className="font-medium text-primary underline">
          Back to clinics
        </Link>
      </Empty>
    )
  const plan = planOf(c)
  const u = usage([c], ALL_MODULES, period)
  const own = tickets.filter((t) => t.clinicId === c.id)
  const facts: [string, React.ReactNode][] = [
    ["Registered name", c.legalName],
    ["Zone", zonesOf(branches, c.id).join(", ") || "Not set"],
    ["Speciality", c.speciality || "Not given"],
    ["Super admin", c.ownerName],
    ["Super admin's email", c.ownerEmail],
    ["Phone", c.phone],
    ["GSTIN", c.gstin ?? "Not given"],
    ["With us since", date(c.joinedOn)],
  ]
  return (
    <>
      <Link href="/clinics" className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Clinics
      </Link>
      <PageTitle
        big
        title={
          <span className="flex flex-wrap items-center gap-3">
            <ClinicMark clinic={c} className="size-11 text-sm" />
            {c.name}
            <SubBadge status={c.sub} />
          </span>
        }
        note={`${c.city ? `${c.city}, ` : ""}${plan.name} plan. ${SUB[c.sub].hint}.`}
      >
        <Button variant="outline" onClick={() => setEditing(true)}>
            Change subscription
          </Button>
      </PageTitle>
      {!c.hasPassword && <AccessLink clinic={c} />}
      <Tabs label="Clinic" options={TABS} value={tab} onChange={setTab} />

      {tab === "overview" && (
        <>
          <Figures
            items={[
              { label: "Branches", value: openBranches(branches, c.id).length, note: plan.maxBranches ? `${plan.maxBranches} allowed` : "No limit", icon: MapPin },
              { label: "Staff logins", value: c.staff, note: plan.maxStaff ? `${plan.maxStaff} allowed` : "No limit", icon: UsersRound },
              { label: "Storage in the plan", value: `${num(plan.storageGb)} GB`, icon: HardDrive },
              { label: "Requests today", value: num(usage([c], ALL_MODULES, "today").requests), icon: Activity },
            ]}
          />
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <Pane icon={Activity} title="Load" note={u.requests ? `${num(u.requests)} requests, ${percent(errorRate(u))} errors, ${num(avgMs(u))} ms` : "No use yet"} actions={<Segments label="Period" value={period} onChange={setPeriod} options={PERIODS} />}>
              <LoadChart data={series([c], ALL_MODULES, period)} className="h-64" />
            </Pane>
            <Pane icon={Building2} title="Details">
              <dl className="space-y-2 text-[13px]">
                {facts.map(([k, v]) => (
                  <div key={k} className="flex flex-wrap justify-between gap-x-4">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="min-w-0 text-right font-medium break-words">{v}</dd>
                  </div>
                ))}
              </dl>
            </Pane>
          </div>
        </>
      )}
      {tab === "branches" && (
        <Pane icon={MapPin} title="Branches" note={`${plan.maxBranches ? `The ${plan.name} plan allows ${plan.maxBranches}` : "No limit in this plan"}. The super admin of the clinic can add branches too.`}>
          <BranchList clinic={c} />
        </Pane>
      )}
      {tab === "modules" && (
        <Pane icon={Blocks} title="Modules" note="A module that is off disappears from the clinic's menu. Its data is kept.">
          <ClinicModules clinic={c} />
        </Pane>
      )}
      {tab === "payments" && (
        <>
          <Pane icon={CreditCard} title={`${plan.name}, ${c.cycle === "Yearly" ? "paid every year" : "paid every month"}`} note={c.sub === "Trial" ? `Trial ends on ${date(c.endsOn)}` : c.sub === "Active" ? `Renews on ${date(c.endsOn)}` : `Period ended on ${date(c.endsOn)}`}>
            <p className="text-2xl font-semibold tabular-nums">
              {inr(monthly(c) || c.price)} <span className="text-sm font-normal text-muted-foreground">a month + GST</span>
            </p>
          </Pane>
          <Pane icon={ReceiptText} title="Payments" bodyClassName="p-0">
            <PaymentTable rows={payments.filter((p) => p.clinicId === c.id)} />
          </Pane>
        </>
      )}
      {tab === "support" && (
        <Pane icon={LifeBuoy} title="Tickets" actions={<Link href="/support" className="text-[13px] font-medium text-primary hover:underline">Open support</Link>} bodyClassName="p-0">
          {!own.length && <Empty>This clinic has not sent any ticket.</Empty>}
          <ul className="divide-y">
            {own.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-[13px]">
                <span className="min-w-0 flex-1 basis-52">
                  <b className="font-medium">{t.topic}</b>
                  <span className="block text-xs text-muted-foreground">
                    {t.by}, {dateTime(t.at)}
                  </span>
                </span>
                <Badge tone={TICKET[t.status].tone}>{TICKET[t.status].label}</Badge>
              </li>
            ))}
          </ul>
        </Pane>
      )}
      {editing && <SubscriptionDialog clinic={c} onClose={() => setEditing(false)} />}
    </>
  )
}
