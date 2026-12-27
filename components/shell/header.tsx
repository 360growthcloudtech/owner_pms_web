"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState, useSyncExternalStore } from "react"
import { Bell, Building2, LifeBuoy, MapPin, Menu, ReceiptText, Search, type LucideIcon } from "lucide-react"
import { Dialog as Primitive } from "radix-ui"
import { MobileMenu } from "@/components/shell/sidebar"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { date, inr } from "@/lib/format"
import { isOpen, PAGES } from "@/lib/nav"
import { usePlatform } from "@/lib/store"
import { cn } from "@/lib/utils"

/** A panel that slides in from the side. */
function Side({ open, onOpenChange, side, title, className, children }: { open: boolean; onOpenChange: (open: boolean) => void; side: "left" | "right"; title: string; className?: string; children: React.ReactNode }) {
  return (
    <Primitive.Root open={open} onOpenChange={onOpenChange}>
      <Primitive.Portal>
        <Primitive.Overlay className="fixed inset-0 z-50 bg-black/25 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <Primitive.Content aria-describedby={undefined} className={cn("fixed inset-y-0 z-50 w-full duration-300 outline-none data-open:animate-in data-closed:animate-out", side === "left" ? "left-0 data-closed:slide-out-to-left data-open:slide-in-from-left" : "right-0 data-closed:slide-out-to-right data-open:slide-in-from-right", className)}>
          <Primitive.Title className="sr-only">{title}</Primitive.Title>
          {children}
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  )
}

