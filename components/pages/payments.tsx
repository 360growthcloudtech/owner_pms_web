"use client"

import { useState } from "react"
import { CalendarClock, CreditCard, IndianRupee, ReceiptText } from "lucide-react"
import { toast } from "sonner"
import { FormDialog } from "@/components/form-dialog"
import { Badge, ClinicLink, Empty, Field, Figures, PageTitle, Pane, Segments, Select, SUB, SubBadge, Table } from "@/components/kit"
import { Button } from "@/components/ui/button"
import { type Clinic, MODULES, type Payment, SUB_STATUSES, type SubStatus } from "@/lib/data"
import { date, inr, plural } from "@/lib/format"
import { changeSubscription, isLive, markPaid, monthly, openBranches, planOf, usePlatform } from "@/lib/store"

export function SubscriptionDialog({ clinic, onClose }: { clinic: Clinic; onClose: () => void }) {
  const { branches: all, plans } = usePlatform()
  const [planId, setPlanId] = useState(clinic.planId)
  const [cycle, setCycle] = useState(clinic.cycle)
  const [sub, setStatus] = useState<SubStatus>(clinic.sub)
  const plan = plans.find((p) => p.id === planId)!
  const branches = openBranches(all, clinic.id).length
  const lost = planOf(clinic).modules.filter((m) => !plan.modules.includes(m) && !clinic.overrides[m]?.on)
  const changed = planId !== clinic.planId || cycle !== clinic.cycle || sub !== clinic.sub
  const tooMany = plan.maxBranches !== null && branches > plan.maxBranches
  const problem = tooMany ? `${plan.name} allows ${plural(plan.maxBranches!, "branch", "branches")}; this clinic has ${branches}` : ""
  const save = async () => {
    await changeSubscription(clinic.id, planId, cycle, sub)
    toast.success(`${clinic.name} updated`, { description: `${plan.name}, ${SUB[sub].label.toLowerCase()}` })
    onClose()
  }
  return (
    <FormDialog className="sm:max-w-lg" icon={CreditCard} title="Change subscription" description={clinic.name} problem={problem || (changed ? "" : "Nothing changed yet")} submit="Save" onSubmit={save} onClose={onClose}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Plan">
          <Select value={planId} onChange={(e) => setPlanId(e.target.value)}>
            {plans.filter((p) => p.active || p.id === clinic.planId).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}, {inr(p.id === clinic.planId ? clinic.price : p.price)} a month
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Pays" hint="Yearly is 10% cheaper">
          <Select value={cycle} onChange={(e) => setCycle(e.target.value as Clinic["cycle"])}>
            <option value="Monthly">Every month</option>
            <option value="Yearly">Every year</option>
          </Select>
        </Field>
        <Field label="Status" hint={SUB[sub].hint} className="sm:col-span-2">
          <Select value={sub} onChange={(e) => setStatus(e.target.value as SubStatus)}>
            {SUB_STATUSES.map((s) => (
              <option key={s} value={s}>
                {SUB[s].label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      {lost.length > 0 && (
        <p role="alert" className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[13px]">
          The clinic will lose: {MODULES.filter((m) => lost.includes(m.id)).map((m) => m.name).join(", ")}. Its data is kept.
        </p>
      )}
    </FormDialog>
  )
}

const PAY = { paid: { label: "Paid", tone: "emerald" }, pending: { label: "Coming up", tone: "blue" }, failed: { label: "Late", tone: "amber" } } as const
export function PaymentTable({ rows, showClinic }: { rows: Payment[]; showClinic?: boolean }) {
  const { clinics } = usePlatform()
  if (!rows.length) return <Empty>No payments yet.</Empty>
  return (
    <Table head={[...(showClinic ? [{ label: "Clinic" }] : []), { label: "Bill" }, { label: "Due" }, { label: "Amount", right: true }, { label: "GST 18%", right: true }, { label: "Total", right: true }, { label: "Status" }, { label: <span className="sr-only">Action</span> }]}>
      {rows.map((p) => {
        const clinic = clinics.find((c) => c.id === p.clinicId)!
        return (
          <tr key={p.id}>
            {showClinic && (
              <td>
                <ClinicLink clinic={clinic} />
              </td>
            )}
            <td className="whitespace-nowrap">{p.number}</td>
            <td className="whitespace-nowrap">{date(p.dueOn)}</td>
            <td className="text-right tabular-nums">{inr(p.amount)}</td>
            <td className="text-right tabular-nums">{inr(p.gst)}</td>
            <td className="text-right font-medium tabular-nums">{inr(p.amount + p.gst)}</td>
            <td>
              <Badge tone={PAY[p.status].tone}>{PAY[p.status].label}</Badge>
            </td>
            <td className="text-right">
              {p.status === "paid" ? (
                <span className="text-xs whitespace-nowrap text-muted-foreground">on {date(p.paidOn!)}</span>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    markPaid(p.id)
                    toast.success(`${inr(p.amount + p.gst)} received from ${clinic.name}`)
                  }}
                >
                  Mark as paid
                </Button>
              )}
            </td>
          </tr>
        )
      })}
    </Table>
  )
}

export function Payments() {
  const { clinics, payments } = usePlatform()
  const [show, setShow] = useState<"all" | Payment["status"]>("all")
  const [editing, setEditing] = useState<string | null>(null)
  const live = clinics.filter(isLive)
  const total = (s: Payment["status"]) => payments.filter((p) => p.status === s).reduce((n, p) => n + p.amount + p.gst, 0)
  const clinic = clinics.find((c) => c.id === editing)
  return (
    <>
      <PageTitle title="Payments" note="What each clinic pays you. Change a clinic's plan here." />
      <Figures
        items={[
          { label: "Monthly income", value: inr(live.reduce((s, c) => s + monthly(c), 0)), note: "Before GST. Yearly plans counted by month", icon: IndianRupee, tone: "emerald" },
          { label: "Late", value: inr(total("failed")), note: plural(payments.filter((p) => p.status === "failed").length, "payment"), icon: ReceiptText, tone: total("failed") ? "amber" : "emerald" },
          { label: "Coming up", value: inr(total("pending")), note: plural(payments.filter((p) => p.status === "pending").length, "payment"), icon: CalendarClock },
        ]}
      />
      <Pane icon={CreditCard} title="Clinic subscriptions" bodyClassName="p-0">
        {!clinics.length && <Empty>No clinics yet.</Empty>}
        <Table head={[{ label: "Clinic" }, { label: "Plan" }, { label: "Pays" }, { label: "A month", right: true }, { label: "Status" }, { label: "Trial end or renewal" }, { label: <span className="sr-only">Action</span> }]}>
          {clinics.map((c) => (
            <tr key={c.id}>
              <td>
                <ClinicLink clinic={c} />
              </td>
              <td>{planOf(c).name}</td>
              <td>{c.cycle === "Yearly" ? "Yearly" : "Monthly"}</td>
              <td className="text-right tabular-nums">{inr(monthly(c))}</td>
              <td>
                <SubBadge status={c.sub} />
              </td>
              <td className="whitespace-nowrap">{date(c.endsOn)}</td>
              <td className="text-right">
                <Button size="sm" variant="outline" onClick={() => setEditing(c.id)}>
                  Change
                </Button>
              </td>
            </tr>
          ))}
        </Table>
      </Pane>
      <Pane icon={ReceiptText} title="Payments" actions={<Segments label="Payments" value={show} onChange={setShow} options={[{ value: "all", label: "All" }, { value: "failed", label: "Late" }, { value: "pending", label: "Coming up" }, { value: "paid", label: "Paid" }]} />} bodyClassName="p-0">
        <PaymentTable showClinic rows={payments.filter((p) => show === "all" || p.status === show)} />
      </Pane>
      {clinic && <SubscriptionDialog clinic={clinic} onClose={() => setEditing(null)} />}
    </>
  )
}
