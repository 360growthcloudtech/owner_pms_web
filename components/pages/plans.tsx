"use client"

import { useState } from "react"
import { BadgeCheck, Check, Minus, Pencil, Plus, Power } from "lucide-react"
import { toast } from "sonner"
import { FormDialog } from "@/components/form-dialog"
import { Badge, BigButton, Empty, Field, PageTitle, Segments } from "@/components/kit"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { act } from "@/lib/act"
import { type ModuleId, MODULES, type Plan } from "@/lib/data"
import { inr, plural } from "@/lib/format"
import { addPlan, isLive, offered, openBranches, planNameTaken, savePlan, setPlanActive, usePlatform } from "@/lib/store"
import { cn } from "@/lib/utils"

const whole = (text: string) => /^\d+$/.test(text.trim())

/** A number, or no limit at all. */
function Limit({ label, value, onChange, start }: { label: string; value: string | null; onChange: (v: string | null) => void; /** Number to begin with when a limit is set. */ start: string }) {
  return (
    <div className="space-y-1 text-[13px]">
      <Field label={label}>
        <Input inputMode="numeric" value={value ?? ""} placeholder="No limit" disabled={value === null} onChange={(e) => onChange(e.target.value)} />
      </Field>
      <label className="flex w-fit items-center gap-2 text-xs text-muted-foreground">
        <Switch aria-label={`No limit on ${label.toLowerCase()}`} checked={value === null} onCheckedChange={(on) => onChange(on ? null : start)} /> No limit
      </label>
    </div>
  )
}

