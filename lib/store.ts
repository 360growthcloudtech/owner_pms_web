"use client"

import { useSyncExternalStore } from "react"
import { BranchStatus, type Clinic as ApiClinic, type NewClinicRequest, type Plan as ApiPlan, SubscriptionStatus } from "@/lib/api/admin"
import { api, ApiError } from "@/lib/api/client"
import { type Branch, type Clinic, type Member, MEMBERS, type ModuleId, type Payment, type Plan, type SubStatus, type Ticket } from "@/lib/data"
import { isoDay } from "@/lib/format"
import { currentLogin } from "@/lib/session"

// Plans and clinics live in the backend. They are read when the panel opens, and again after every change.
interface State {
  /** Why the plans and clinics could not be read. */
  problem: string
  ready: boolean
  plans: Plan[]
  clinics: Clinic[]
  branches: Branch[]
  /** These two have no API yet, so there are none. */
  payments: Payment[]
  tickets: Ticket[]
  /** Sample data. */
  members: Member[]
}
const initial: State = { problem: "", ready: false, plans: [], clinics: [], branches: [], payments: [], tickets: [], members: MEMBERS }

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

const planFrom = (p: ApiPlan): Plan => ({ ...p, modules: p.modules as ModuleId[], active: p.isOffered })
const clinicFrom = (c: ApiClinic): Clinic => ({
  id: c.id,
  name: c.name,
  legalName: c.legalName,
  speciality: c.speciality,
  city: c.city,
  ownerName: c.superAdmin?.name ?? "Not set",
  ownerEmail: c.superAdmin?.email ?? "",
  phone: c.superAdmin?.mobile ?? "",
  hasPassword: c.superAdmin?.hasPassword ?? false,
  gstin: c.gstin ?? undefined,
  joinedOn: isoDay(c.joinedAt),
  planId: c.subscription.planId,
  price: c.subscription.price,
  cycle: c.subscription.cycle,
  sub: c.subscription.status,
  // A day without a time, which the client reads as midnight in London.
  endsOn: c.subscription.endsOn.toISOString().slice(0, 10),
  overrides: Object.fromEntries(c.switchedModules.map((m) => [m.module, { on: m.isOn, reason: m.reason }])),
  staff: c.logins,
})

let asked = 0
async function read() {
  const mine = ++asked
  const [plans, clinics] = await Promise.all([api.plans.list(), api.clinics.list()])
  // A newer answer is on its way.
  if (mine !== asked) return
  update({
    problem: "",
    ready: true,
    plans: plans.map(planFrom),
    clinics: clinics.map(clinicFrom),
    branches: clinics.flatMap((c) => c.branches.map((b) => ({ id: b.id, clinicId: c.id, name: b.name, code: b.code, zone: b.zone ?? undefined, status: b.status }))),
  })
}
export async function loadPlatform() {
  update({ problem: "" })
  await read().catch((error) => {
    if (!(error instanceof ApiError)) throw error
    update({ problem: error.message })
  })
}
/** Forgets everything, for the next person on this computer. */
export const clearPlatform = () => {
  asked++
  update(initial)
}

const edit = <T extends { id: string }>(list: T[], id: string, patch: Partial<T>) => list.map((x) => (x.id === id ? { ...x, ...patch } : x))
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

export const planOf = (c: Pick<Clinic, "planId">) => state.plans.find((p) => p.id === c.planId)!
/** A module is on when the plan has it, unless it was switched by hand. */
export const isOn = (c: Clinic, m: ModuleId) => c.overrides[m]?.on ?? planOf(c).modules.includes(m)
export const isLive = (c: Clinic) => c.sub !== SubscriptionStatus.Cancelled
/** What a clinic brings in each month, before GST. Paying by the year is 10% cheaper. */
export const monthly = (c: Clinic) => (c.sub === SubscriptionStatus.Active || c.sub === SubscriptionStatus.PastDue ? c.price * (c.cycle === "Yearly" ? 0.9 : 1) : 0)
export const branchesOf = (branches: Branch[], clinicId: string) => branches.filter((b) => b.clinicId === clinicId)
export const openBranches = (branches: Branch[], clinicId: string) => branchesOf(branches, clinicId).filter((b) => b.status !== BranchStatus.Inactive)
/** A clinic is in the zones of its branches: one when it starts, more as it grows. */
export const zonesOf = (branches: Branch[], clinicId: string) => [...new Set(branchesOf(branches, clinicId).flatMap((b) => b.zone ?? []))].sort()
/** Plans that can be given to a clinic, cheapest first. */
export const offered = (plans: Plan[]) => plans.filter((p) => p.active).sort((a, b) => a.price - b.price)

// These tell a person early. The backend has the last word.
export const nameTaken = (name: string) => state.clinics.some((c) => same(c.name, name))
export const emailTaken = (email: string) => !!email.trim() && (state.clinics.some((c) => same(c.ownerEmail, email)) || state.members.some((m) => m.active && same(m.email, email)))
export const planNameTaken = (name: string, id?: string) => state.plans.some((p) => p.id !== id && same(p.name, name))

/** Gives back the clinic's id and the link with which its super admin chooses a password. */
export async function addClinic(newClinicRequest: NewClinicRequest) {
  const added = await api.clinics.add({ newClinicRequest })
  await read()
  return added
}
export const newAccessLink = async (clinicId: string) => (await api.clinics.invite({ id: clinicId })).link
export async function addBranch(clinicId: string, branch: { name: string; code: string; zone: string | null }) {
  await api.clinics.addBranch({ id: clinicId, newBranchRequest: branch })
  await read()
}
export async function setBranchStatus(branch: Branch, status: BranchStatus) {
  await api.clinics.setBranchStatus({ id: branch.clinicId, branchId: branch.id, branchStatusRequest: { status } })
  await read()
}
export async function setModule(clinicId: string, module: ModuleId, isOn: boolean, reason: string) {
  await api.clinics.setModule({ id: clinicId, module, moduleRequest: { isOn, reason } })
  await read()
}
export async function changeSubscription(clinicId: string, planId: string, cycle: Clinic["cycle"], status: SubStatus) {
  await api.clinics.changeSubscription({ id: clinicId, subscriptionRequest: { planId, cycle, status } })
  await read()
}

export async function addPlan(planDetails: Omit<Plan, "id" | "active">) {
  await api.plans.add({ planDetails })
  await read()
}
/** Changes a plan. Its modules change at once for every clinic on it; the price only if `priceForAll`. */
export async function savePlan(id: string, plan: Omit<Plan, "id" | "active">, priceForAll: boolean) {
  await api.plans.save({ id, savePlanRequest: { plan, priceForAll } })
  await read()
}
export async function setPlanActive(id: string, isOffered: boolean) {
  await api.plans.offer({ id, offerRequest: { isOffered } })
  await read()
}

// Still only on this screen, until these have an API.
export const markPaid = (id: string) => update({ payments: edit(state.payments, id, { status: "paid", paidOn: isoDay(new Date()) }) })
export const replyTo = (id: string, text: string) => update({ tickets: edit(state.tickets, id, { status: "answered", reply: { by: currentLogin()?.name ?? "", text, at: new Date().toISOString() } }) })
export const setTicket = (id: string, status: Ticket["status"]) => update({ tickets: edit(state.tickets, id, { status }) })
export const addMember = (m: Pick<Member, "name" | "email" | "role">) => update({ members: [...state.members, { ...m, id: crypto.randomUUID(), twoFactor: false, active: true }] })
export const setMember = (id: string, patch: Partial<Member>) => update({ members: edit(state.members, id, patch) })
