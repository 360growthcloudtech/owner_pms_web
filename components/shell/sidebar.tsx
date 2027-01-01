"use client"

// The clinic portal's menu: icons with short names, opening over the page on hover or keyboard focus.
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { KeyRound, LogOut, ShieldCheck } from "lucide-react"
import { ChangePassword } from "@/components/auth/change-password"
import { Button } from "@/components/ui/button"
import { TeamRole } from "@/lib/api/admin"
import { initials } from "@/lib/format"
import { isOpen, NAV } from "@/lib/nav"
import { signOut, useLogin } from "@/lib/session"
import { usePlatform } from "@/lib/store"
import { cn } from "@/lib/utils"

function Brand({ wide }: { wide: boolean }) {
  return (
    <Link href="/" aria-label="PMS Platform, overview" className="flex h-12 shrink-0 items-center gap-2.5 rounded-lg pl-[7px] outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/95 text-base font-bold text-[#1d3f73] shadow-xs">P</span>
      <span className={cn("grid leading-tight whitespace-nowrap transition-opacity duration-200", !wide && "opacity-0")}>
        <span className="text-sm font-semibold">PMS Platform</span>
        <span className="text-xs text-sidebar-foreground/70">Every clinic in one place</span>
      </span>
    </Link>
  )
}

function Nav({ wide, onGo }: { wide: boolean; onGo?: () => void }) {
  const pathname = usePathname()
  const waiting = usePlatform().tickets.filter((t) => t.status === "open").length
  return (
    <nav aria-label="Main" className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto pb-4 [scrollbar-width:none]">
      {NAV.map((g) => (
        <div key={g.group} className={cn(wide ? "py-2" : "py-3 not-first:border-t not-first:border-white/10 first:pt-1")}>
          <p className={wide ? "flex h-8 items-center px-3 text-xs font-medium whitespace-nowrap text-sidebar-foreground/70" : "sr-only"}>{g.group}</p>
          <ul className="space-y-1">
            {g.items.map((item) => {
              const { title, short, href, icon: Icon } = item
              const on = isOpen(item, pathname)
              const badge = href === "/support" && waiting > 0
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={onGo}
                    aria-label={badge ? `${title}, ${waiting} open` : title}
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "relative flex items-center rounded-md text-sm whitespace-nowrap text-sidebar-foreground/90 outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                      wide ? "h-9 gap-2.5 px-3" : "h-[46px] flex-col justify-center gap-1",
                      on && "bg-[#2D5F9A] text-white shadow-xs hover:bg-[#2D5F9A]"
                    )}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden />
                    <span className={wide ? "flex-1" : "text-[10px] leading-3 font-medium"}>{wide ? title : short}</span>
                    {badge && <span className={cn("rounded-full bg-[#5fd0c0] text-center text-[10px] font-semibold text-slate-900 tabular-nums", wide ? "min-w-5 px-1.5 leading-5" : "absolute top-0.5 right-2 min-w-4 px-1 leading-4")}>{waiting}</span>}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}

const ROLE: Record<TeamRole, string> = { Owner: "Owner", Admin: "Administrator", Support: "Support" }
function User({ wide }: { wide: boolean }) {
  const me = useLogin()
  const [changing, setChanging] = useState(false)
  if (!me) return null
  return (
    <div className="shrink-0 space-y-2 border-t border-white/10 pt-2">
      {wide && (
        <p className="flex gap-2 px-2 pb-1 text-xs text-sidebar-foreground/75">
          <ShieldCheck className="size-4 shrink-0" aria-hidden />
          Patient records and clinic bills cannot be opened from here.
        </p>
      )}
      <div className="flex h-12 items-center gap-2.5 pl-[11px]">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/15 text-xs font-medium" aria-hidden>
          {initials(me.name)}
        </span>
        <span className={cn("grid leading-tight whitespace-nowrap transition-opacity duration-200", !wide && "opacity-0")}>
          <span className="text-sm font-medium">{me.name}</span>
          <span className="text-xs text-sidebar-foreground/70">{ROLE[me.role]}</span>
        </span>
        {wide && (
          <span className="ml-auto flex">
            <Button variant="ghost" size="icon-sm" className="hover:bg-white/10 hover:text-white" aria-label="Change password" title="Change password" onClick={() => setChanging(true)}>
              <KeyRound />
            </Button>
            <Button variant="ghost" size="icon-sm" className="hover:bg-white/10 hover:text-white" aria-label="Sign out" title="Sign out" onClick={() => signOut()}>
              <LogOut />
            </Button>
          </span>
        )}
      </div>
      {changing && <ChangePassword onClose={() => setChanging(false)} />}
    </div>
  )
}

export function Sidebar() {
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const opening = useRef<ReturnType<typeof setTimeout>>(undefined)
  const wide = hovered || focused
  useEffect(() => () => clearTimeout(opening.current), [])
  return (
    <aside
      // The rows move when it opens, so a quick click on an icon must land before that.
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") opening.current = setTimeout(() => setHovered(true), 200)
      }}
      onPointerDown={() => clearTimeout(opening.current)}
      onPointerLeave={() => {
        clearTimeout(opening.current)
        setHovered(false)
      }}
      onFocus={(e) => setFocused(e.target.matches(":focus-visible"))}
      onBlur={() => setFocused(false)}
      className={cn("fixed inset-y-0 left-0 z-40 hidden flex-col gap-2 overflow-hidden bg-sidebar p-2 text-sidebar-foreground transition-[width,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none md:flex", wide ? "w-64 shadow-2xl" : "w-[5.25rem]")}
    >
      <Brand wide={wide} />
      <Nav wide={wide} />
      <User wide={wide} />
    </aside>
  )
}

export function MobileMenu({ onGo }: { onGo: () => void }) {
  return (
    <div className="flex h-full flex-col gap-2 bg-sidebar p-3 text-sidebar-foreground">
      <Brand wide />
      <Nav wide onGo={onGo} />
      <User wide />
    </div>
  )
}
