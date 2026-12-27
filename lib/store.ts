"use client"

import { useSyncExternalStore } from "react"
import { type Branch, BRANCHES, type Clinic, CLINICS, type Member, MEMBERS, type ModuleId, type Payment, PAYMENTS, type Plan, PLANS, type SubStatus, type Ticket, TICKETS, TODAY, type Zone, ZONES } from "@/lib/data"

// Changes live in memory until the page is reloaded. Each function below becomes one API call later.
interface State {
  plans: Plan[]
  clinics: Clinic[]
  branches: Branch[]
  payments: Payment[]
  tickets: Ticket[]
  members: Member[]
}
const initial: State = { plans: PLANS, clinics: CLINICS, branches: BRANCHES, payments: PAYMENTS, tickets: TICKETS, members: MEMBERS }

/** The person signed in. There is no sign-in yet. */
const ME = "m1"
let state = initial
const listeners = new Set<() => void>()
const update = (patch: Partial<State>) => {
  state = { ...state, ...patch }
  listeners.forEach((notify) => notify())
}
const subscribe = (notify: () => void) => {
  listeners.add(notify)
  return () => {
    listeners.delete(notify)
  }
}
export const usePlatform = () => useSyncExternalStore(subscribe, () => state, () => initial)
export const useMe = () => usePlatform().members.find((m) => m.id === ME)!

const edit = <T extends { id: string }>(list: T[], id: string, patch: Partial<T>) => list.map((x) => (x.id === id ? { ...x, ...patch } : x))
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
const stamp = () => `${TODAY} 14:20`

export const planOf = (c: Pick<Clinic, "planId">) => state.plans.find((p) => p.id === c.planId)!
/** A module is on when the plan has it, unless it was switched by hand. */
export const isOn = (c: Clinic, m: ModuleId) => c.overrides[m]?.on ?? planOf(c).modules.includes(m)
export const isLive = (c: Clinic) => c.sub !== "cancelled"
/** The price of one month for this clinic. */
export const priceOf = (c: Clinic) => c.price ?? planOf(c).price
/** What a clinic brings in each month, before GST. Paying by the year is 10% cheaper. */
export const monthly = (c: Clinic) => (c.sub === "active" || c.sub === "past_due" ? priceOf(c) * (c.cycle === "yearly" ? 0.9 : 1) : 0)
export const branchesOf = (branches: Branch[], clinicId: string) => branches.filter((b) => b.clinicId === clinicId)
export const openBranches = (branches: Branch[], clinicId: string) => branchesOf(branches, clinicId).filter((b) => b.status !== "inactive")

/** An email can be active only once in the whole system. */
export const emailTaken = (email: string) => !!email.trim() && (state.clinics.some((c) => isLive(c) && same(c.ownerEmail, email)) || state.members.some((m) => m.active && same(m.email, email)))
export const nameTaken = (name: string) => state.clinics.some((c) => same(c.name, name))

export function addClinic(draft: Pick<Clinic, "name" | "speciality" | "city" | "ownerName" | "ownerEmail" | "phone" | "planId" | "endsOn">, firstBranch: string, zone: Zone) {
  const base = draft.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "clinic"
  const id = state.clinics.some((c) => c.id === base) ? `${base}-${state.clinics.length}` : base
  update({
    clinics: [{ ...draft, id, legalName: draft.name, joinedOn: TODAY, cycle: "monthly", sub: planOf(draft).trialDays ? "trial" : "active", overrides: {}, staff: 1, storageGb: 0, size: 0 }, ...state.clinics],
    branches: [...state.branches, { id: crypto.randomUUID(), clinicId: id, name: firstBranch, code: firstBranch.replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toUpperCase(), zone, status: "onboarding" }],
  })
  return id
}
/** A clinic is in the zones of its branches: one when it starts, more as it grows. */
export const zonesOf = (branches: Branch[], clinicId: string) => ZONES.filter((z) => branchesOf(branches, clinicId).some((b) => b.zone === z))
export const addBranch = (branch: Omit<Branch, "id" | "status">) => update({ branches: [...state.branches, { ...branch, id: crypto.randomUUID(), status: "onboarding" }] })
export const setBranchStatus = (id: string, status: Branch["status"]) => update({ branches: edit(state.branches, id, { status }) })

export function setModule(clinicId: string, m: ModuleId, on: boolean, reason: string) {
  const c = state.clinics.find((x) => x.id === clinicId)!
  const overrides = { ...c.overrides }
  // Back to what the plan says: nothing special to remember.
  if (planOf(c).modules.includes(m) === on) delete overrides[m]
  else overrides[m] = { on, reason }
  update({ clinics: edit(state.clinics, clinicId, { overrides }) })
}
export function changePlan(clinicId: string, planId: string, cycle: Clinic["cycle"]) {
  const c = state.clinics.find((x) => x.id === clinicId)!
  update({ clinics: edit(state.clinics, clinicId, { planId, cycle, price: planId === c.planId ? c.price : undefined }) })
}

export const planNameTaken = (name: string, id?: string) => state.plans.some((p) => p.id !== id && same(p.name, name))
export const addPlan = (plan: Omit<Plan, "id" | "active">) => update({ plans: [...state.plans, { ...plan, id: crypto.randomUUID(), active: true }] })
/** Changes a plan. Its modules change at once for every clinic on it; the price only if `priceForAll`. */
export function savePlan(id: string, patch: Omit<Plan, "id" | "active">, priceForAll: boolean) {
  const old = state.plans.find((p) => p.id === id)!
  const clinics = state.clinics.map((c) => {
    if (c.planId !== id) return c
    const kept = priceForAll ? undefined : (c.price ?? old.price)
    // A module switched by hand that the plan now treats the same way is nothing special any more.
    const overrides = Object.fromEntries(Object.entries(c.overrides).filter(([m, o]) => o.on !== patch.modules.includes(m as ModuleId)))
    return { ...c, overrides, price: kept === patch.price ? undefined : kept }
  })
  update({ plans: edit(state.plans, id, patch), clinics })
}
export const setPlanActive = (id: string, active: boolean) => update({ plans: edit(state.plans, id, { active }) })
/** Plans that can be given to a clinic, cheapest first. */
export const offered = (plans: Plan[]) => plans.filter((p) => p.active).sort((a, b) => a.price - b.price)
export const setSub = (clinicId: string, sub: SubStatus, endsOn?: string) => update({ clinics: edit(state.clinics, clinicId, endsOn ? { sub, endsOn } : { sub }) })

export function markPaid(id: string) {
  const p = state.payments.find((x) => x.id === id)!
  const c = state.clinics.find((x) => x.id === p.clinicId)!
  const clear = !state.payments.some((x) => x.id !== id && x.clinicId === c.id && x.status === "failed")
  update({
    payments: edit(state.payments, id, { status: "paid", paidOn: TODAY }),
    clinics: clear && (c.sub === "past_due" || c.sub === "read_only") ? edit(state.clinics, c.id, { sub: "active", endsOn: "2027-01-26" }) : state.clinics,
  })
}
export const replyTo = (id: string, text: string) => update({ tickets: edit(state.tickets, id, { status: "answered", reply: { by: state.members.find((m) => m.id === ME)!.name, text, at: stamp() } }) })
export const setTicket = (id: string, status: Ticket["status"]) => update({ tickets: edit(state.tickets, id, { status }) })
export const addMember = (m: Pick<Member, "name" | "email" | "role">) => update({ members: [...state.members, { ...m, id: crypto.randomUUID(), twoFactor: false, active: true }] })
export const setMember = (id: string, patch: Partial<Member>) => update({ members: edit(state.members, id, patch) })