/** Makes a new plan, or changes one. */
function PlanDialog({ plan, onClose }: { plan?: Plan; onClose: () => void }) {
  const { clinics, branches } = usePlatform()
  const [form, setForm] = useState({
    name: plan?.name ?? "",
    note: plan?.note ?? "",
    price: plan ? `${plan.price}` : "",
    trialDays: `${plan?.trialDays ?? 14}`,
    storageGb: `${plan?.storageGb ?? 50}`,
    maxBranches: plan ? (plan.maxBranches === null ? null : `${plan.maxBranches}`) : "1",
    maxStaff: plan ? (plan.maxStaff === null ? null : `${plan.maxStaff}`) : "10",
  })
  const [modules, setModules] = useState<ModuleId[]>(plan?.modules ?? [])
  const [who, setWho] = useState<"new" | "all">("new")
  const set = (patch: Partial<typeof form>) => setForm({ ...form, ...patch })
  const text = (key: "name" | "note" | "price" | "trialDays" | "storageGb") => ({ value: form[key], onChange: (e: React.ChangeEvent<HTMLInputElement>) => set({ [key]: e.target.value }) })

  const on = plan ? clinics.filter((c) => isLive(c) && c.planId === plan.id) : []
  const limit = (v: string | null) => (v === null ? null : Number(v))
  const badLimit = (v: string | null) => v !== null && (!whole(v) || Number(v) < 1)
  const overBranches = form.maxBranches !== null && on.find((c) => openBranches(branches, c.id).length > Number(form.maxBranches))
  const overStaff = form.maxStaff !== null && on.find((c) => c.staff > Number(form.maxStaff))
  const lost = plan ? MODULES.filter((m) => plan.modules.includes(m.id) && !modules.includes(m.id)) : []
  const gained = plan ? MODULES.filter((m) => !plan.modules.includes(m.id) && modules.includes(m.id)) : []
  const newPrice = !!on.length && whole(form.price) && Number(form.price) !== plan!.price

  const problem = !form.name.trim()
    ? "Enter the plan's name"
    : planNameTaken(form.name, plan?.id)
      ? "Another plan has this name"
      : !whole(form.price)
        ? "Enter the price in rupees"
        : badLimit(form.maxBranches)
          ? "Enter the number of branches"
          : overBranches
            ? `${overBranches.name} already has ${plural(openBranches(branches, overBranches.id).length, "branch", "branches")}`
            : badLimit(form.maxStaff)
              ? "Enter the number of staff logins"
              : overStaff
                ? `${overStaff.name} already has ${overStaff.staff} staff logins`
                : !whole(form.storageGb) || Number(form.storageGb) < 1
                  ? "Enter the storage"
                  : !whole(form.trialDays)
                    ? "Enter the free days, or 0"
                    : !modules.length
                      ? "Choose at least one module"
                      : ""
  const save = async () => {
    const details = { name: form.name.trim(), note: form.note.trim(), price: Number(form.price), trialDays: Number(form.trialDays), storageGb: Number(form.storageGb), maxBranches: limit(form.maxBranches), maxStaff: limit(form.maxStaff), modules }
    if (plan) await savePlan(plan.id, details, who === "all")
    else await addPlan(details)
    toast.success(`${details.name} ${plan ? "saved" : "created"}`, { description: plan ? (on.length ? `${plural(on.length, "clinic")} on this plan` : undefined) : "You can give it to a clinic now" })
    onClose()
  }

  return (
    <FormDialog icon={BadgeCheck} title={plan ? `Edit ${plan.name}` : "Create plan"} description={plan ? (on.length ? `${plural(on.length, "clinic")} on this plan` : "No clinic is on this plan yet") : "Price, limits and the modules a clinic gets"} problem={problem} submit={plan ? "Save changes" : "Create plan"} onSubmit={save} onClose={onClose}>
      <div className="grid gap-3 sm:grid-cols-6">
        <Field label="Plan name" className="sm:col-span-3">
          <Input {...text("name")} placeholder="Starter" maxLength={30} />
        </Field>
        <Field label="Price a month (₹)" hint="Before GST. Yearly is 10% cheaper." className="sm:col-span-3">
          <Input {...text("price")} inputMode="numeric" placeholder="2999" />
        </Field>
        <Field label="Short note" className="sm:col-span-6">
          <Input {...text("note")} placeholder="One branch, front desk and bills" maxLength={80} />
        </Field>
        <div className="sm:col-span-3">
          <Limit label="Branches" value={form.maxBranches} start="1" onChange={(maxBranches) => set({ maxBranches })} />
        </div>
        <div className="sm:col-span-3">
          <Limit label="Staff logins" value={form.maxStaff} start="10" onChange={(maxStaff) => set({ maxStaff })} />
        </div>
        <Field label="Storage (GB)" className="sm:col-span-3">
          <Input {...text("storageGb")} inputMode="numeric" />
        </Field>
        <Field label="Free trial (days)" className="sm:col-span-3">
          <Input {...text("trialDays")} inputMode="numeric" />
        </Field>
      </div>

      <section aria-label="Modules in this plan">
        <header className="mb-1.5 flex items-center justify-between">
          <h3 className="text-[13px] font-medium">
            Modules in this plan <span className="font-normal text-muted-foreground tabular-nums">{modules.length} of {MODULES.length}</span>
          </h3>
          <Button variant="ghost" size="sm" onClick={() => setModules(modules.length === MODULES.length ? [] : MODULES.map((m) => m.id))}>
            {modules.length === MODULES.length ? "Remove all" : "Choose all"}
          </Button>
        </header>
        <ul className="grid gap-2 sm:grid-cols-2">
          {MODULES.map((m) => {
            const has = modules.includes(m.id)
            return (
              <li key={m.id}>
                <label className={cn("flex h-10 items-center justify-between gap-3 rounded-lg border bg-card px-3 text-[13px]", has && "border-primary/50 bg-primary/5")}>
                  {m.name}
                  <Switch aria-label={m.name} checked={has} onCheckedChange={(yes) => setModules(MODULES.map((x) => x.id).filter((id) => (id === m.id ? yes : modules.includes(id))))} />
                </label>
              </li>
            )
          })}
        </ul>
      </section>

      {newPrice && (
        <section aria-label="Who pays the new price" className="space-y-1.5">
          <h3 className="text-[13px] font-medium">Who pays the new price</h3>
          <Segments label="Who pays the new price" value={who} onChange={setWho} options={[{ value: "new", label: "New clinics only" }, { value: "all", label: on.length === 1 ? "The present clinic too" : `All ${on.length} present clinics too` }]} />
          <p className="text-xs text-muted-foreground">{who === "new" ? "Clinics already on this plan keep the price they pay now." : "They pay it from the next bill."}</p>
        </section>
      )}
      {!!on.length && lost.length + gained.length > 0 && (
        <p role="alert" className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[13px]">
          This changes {plural(on.length, "clinic")} at once.
          {gained.length > 0 && ` They get: ${gained.map((m) => m.name).join(", ")}.`}
          {lost.length > 0 && ` They lose: ${lost.map((m) => m.name).join(", ")}. The data is kept.`}
        </p>
      )}
    </FormDialog>
  )
}

