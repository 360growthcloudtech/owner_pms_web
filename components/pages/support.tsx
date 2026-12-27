"use client"

import { useState } from "react"
import { CircleAlert, CircleCheck, Inbox, MessageSquareReply, Send } from "lucide-react"
import { toast } from "sonner"
import { Badge, ClinicLink, Empty, PageTitle, Pane, StatStrip, SubBadge, TICKET } from "@/components/kit"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import type { Ticket } from "@/lib/data"
import { dateTime } from "@/lib/format"
import { replyTo, setTicket, usePlatform } from "@/lib/store"
import { cn } from "@/lib/utils"

function TicketView({ ticket }: { ticket: Ticket }) {
  const clinic = usePlatform().clinics.find((c) => c.id === ticket.clinicId)!
  const [text, setText] = useState("")
  return (
    <Pane
      title={ticket.topic}
      note={`${ticket.id}, ${dateTime(ticket.at)}`}
      actions={
        <>
          <Badge tone={TICKET[ticket.status].tone}>{TICKET[ticket.status].label}</Badge>
          <Button size="sm" variant="outline" onClick={() => setTicket(ticket.id, ticket.status === "closed" ? "open" : "closed")}>
            {ticket.status === "closed" ? "Open again" : "Close ticket"}
          </Button>
        </>
      }
      bodyClassName="space-y-4 text-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted/50 p-3 text-[13px]">
        <ClinicLink clinic={clinic} />
        <SubBadge status={clinic.sub} />
      </div>
      <div className="max-w-xl">
        <p className="text-xs text-muted-foreground">{ticket.by}</p>
        <p className="mt-1 rounded-xl rounded-tl-sm border bg-background/60 px-3.5 py-2.5">{ticket.message}</p>
      </div>
      {ticket.reply && (
        <div className="ml-auto max-w-xl">
          <p className="text-right text-xs text-muted-foreground">
            {ticket.reply.by}, {dateTime(ticket.reply.at)}
          </p>
          <p className="mt-1 rounded-xl rounded-tr-sm bg-primary px-3.5 py-2.5 text-primary-foreground">{ticket.reply.text}</p>
        </div>
      )}
      {!ticket.reply && ticket.status !== "closed" && (
        <form
          className="space-y-2 border-t pt-4"
          onSubmit={(e) => {
            e.preventDefault()
            replyTo(ticket.id, text.trim())
            toast.success(`Reply sent to ${clinic.name}`)
          }}
        >
          <label className="block space-y-1 text-[13px] font-medium">
            <span>Your reply</span>
            <Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write to the clinic" />
          </label>
          <Button type="submit" disabled={!text.trim()}>
            <Send /> Send reply
          </Button>
        </form>
      )}
    </Pane>
  )
}

export function Support() {
  const { tickets, clinics } = usePlatform()
  const [status, setStatus] = useState<"all" | Ticket["status"]>("all")
  const [picked, setPicked] = useState(tickets[0]?.id)
  const rows = tickets.filter((t) => status === "all" || t.status === status)
  const ticket = rows.find((t) => t.id === picked) ?? rows[0]
  const count = (s: Ticket["status"]) => tickets.filter((t) => t.status === s).length
  return (
    <>
      <PageTitle title="Support" />
      <StatStrip label="Status" value={status} onChange={setStatus} stats={[{ id: "all", label: "All tickets", value: tickets.length, icon: Inbox }, ...(["open", "answered", "closed"] as const).map((s) => ({ id: s, label: TICKET[s].label, value: count(s), icon: { open: CircleAlert, answered: MessageSquareReply, closed: CircleCheck }[s], tone: TICKET[s].tone }))]} />
      <div className="grid items-start gap-5 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <ul className="divide-y overflow-hidden rounded-2xl border bg-card shadow-xs">
          {!rows.length && <Empty>No tickets here.</Empty>}
          {rows.map((t) => (
            <li key={t.id}>
              <button type="button" aria-current={t.id === ticket?.id ? "true" : undefined} onClick={() => setPicked(t.id)} className={cn("w-full px-4 py-3 text-left text-[13px] outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset", t.id === ticket?.id && "bg-primary/8")}>
                <span className="flex items-start justify-between gap-2">
                  <b className="font-medium">{t.topic}</b>
                  <Badge tone={TICKET[t.status].tone}>{TICKET[t.status].label}</Badge>
                </span>
                <span className="block text-xs text-muted-foreground">
                  {clinics.find((c) => c.id === t.clinicId)?.name}, {dateTime(t.at)}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {ticket && <TicketView key={ticket.id} ticket={ticket} />}
      </div>
    </>
  )
}
