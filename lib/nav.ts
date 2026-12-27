import { Activity, BadgeCheck, Blocks, Building2, CreditCard, LayoutDashboard, LifeBuoy, Network, UsersRound, type LucideIcon } from "lucide-react"

/** `short` is the name under the icon while the menu is closed. */
export interface NavItem {
  title: string
  short: string
  href: string
  icon: LucideIcon
}
export const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: "Clinics",
    items: [
      { title: "Overview", short: "Overview", href: "/", icon: LayoutDashboard },
      { title: "Clinics", short: "Clinics", href: "/clinics", icon: Building2 },
      { title: "Clinics & branches", short: "Structure", href: "/structure", icon: Network },
    ],
  },
  {
    group: "Control",
    items: [
      { title: "Modules", short: "Modules", href: "/modules", icon: Blocks },
      { title: "Subscription plans", short: "Plans", href: "/plans", icon: BadgeCheck },
      { title: "Payments", short: "Payments", href: "/payments", icon: CreditCard },
    ],
  },
  {
    group: "Running",
    items: [
      { title: "System load", short: "Load", href: "/load", icon: Activity },
      { title: "Support", short: "Support", href: "/support", icon: LifeBuoy },
      { title: "People", short: "People", href: "/team", icon: UsersRound },
    ],
  },
]
export const PAGES = NAV.flatMap((g) => g.items)
export const isOpen = (item: NavItem, pathname: string) => (item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`))
