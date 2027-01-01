"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { Building2, Plus } from "lucide-react"
import { toast } from "sonner"
import { FormDialog } from "@/components/form-dialog"
import { BigButton, ClinicLink, Empty, Field, PageTitle, Pane, SearchBox, Select, StatStrip, SUB, SubBadge, Table } from "@/components/kit"
import { LinkToSend } from "@/components/access-link"
import { Input } from "@/components/ui/input"
import { MODULES, SUB_STATUSES, type SubStatus, ZONES } from "@/lib/data"
import { date, inr, plural } from "@/lib/format"
import { addClinic, emailTaken, isOn, nameTaken, offered, openBranches, planOf, usePlatform, zonesOf } from "@/lib/store"
import { cn } from "@/lib/utils"

export function AddClinicDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter()
  const plans = offered(usePlatform().plans)
  const [added, setAdded] = useState<{ id: string; link: string } | null>(null)
  const [form, setForm] = useState({ name: "", speciality: "", city: "", zone: "", branch: "", ownerName: "", ownerEmail: "", phone: "", planId: plans[0]?.id })
  const field = (key: keyof typeof form) => ({ value: form[key], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value }) })
  const plan = plans.find((p) => p.id === form.planId)
  const taken = emailTaken(form.ownerEmail)
  const problem = !form.name.trim()
    ? "Enter the clinic's name"
    : nameTaken(form.name)
      ? "A clinic with this name already exists"
      : !form.city.trim()
        ? "Enter the city"
        : !form.zone
          ? "Choose the zone"
          : !form.branch.trim()
            ? "Enter the first branch"
            : !form.ownerName.trim()
              ? "Enter the super admin's name"
              : !/^\S+@\S+\.\S+$/.test(form.ownerEmail.trim())
                ? "Enter the super admin's email"
                : taken
                  ? "This email ID already exists"
                  : form.phone.replace(/\D/g, "").length < 10
                    ? "Enter a 10-digit mobile number"
                    : ""
  if (!plan) {
    return (
      <FormDialog className="sm:max-w-md" icon={Building2} title="Add clinic" description="Every clinic has a plan" submit="Open plans" onSubmit={() => (onClose(), router.push("/plans"))} onClose={onClose}>
        <p className="text-sm">There is no plan to give yet. Create one first: its price, limits and modules.</p>
      </FormDialog>
    )
  }
  const save = async () => {
    const { id, invite } = await addClinic({ name: form.name, speciality: form.speciality, city: form.city, zone: form.zone, branch: form.branch, superAdminName: form.ownerName, superAdminMobile: form.phone, superAdminEmail: form.ownerEmail.trim(), planId: plan.id })
    toast.success(`${form.name.trim()} added`, { description: plan.trialDays ? `Trial of ${plan.trialDays} days has started` : `${plan.name} has started, without a free trial` })
    setAdded({ id, link: invite.link })
  }
  if (added) {
    const open = () => {
      onClose()
      router.push(`/clinics/${added.id}`)
    }
    return (
      <FormDialog className="sm:max-w-lg" icon={Building2} title={`${form.name.trim()} is added`} description="One step is left: the super admin chooses a password" isDone submit="Open the clinic" onSubmit={open} onClose={open}>
        <LinkToSend link={added.link} name={form.ownerName.trim()} />
      </FormDialog>
    )
  }
  return (
    <FormDialog icon={Building2} title="Add clinic" description="At the end you get a link for its super admin" problem={problem} submit={plan.trialDays ? "Add and start trial" : "Add clinic"} onSubmit={save} onClose={onClose}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Clinic name">
          <Input {...field("name")} placeholder="City Skin Clinic" />
        </Field>
        <Field label="Speciality">
          <Input {...field("speciality")} placeholder="Dermatology" />
        </Field>
        <Field label="City">
          <Input {...field("city")} placeholder="Gurugram" />
        </Field>
        <Field label="Zone" hint="The first branch starts in this zone">
          <Select value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })}>
            <option value="" disabled>
              Choose a zone
            </option>
            {ZONES.map((z) => (
              <option key={z} value={z}>
                {z} zone
              </option>
            ))}
          </Select>
        </Field>
        <Field label="First branch" hint="You and the clinic's super admin can add more later">
          <Input {...field("branch")} placeholder="Sector 45" />
        </Field>
        <Field label="Super admin of the clinic" hint="They run the clinic in the clinic portal">
          <Input {...field("ownerName")} placeholder="Dr. Asha Rao" />
        </Field>
        <Field label="Super admin's mobile">
          <Input {...field("phone")} type="tel" placeholder="98765 43210" />
        </Field>
        <Field label="Super admin's email" hint={taken ? undefined : "They sign in to the clinic portal with it. One email can be active only once."} className="sm:col-span-2">
          <Input {...field("ownerEmail")} type="email" placeholder="owner@clinic.in" aria-invalid={taken} />
          {taken && (
            <span role="alert" className="block text-xs text-destructive">
              This email ID already exists
            </span>
          )}
        </Field>
      </div>
      <fieldset>
        <legend className="mb-1.5 text-[13px] font-medium">Plan</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {plans.map((p) => (
            <button key={p.id} type="button" aria-pressed={p.id === plan.id} onClick={() => setForm({ ...form, planId: p.id })} className={cn("rounded-xl border bg-card p-3 text-left text-[13px] outline-none hover:border-primary/50 focus-visible:ring-3 focus-visible:ring-ring/50", p.id === plan.id && "border-primary bg-primary/5 ring-1 ring-primary")}>
              <b className="font-semibold">{p.name}</b>
              <span className="block tabular-nums">{inr(p.price)} a month</span>
              <span className="block text-xs text-muted-foreground">
                {plural(p.modules.length, "module")}, {p.trialDays ? `${p.trialDays} days free` : "no free trial"}
              </span>
            </button>
          ))}
        </div>
      </fieldset>
    </FormDialog>
  )
}

