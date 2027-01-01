"use client"

import { useState } from "react"
import { Check, Copy, KeyRound, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { useSend } from "@/components/auth/step"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Clinic } from "@/lib/data"
import { newAccessLink } from "@/lib/store"

/** The link is shown once: the backend keeps only a hash of it. */
export function LinkToSend({ link, name }: { link: string; name: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      toast.success("Link copied")
    } catch {
      toast.error("Copy it by hand: press the link, then Ctrl or ⌘ and C")
    }
  }
  return (
    <div className="space-y-2 text-[13px]">
      <p>Send this link to {name}, only to them. It opens the clinic portal, where they choose their own password. It works once, for a few days.</p>
      <div className="flex gap-2">
        <Input readOnly aria-label="Access link" value={link} onFocus={(e) => e.target.select()} />
        <Button onClick={copy}>
          {copied ? <Check /> : <Copy />} Copy
        </Button>
      </div>
    </div>
  )
}

/** Shown while the super admin of a clinic has no password. */
export function AccessLink({ clinic }: { clinic: Clinic }) {
  const [link, setLink] = useState("")
  const { busy, problem, send } = useSend()
  return (
    <section aria-label="Access of the super admin" className="space-y-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4">
      <div className="flex flex-wrap items-center gap-3 text-[13px]">
        <KeyRound className="size-4 text-amber-800" aria-hidden />
        <p className="min-w-0 flex-1 basis-60">
          <b className="font-semibold">{clinic.ownerName} has no password yet.</b> Nobody can sign in to this clinic until they choose one.
          {problem && <span role="alert" className="block text-destructive">{problem}</span>}
        </p>
        {!link && (
          <Button variant="outline" size="sm" disabled={busy} onClick={() => send(async () => setLink(await newAccessLink(clinic.id)))}>
            {busy && <Loader2 className="animate-spin" />} Make a new link
          </Button>
        )}
      </div>
      {link && <LinkToSend link={link} name={clinic.ownerName} />}
    </section>
  )
}
