import { BranchStatus, SubscriptionStatus, type BillingCycle } from "@/lib/api/admin"

// What the pages show. Plans and clinics come from the backend (lib/store.ts). People of our company are still sample data.

/** The codes are fixed in the backend (table modules). */
export const MODULES = [
  { id: "patients", name: "Patients", short: "Patients" },
  { id: "appointments", name: "Appointments", short: "Appts" },
  { id: "clinical", name: "Notes & prescriptions", short: "Notes" },
  { id: "billing", name: "Billing", short: "Billing" },
  { id: "packages", name: "Packages", short: "Packages" },
  { id: "pharmacy", name: "Pharmacy & stock", short: "Pharmacy" },
  { id: "app", name: "Patient app", short: "App" },
  { id: "messages", name: "WhatsApp & SMS", short: "Messages" },
  { id: "loyalty", name: "Loyalty points", short: "Loyalty" },
  { id: "reports", name: "Reports", short: "Reports" },
] as const
export type ModuleId = (typeof MODULES)[number]["id"]

export interface Plan {
  id: string
  name: string
  /** For one month, before GST. */
  price: number
  note: string
  /** null: no limit. */
  maxBranches: number | null
  maxStaff: number | null
  storageGb: number
  trialDays: number
  modules: ModuleId[]
  /** Can be given to a clinic. A plan is never deleted, only taken off the list. */
  active: boolean
}

export type SubStatus = SubscriptionStatus
export const SUB_STATUSES = Object.values(SubscriptionStatus)

/** A module switched on or off apart from the plan. */
export interface Override {
  on: boolean
  reason: string
}

export interface Clinic {
  id: string
  name: string
  legalName: string
  speciality: string
  city: string
  /** The super admin of the clinic. They add branches, users and staff in the clinic portal. */
  ownerName: string
  ownerEmail: string
  phone: string
  /** False: the super admin has not used the access link yet. */
  hasPassword: boolean
  gstin?: string
  joinedOn: string
  planId: string
  /** What this clinic pays a month. It can differ from the plan: the clinic keeps an older price. */
  price: number
  cycle: BillingCycle
  sub: SubStatus
  /** End of the trial, or the next renewal. */
  endsOn: string
  overrides: Partial<Record<ModuleId, Override>>
  /** People who can sign in. */
  staff: number
}

export const ZONES = ["North", "South", "East", "West"] as const

/** A place where the clinic sees patients. */
export interface Branch {
  id: string
  clinicId: string
  name: string
  code: string
  /** One of ZONES, or a zone that the clinic named itself. */
  zone?: string
  status: BranchStatus
}

/** subscription_payments */
export interface Payment {
  id: string
  clinicId: string
  number: string
  amount: number
  gst: number
  dueOn: string
  paidOn?: string
  status: "paid" | "pending" | "failed"
}

/** support_tickets */
export interface Ticket {
  id: string
  clinicId: string
  by: string
  topic: string
  message: string
  at: string
  status: "open" | "answered" | "closed"
  reply?: { by: string; text: string; at: string }
}

/** People of our company. The administrator runs everything here; support only answers tickets. */
export interface Member {
  id: string
  name: string
  email: string
  role: "admin" | "support"
  twoFactor: boolean
  lastLogin?: string
  active: boolean
}

export const MEMBERS: Member[] = [
  { id: "m1", name: "Rohit", email: "owner@pms.example", role: "admin", twoFactor: true, lastLogin: "2026-12-26 13:50", active: true },
  { id: "m9", name: "Arjun Das", email: "arjun@pms.example", role: "support", twoFactor: false, lastLogin: "2026-12-24 18:30", active: true },
]