function PlanCard({ plan: p, last, onEdit }: { plan: Plan; /** The only plan still offered. */ last: boolean; onEdit: () => void }) {
  const { clinics } = usePlatform()
  const on = clinics.filter((c) => isLive(c) && c.planId === p.id)
  const older = on.filter((c) => c.price !== p.price).length
  return (
    <article aria-label={p.name} className={cn("flex flex-col rounded-2xl border bg-card p-4 shadow-xs", !p.active && "bg-muted/60")}>
      <h2 className="flex items-center gap-2 font-semibold">
        <span className="min-w-0 flex-1 truncate">{p.name}</span>
        {!p.active && <Badge tone="amber">Not offered</Badge>}
        <Badge tone="zinc">{plural(on.length, "clinic")}</Badge>
      </h2>
      <p className="min-h-4 text-xs text-muted-foreground">{p.note}</p>
      <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums">
        {inr(p.price)} <span className="text-sm font-normal text-muted-foreground">a month + GST</span>
      </p>
      {older > 0 && <p className="text-xs text-amber-800">{older === 1 ? "1 clinic pays" : `${older} clinics pay`} an older price</p>}
      <p className="mt-1 text-[13px] text-muted-foreground">
        {p.maxBranches ? plural(p.maxBranches, "branch", "branches") : "Any number of branches"}, {p.maxStaff ? `${p.maxStaff} staff` : "any number of staff"}, {p.storageGb} GB, {p.trialDays ? `${p.trialDays} days free` : "no free trial"}
      </p>
      <ul className="mt-3 mb-4 grid grid-cols-2 gap-x-3 gap-y-1 border-t pt-3 text-xs">
        {MODULES.map((m) => {
          const has = p.modules.includes(m.id)
          const Icon = has ? Check : Minus
          return (
            <li key={m.id} className={cn("flex items-center gap-1.5", !has && "text-muted-foreground")}>
              <Icon className={cn("size-3.5 shrink-0", has && "text-emerald-600")} aria-label={has ? "Included" : "Not included"} />
              {m.name}
            </li>
          )
        })}
      </ul>
      <footer className="mt-auto flex gap-2 border-t pt-3">
        <Button size="sm" variant="outline" onClick={onEdit}>
          <Pencil /> Edit
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={last}
          title={last ? "At least one plan must be offered" : undefined}
          onClick={() => void act(setPlanActive(p.id, !p.active), p.active ? `${p.name} is not offered any more` : `${p.name} is offered again`, p.active && on.length ? `${plural(on.length, "clinic")} on it can go on using it` : undefined)}
        >
          <Power /> {p.active ? "Stop offering" : "Offer again"}
        </Button>
      </footer>
    </article>
  )
}

export function Plans() {
  const { plans } = usePlatform()
  const [dialog, setDialog] = useState<Plan | "new" | null>(null)
  const active = offered(plans)
  return (
    <>
      <PageTitle title="Subscription plans" note="What you sell to clinics: the price, the limits and the modules">
        <BigButton icon={Plus} onClick={() => setDialog("new")}>
          Create plan
        </BigButton>
      </PageTitle>
      {!plans.length && <Empty>No plans yet. Create the first one, then you can add clinics.</Empty>}
      <section aria-label="Plans" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[...active, ...plans.filter((p) => !p.active)].map((p) => (
          <PlanCard key={p.id} plan={p} last={p.active && active.length === 1} onEdit={() => setDialog(p)} />
        ))}
      </section>
      {dialog && <PlanDialog plan={dialog === "new" ? undefined : dialog} onClose={() => setDialog(null)} />}
    </>
  )
}
