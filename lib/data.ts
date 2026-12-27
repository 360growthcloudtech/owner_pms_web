// Dummy data. The only place to replace with real API calls later.
// Names follow the tables in pms_schema.sql, given in the comments.

/** "Today" is fixed, so that every screen shows the same numbers. */
export const TODAY = "2026-12-26"
export const NOW_HOUR = 14

/** modules */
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

/** plans, plan_modules */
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

export const PLANS: Plan[] = [
  { id: "starter", name: "Starter", price: 2999, note: "One branch, front desk and bills", maxBranches: 1, maxStaff: 10, storageGb: 25, trialDays: 14, modules: ["patients", "appointments", "clinical", "billing"], active: true },
  { id: "growth", name: "Growth", price: 7999, note: "A few branches, with packages and the patient app", maxBranches: 5, maxStaff: 60, storageGb: 150, trialDays: 14, modules: ["patients", "appointments", "clinical", "billing", "packages", "pharmacy", "app", "reports"], active: true },
  { id: "enterprise", name: "Enterprise", price: 19999, note: "Large groups, every module", maxBranches: null, maxStaff: null, storageGb: 1000, trialDays: 30, modules: MODULES.map((m) => m.id), active: true },
]

export type SubStatus = "trial" | "active" | "past_due" | "read_only" | "cancelled"

/** clinic_modules: a module switched on or off apart from the plan. */
export interface Override {
  on: boolean
  reason: string
}

/** clinics and subscriptions */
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
  gstin?: string
  joinedOn: string
  planId: string
  /** What this clinic pays a month, when it is not the price of the plan: it keeps an older price. */
  price?: number
  cycle: "monthly" | "yearly"
  sub: SubStatus
  /** End of the trial, or the next renewal. */
  endsOn: string
  overrides: Partial<Record<ModuleId, Override>>
  staff: number
  storageGb: number
  /** Size of the dummy load. */
  size: number
}

export const ZONES = ["North", "South", "East", "West"] as const
export type Zone = (typeof ZONES)[number]