interface Found {
  key: string
  group: string
  name: string
  note?: string
  href: string
  icon: LucideIcon
}
function GlobalSearch() {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState("")
  const [at, setAt] = useState(0)
  const router = useRouter()
  const { clinics, branches } = usePlatform()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "k" || !(e.metaKey || e.ctrlKey)) return
      e.preventDefault()
      setOpen((o) => !o)
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [])
  const words = text.toLowerCase().split(/\s+/).filter(Boolean)
  const all: Found[] = [
    ...PAGES.map((p) => ({ key: p.href, group: "Pages", name: p.title, href: p.href, icon: p.icon })),
    ...clinics.map((c) => ({ key: c.id, group: "Clinics", name: c.name, note: c.city, href: `/clinics/${c.id}`, icon: Building2 })),
    ...branches.map((b) => ({ key: b.id, group: "Branches", name: b.name, note: clinics.find((c) => c.id === b.clinicId)?.name, href: `/clinics/${b.clinicId}`, icon: MapPin })),
  ]
  const found = all.filter((f) => (words.length || f.group !== "Branches") && words.every((w) => `${f.name} ${f.note ?? ""}`.toLowerCase().includes(w)))
  const go = (f?: Found) => {
    if (!f) return
    setOpen(false)
    router.push(f.href)
  }
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        aria-label="Search"
        className="w-56 justify-start text-muted-foreground max-md:w-9 max-md:justify-center max-md:px-0 xl:w-64"
        onClick={() => {
          setText("")
          setAt(0)
          setOpen(true)
        }}
      >
        <Search />
        <span className="max-md:hidden">Search clinics, pages…</span>
        <kbd className="ml-auto rounded border bg-muted px-1.5 font-mono text-[10px] max-md:hidden">⌘K</kbd>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent showCloseButton={false} className="top-24 translate-y-0 gap-0 p-0 sm:max-w-lg">
          <DialogTitle className="sr-only">Search</DialogTitle>
          <DialogDescription className="sr-only">Pages, clinics and branches</DialogDescription>
          <div className="flex items-center gap-2 border-b px-3">
            <Search className="size-4 text-muted-foreground" aria-hidden />
            <input
              autoFocus
              aria-label="Search pages, clinics and branches"
              placeholder="Type a clinic, branch or page…"
              value={text}
              onChange={(e) => {
                setText(e.target.value)
                setAt(0)
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") go(found[at])
                if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return
                e.preventDefault()
                const next = Math.min(Math.max(at + (e.key === "ArrowDown" ? 1 : -1), 0), found.length - 1)
                setAt(next)
                document.getElementById(`found-${next}`)?.scrollIntoView({ block: "nearest" })
              }}
              className="h-11 flex-1 bg-transparent text-sm outline-none"
            />
          </div>
          <div className="max-h-80 overflow-y-auto p-1.5">
            {!found.length && <p className="py-8 text-center text-sm text-muted-foreground">Nothing found.</p>}
            {found.map((f, i) => (
              <div key={`${f.group}-${f.key}`}>
                {f.group !== found[i - 1]?.group && <p className="px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground">{f.group}</p>}
                <button type="button" id={`found-${i}`} onClick={() => go(f)} onPointerMove={() => setAt(i)} className={cn("flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm outline-none focus-visible:bg-primary/10", i === at && "bg-primary/10")}>
                  <f.icon className="size-4 text-primary" aria-hidden />
                  <span className="flex-1">{f.name}</span>
                  {f.note && <span className="text-xs text-muted-foreground">{f.note}</span>}
                </button>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

function Notifications() {
  const [open, setOpen] = useState(false)
  const { clinics, tickets, payments } = usePlatform()
  const nameOf = (id: string) => clinics.find((c) => c.id === id)?.name
  const items = [
    ...tickets.filter((t) => t.status === "open").map((t) => ({ key: t.id, title: t.topic, text: nameOf(t.clinicId), href: "/support", icon: LifeBuoy, tone: "bg-primary/10 text-primary" })),
    ...payments.filter((p) => p.status === "failed").map((p) => ({ key: p.id, title: `${inr(p.amount + p.gst)} is late`, text: `${nameOf(p.clinicId)}, due ${date(p.dueOn)}`, href: "/payments", icon: ReceiptText, tone: "bg-amber-500/15 text-amber-800" })),
  ]
  return (
    <>
      <Button variant="ghost" size="icon-sm" className="relative" aria-label={`Notifications, ${items.length} new`} onClick={() => setOpen(true)}>
        <Bell />
        {items.length > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-4 rounded-full bg-destructive px-1 text-center text-[10px] leading-4 font-semibold text-white tabular-nums">{items.length}</span>}
      </Button>
      <Side open={open} onOpenChange={setOpen} side="right" title="Notifications" className="flex flex-col bg-popover shadow-2xl sm:max-w-md">
        <header className="flex items-center justify-between border-b bg-muted/50 py-2.5 pr-3 pl-4">
          <p className="font-semibold">Notifications</p>
          <Button variant="outline" size="sm" onClick={() => setOpen(false)}>
            Close
          </Button>
        </header>
        <div className="min-h-0 flex-1 divide-y overflow-y-auto">
          {!items.length && <p className="py-12 text-center text-sm text-muted-foreground">Nothing new.</p>}
          {items.map(({ key, title, text, href, icon: Icon, tone }) => (
            <Link key={key} href={href} onClick={() => setOpen(false)} className="flex items-center gap-3 px-4 py-3 outline-none hover:bg-primary/5 focus-visible:bg-primary/10">
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", tone)}>
                <Icon className="size-4" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium">{title}</span>
                <span className="block text-xs text-muted-foreground">{text}</span>
              </span>
            </Link>
          ))}
        </div>
      </Side>
    </>
  )
}

const everySecond = (tick: () => void) => {
  const timer = setInterval(tick, 1000)
  return () => clearInterval(timer)
}
const dayFormat = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })
const timeFormat = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" })
/** Empty on the server, which cannot know the visitor's time. */
function Clock() {
  const second = useSyncExternalStore<number | null>(everySecond, () => Math.floor(Date.now() / 1000), () => null)
  if (second === null) return null
  const now = new Date(second * 1000)
  return (
    <time dateTime={now.toISOString()} className="hidden text-xs whitespace-nowrap text-muted-foreground tabular-nums lg:inline">
      {dayFormat.format(now)} · <span className="font-medium text-foreground">{timeFormat.format(now)}</span>
    </time>
  )
}

export function Header() {
  const pathname = usePathname()
  const [menu, setMenu] = useState(false)
  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b border-[#2D5F9A]/25 bg-[#DCEAF6]/95 px-4 backdrop-blur-md md:rounded-t-xl">
      <Button variant="ghost" size="icon-sm" className="-ml-1 md:hidden" aria-label="Open menu" onClick={() => setMenu(true)}>
        <Menu />
      </Button>
      <Side open={menu} onOpenChange={setMenu} side="left" title="Menu" className="max-w-72">
        <MobileMenu onGo={() => setMenu(false)} />
      </Side>
      <span className="truncate font-medium">{PAGES.find((p) => isOpen(p, pathname))?.title ?? "PMS Platform"}</span>
      <div className="ml-auto flex items-center gap-2">
        <Clock />
        <GlobalSearch />
        <Notifications />
      </div>
    </header>
  )
}
