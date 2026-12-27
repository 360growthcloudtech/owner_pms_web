"use client"

import { useState } from "react"
import { Building, ChevronRight, Crown, MapPin, MapPinned, Plus } from "lucide-react"
import { toast } from "sonner"
import { FormDialog } from "@/components/form-dialog"
import { Badge, BigButton, BRANCH, ClinicLink, Empty, Field, PageTitle, SearchBox, Select, SubBadge } from "@/components/kit"
import { AddClinicDialog } from "@/components/pages/clinics"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { type Clinic, type Zone, ZONES } from "@/lib/data"
import { plural } from "@/lib/format"
import { addBranch, branchesOf, isLive, openBranches, planOf, setBranchStatus, usePlatform } from "@/lib/store"
import { cn } from "@/lib/utils"

function AddBranchDialog({ clinic, onClose }: { clinic: Clinic; onClose: () => void }) {
  const { branches } = usePlatform()
  const own = branchesOf(branches, clinic.id)
  const [name, setName] = useState("")
  const [code, setCode] = useState("")
  const [zone, setZone] = useState("")
  const plan = planOf(clinic)
  const problem =
    plan.maxBranches !== null && openBranches(branches, clinic.id).length >= plan.maxBranches
      ? `The ${plan.name} plan allows ${plural(plan.maxBranches, "branch", "branches")}. The plan must change first.`
      : !name.trim()
        ? "Enter the branch name"
        : own.some((b) => b.name.toLowerCase() === name.trim().toLowerCase())
          ? "This branch already exists"
          : code.length < 2
            ? "Enter a short code, used in bill numbers"
            : own.some((b) => b.code === code)
              ? "This code is already used"
              : ""
  return (
    <FormDialog
      className="sm:max-w-md"
      icon={MapPinned}
      title={`Add branch to ${clinic.name}`}
      description="It takes bookings once it is active"
      problem={problem}
      submit="Add branch"
      onSubmit={() => {
        addBranch({ clinicId: clinic.id, name: name.trim(), code, zone: (zone || undefined) as Zone | undefined })
        toast.success(`${name.trim()} added to ${clinic.name}`)
        onClose()
      }}
      onClose={onClose}
    >
      <div className="grid gap-3 sm:grid-cols-[1fr_7rem]">
        <Field label="Branch name">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Sector 18, Noida" />
        </Field>
        <Field label="Short code">
          <Input value={code} maxLength={4} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} placeholder="NOI" />
        </Field>
        <Field label="Zone" hint="The clinic groups its branches by zone, and gives them to its users">
          <Select value={zone} onChange={(e) => setZone(e.target.value)}>
            <option value="">No zone yet</option>
            {ZONES.map((z) => (
              <option key={z}>{z}</option>
            ))}
          </Select>
        </Field>
      </div>
    </FormDialog>
  )
}

export function BranchList({ clinic }: { clinic: Clinic }) {
  const { branches } = usePlatform()
  const own = branchesOf(branches, clinic.id)
  const [adding, setAdding] = useState(false)
  return (
    <>
      {[...ZONES, undefined].map((zone) => {
        const inside = own.filter((b) => b.zone === zone)
        return inside.length ? (
          <section key={zone ?? "none"} className="not-first:mt-2">
            {own.some((b) => b.zone) && (
              <h3 className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <MapPinned className="size-3.5" aria-hidden /> {zone ? `${zone} zone` : "No zone yet"}
              </h3>
            )}
            <ul>
              {inside.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center gap-2.5 py-1.5 text-[13px]">
                  <MapPin className="size-4 text-muted-foreground" aria-hidden />
                  <span className="min-w-28 flex-1">
                    {b.name} <span className="text-xs text-muted-foreground">{b.code}</span>
                  </span>
                  <Badge tone={BRANCH[b.status].tone}>{BRANCH[b.status].label}</Badge>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="w-24 text-primary"
                    onClick={() => {
                      setBranchStatus(b.id, b.status === "active" ? "inactive" : "active")
                      toast.success(`${b.name} is now ${b.status === "active" ? "inactive" : "active"}`)
                    }}
                  >
                    {b.status === "active" ? "Deactivate" : "Activate"}
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        ) : null
      })}
      <Button size="sm" variant="outline" className="mt-2" onClick={() => setAdding(true)}>
        <Plus /> Add branch
      </Button>
      {adding && <AddBranchDialog clinic={clinic} onClose={() => setAdding(false)} />}
    </>
  )
}

function ClinicNode({ clinic, open, onToggle }: { clinic: Clinic; open: boolean; onToggle: () => void }) {
  const { branches } = usePlatform()
  return (
    <li className="relative rounded-2xl border bg-card px-3 py-2.5 shadow-xs before:absolute before:top-7 before:-left-4 before:w-4 before:border-t-2 before:border-border sm:before:-left-6 sm:before:w-6">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px]">
        <Button size="icon-sm" variant="ghost" aria-expanded={open} aria-label={`${open ? "Hide" : "Show"} branches of ${clinic.name}`} onClick={onToggle}>
          <ChevronRight className={cn("transition-transform", open && "rotate-90")} />
        </Button>
        <span className="min-w-44 flex-1">
          <ClinicLink clinic={clinic} note={plural(openBranches(branches, clinic.id).length, "branch", "branches")} />
        </span>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground max-sm:order-last max-sm:basis-full max-sm:pl-10">
          <Crown className="size-3.5" aria-hidden /> {clinic.ownerName}, super admin
        </span>
        <SubBadge status={clinic.sub} />
      </div>
      {open && (
        <div className="mt-1.5 ml-4 border-l pl-4 sm:ml-14">
          <BranchList clinic={clinic} />
        </div>
      )}
    </li>
  )
}

export function Structure() {
  const { clinics, branches } = usePlatform()
  const [search, setSearch] = useState("")
  const [open, setOpen] = useState<string[]>(["aarohi"])
  const [adding, setAdding] = useState(false)
  const q = search.trim().toLowerCase()
  const rows = clinics.filter((c) => isLive(c) && `${c.name} ${c.ownerName} ${branchesOf(branches, c.id).map((b) => `${b.name} ${b.zone ?? ""}`).join(" ")}`.toLowerCase().includes(q))
  return (
    <>
      <PageTitle title="Clinics & branches" note="Each clinic has its own super admin, who adds users and more branches in the clinic portal">
        <SearchBox value={search} onChange={setSearch} placeholder="Search clinic, zone or branch" />
        <BigButton icon={Plus} onClick={() => setAdding(true)}>
          Add clinic
        </BigButton>
      </PageTitle>
      <div className="flex w-fit items-center gap-3 rounded-2xl bg-sidebar py-3 pr-5 pl-3 text-sidebar-foreground">
        <span className="grid size-9 place-items-center rounded-lg bg-white/15">
          <Building className="size-4.5" aria-hidden />
        </span>
        <span className="leading-tight">
          <b className="block text-sm font-semibold">Administration</b>
          <span className="text-xs text-sidebar-foreground/75">Our company gives each clinic its access</span>
        </span>
      </div>
      <ul className="ml-7 space-y-3 border-l-2 border-border pl-4 sm:pl-6">
        {rows.map((c) => (
          <ClinicNode key={c.id} clinic={c} open={!!q || open.includes(c.id)} onToggle={() => setOpen(open.includes(c.id) ? open.filter((x) => x !== c.id) : [...open, c.id])} />
        ))}
      </ul>
      {!rows.length && <Empty>Nothing found for “{search}”.</Empty>}
      {adding && <AddClinicDialog onClose={() => setAdding(false)} />}
    </>
  )
}