export function Clinics() {
  const { clinics, branches, plans } = usePlatform()
  const [status, setStatus] = useState<"all" | SubStatus>("all")
  const [plan, setPlan] = useState("")
  const [zone, setZone] = useState("")
  const [search, setSearch] = useState("")
  const [adding, setAdding] = useState(false)
  const words = search.toLowerCase().split(/\s+/).filter(Boolean)
  const rows = clinics.filter((c) => (status === "all" || c.sub === status) && (!plan || c.planId === plan) && (!zone || zonesOf(branches, c.id).includes(zone)) && words.every((w) => `${c.name} ${c.city} ${c.speciality} ${c.ownerName} ${c.ownerEmail}`.toLowerCase().includes(w)))
  return (
    <>
      <PageTitle title="Clinics" />
      <div className="flex flex-wrap items-center gap-3">
        <StatStrip label="Status" value={status} onChange={setStatus} stats={[{ id: "all", label: "All clinics", value: clinics.length, icon: Building2 }, ...SUB_STATUSES.map((s) => ({ id: s, label: SUB[s].label, value: clinics.filter((c) => c.sub === s).length, icon: SUB[s].icon, tone: SUB[s].tone }))]} />
        <BigButton icon={Plus} onClick={() => setAdding(true)}>
          Add clinic
        </BigButton>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Select aria-label="Zone" className="w-36" value={zone} onChange={(e) => setZone(e.target.value)}>
          <option value="">Any zone</option>
          {[...new Set(branches.flatMap((b) => b.zone ?? []))].sort().map((z) => (
            <option key={z} value={z}>
              {z} zone
            </option>
          ))}
        </Select>
        <Select aria-label="Plan" className="w-36" value={plan} onChange={(e) => setPlan(e.target.value)}>
          <option value="">Any plan</option>
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
        <SearchBox value={search} onChange={setSearch} placeholder="Search clinic, city or super admin" />
      </div>
      <Pane icon={Building2} title={rows.length === 1 ? "1 clinic" : `${rows.length} clinics`} bodyClassName="p-0">
        {rows.length ? (
          <Table head={[{ label: "Clinic" }, { label: "Zone" }, { label: "Super admin" }, { label: "Plan" }, { label: "Status" }, { label: "Branches", right: true }, { label: "Staff logins", right: true }, { label: "Modules", right: true }, { label: "Trial end or renewal" }]}>
            {rows.map((c) => (
              <tr key={c.id} className="hover:bg-muted/40">
                <td>
                  <ClinicLink clinic={c} />
                </td>
                <td className="whitespace-nowrap">{zonesOf(branches, c.id).join(", ") || "Not set"}</td>
                <td className="whitespace-nowrap">
                  {c.ownerName}
                  {!c.hasPassword && <span className="block text-xs text-amber-800">Has not signed in yet</span>}
                </td>
                <td>{planOf(c).name}</td>
                <td>
                  <SubBadge status={c.sub} />
                </td>
                <td className="text-right tabular-nums">{openBranches(branches, c.id).length}</td>
                <td className="text-right tabular-nums">{c.staff}</td>
                <td className="text-right tabular-nums">
                  {MODULES.filter((m) => isOn(c, m.id)).length} of {MODULES.length}
                </td>
                <td className="whitespace-nowrap">{date(c.endsOn)}</td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty>{clinics.length ? "No clinic matches. Clear the search or choose another zone, plan or status." : "No clinics yet. Add the first one."}</Empty>
        )}
      </Pane>
      {adding && <AddClinicDialog onClose={() => setAdding(false)} />}
    </>
  )
}