/** A place where the clinic sees patients. */
export interface Branch {
  id: string
  clinicId: string
  name: string
  code: string
  /** Our company chooses the zone of the first branch when it adds the clinic. */
  zone?: Zone
  status: "active" | "onboarding" | "inactive"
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

const clinic = (id: string, name: string, speciality: string, city: string, ownerName: string, joinedOn: string, planId: string, sub: SubStatus, endsOn: string, staff: number, storageGb: number, size: number, more: Partial<Clinic> = {}): Clinic => ({
  id, name, speciality, city, ownerName, joinedOn, planId, sub, endsOn, staff, storageGb, size,
  legalName: `${name} Pvt Ltd`,
  ownerEmail: `admin@${id}.example`,
  phone: `+91 90000 ${String(10000 + size * 137).slice(0, 5)}`,
  cycle: "monthly",
  overrides: {},
  ...more,
})

export const CLINICS: Clinic[] = [
  clinic("aarohi", "Aarohi Skin & Hair", "Dermatology", "Gurugram", "Dr. Neha Arora", "2026-03-12", "enterprise", "active", "2027-03-11", 148, 412, 96, { cycle: "yearly" }),
  clinic("brightsmile", "Bright Smile Dental", "Dental", "Noida", "Dr. Karan Mehta", "2026-04-02", "growth", "active", "2027-01-02", 41, 78, 54, { overrides: { loyalty: { on: true, reason: "Free for 3 months, asked by sales" } } }),
  clinic("nayan", "Nayan Eye Centre", "Eye care", "Jaipur", "Dr. Sunita Rathore", "2026-05-20", "growth", "past_due", "2026-12-20", 33, 61, 38),
  clinic("orthoplus", "OrthoPlus Clinics", "Orthopaedics", "Kolkata", "Dr. Imran Siddiqui", "2026-05-28", "growth", "active", "2027-01-28", 52, 119, 61, { overrides: { messages: { on: true, reason: "Bought as an add-on" } } }),
  clinic("littlesteps", "Little Steps Children's Clinic", "Paediatrics", "Pune", "Dr. Ananya Kulkarni", "2026-07-09", "starter", "active", "2027-01-09", 9, 11, 17),
  clinic("dermacraft", "Dermacraft", "Dermatology", "Mumbai", "Dr. Rhea Shah", "2026-08-15", "enterprise", "active", "2027-01-15", 87, 268, 72, { overrides: { loyalty: { on: false, reason: "Clinic does not use points" } } }),
  clinic("sakhi", "Sakhi Women's Health", "Gynaecology", "Bengaluru", "Dr. Pooja Jain", "2026-10-03", "starter", "read_only", "2026-12-03", 7, 9, 6),
  clinic("vedahills", "Veda Hills Ayurveda", "Ayurveda", "Dehradun", "Vaidya Mohan Negi", "2026-12-15", "growth", "trial", "2026-12-29", 14, 3, 13),
  clinic("heartline", "Heartline Cardiac Care", "Cardiology", "Hyderabad", "Dr. Lakshmi Reddy", "2026-12-21", "enterprise", "trial", "2027-01-20", 22, 2, 9),
  clinic("physiofirst", "PhysioFirst", "Physiotherapy", "Delhi", "Ritika Bansal", "2026-04-18", "starter", "cancelled", "2026-11-18", 6, 8, 0),
]

const branch = (id: string, clinicId: string, name: string, code: string, zone?: Zone, status: Branch["status"] = "active"): Branch => ({ id, clinicId, name, code, zone, status })
export const BRANCHES: Branch[] = [
  branch("b1", "aarohi", "Golf Course Road, Gurugram", "GUR", "North"), branch("b2", "aarohi", "Sector 18, Noida", "NOI", "North"), branch("b3", "aarohi", "Greater Kailash, Delhi", "GKD", "North"),
  branch("b4", "aarohi", "Rajouri Garden, Delhi", "RAJ", "North"), branch("b5", "aarohi", "Sector 45, Gurugram", "S45", "North"), branch("b6", "aarohi", "Raj Nagar, Ghaziabad", "GZB", "North", "onboarding"),
  branch("b8", "brightsmile", "Sector 62, Noida", "S62", "North"), branch("b9", "brightsmile", "Indirapuram", "IND", "North"), branch("b10", "brightsmile", "Vaishali", "VAI", "North"),
  branch("b11", "nayan", "C-Scheme", "CSC", "North"), branch("b12", "nayan", "Malviya Nagar", "MAL", "North"),
  branch("b13", "orthoplus", "Salt Lake", "SLK", "East"), branch("b14", "orthoplus", "Park Street", "PRK", "East"), branch("b15", "orthoplus", "Howrah", "HOW", "East"), branch("b16", "orthoplus", "Patna", "PAT", "East", "inactive"),
  branch("b17", "littlesteps", "Baner", "BNR", "West"),
  branch("b18", "dermacraft", "Andheri West", "AND", "West"), branch("b19", "dermacraft", "Powai", "POW", "West"), branch("b20", "dermacraft", "Lower Parel", "LPR", "West"), branch("b21", "dermacraft", "Satellite, Ahmedabad", "AMD", "West"),
  branch("b22", "sakhi", "Indiranagar", "BLR", "South"),
  branch("b23", "vedahills", "Rajpur Road", "RAJ", "North"), branch("b24", "vedahills", "Mussoorie", "MUS", "North", "onboarding"),
  branch("b25", "heartline", "Jubilee Hills", "JUB", "South"), branch("b26", "heartline", "Gachibowli", "GAC", "South", "onboarding"),
  branch("b27", "physiofirst", "Saket", "SAK", "North", "inactive"),
]

const pay = (n: number, clinicId: string, amount: number, dueOn: string, status: Payment["status"], paidOn?: string): Payment => ({ id: `p${n}`, clinicId, number: `SUB/26-27/${String(n).padStart(4, "0")}`, amount, gst: Math.round(amount * 0.18), dueOn, paidOn, status })
export const PAYMENTS: Payment[] = [
  pay(48, "nayan", 7999, "2026-12-20", "failed"),
  pay(47, "orthoplus", 7999, "2026-12-28", "pending"),
  pay(46, "dermacraft", 19999, "2026-12-15", "paid", "2026-12-15"),
  pay(45, "littlesteps", 2999, "2026-12-09", "paid", "2026-12-08"),
  pay(44, "sakhi", 2999, "2026-12-03", "failed"),
  pay(43, "brightsmile", 7999, "2026-12-02", "paid", "2026-12-02"),
  pay(42, "orthoplus", 7999, "2026-11-28", "paid", "2026-11-29"),
  pay(41, "nayan", 7999, "2026-11-20", "paid", "2026-11-23"),
  pay(40, "dermacraft", 19999, "2026-11-15", "paid", "2026-11-15"),
  pay(39, "littlesteps", 2999, "2026-11-09", "paid", "2026-11-09"),
  pay(12, "aarohi", 215989, "2026-03-12", "paid", "2026-03-12"),
]

export const TICKETS: Ticket[] = [
  { id: "T-1042", clinicId: "orthoplus", by: "Farhan Ali", topic: "Pharmacy page is slow", message: "Since this morning the pharmacy page takes many seconds to open, and sometimes shows an error when we give medicines.", at: "2026-12-26 11:20", status: "open" },
  { id: "T-1041", clinicId: "nayan", by: "Reception, C-Scheme", topic: "Payment failed", message: "Our card was declined for the monthly plan. We have a new card. How do we pay?", at: "2026-12-26 09:45", status: "open" },
  { id: "T-1040", clinicId: "vedahills", by: "Mohan Negi", topic: "Add our Mussoorie branch", message: "Please switch on the Mussoorie branch. The rooms and staff are ready.", at: "2026-12-25 17:10", status: "open" },
  { id: "T-1038", clinicId: "aarohi", by: "Neha Arora", topic: "New branch in Ghaziabad", message: "We open Raj Nagar on 5 January. Can the staff get training before that?", at: "2026-12-24 12:30", status: "answered", reply: { by: "Rohit", text: "Yes. Training is booked for 2 January at 11 AM, by video call.", at: "2026-12-24 15:05" } },
  { id: "T-1035", clinicId: "brightsmile", by: "Front desk", topic: "Loyalty points module", message: "Can we try the loyalty module before we buy it?", at: "2026-12-21 10:15", status: "closed", reply: { by: "Rohit", text: "It is on for three months, free of charge.", at: "2026-12-21 11:40" } },
]

export const MEMBERS: Member[] = [
  { id: "m1", name: "Rohit", email: "owner@pms.example", role: "admin", twoFactor: true, lastLogin: "2026-12-26 13:50", active: true },
  { id: "m9", name: "Arjun Das", email: "arjun@pms.example", role: "support", twoFactor: false, lastLogin: "2026-12-24 18:30", active: true },
]
