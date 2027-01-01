"use client"

import { useState } from "react"
import { toast } from "sonner"
import { CodeField, Step, useSend } from "@/components/auth/step"
import { Button } from "@/components/ui/button"
import type { CodeSent } from "@/lib/api/admin"
import { CODE_LENGTH } from "@/lib/login-rules"

/** Sends the code again. The new one takes the place of the old one. */
export function SendAgain({ onSend }: { onSend: () => Promise<void> }) {
  const { busy, problem, send } = useSend()
  return (
    <div>
      <Button
        type="button"
        variant="link"
        className="h-auto p-0"
        disabled={busy}
        onClick={() =>
          send(async () => {
            await onSend()
            toast.success("A new code is on its way")
          })
        }
      >
        Send a new code
      </Button>
      {problem && (
        <p role="alert" className="mt-1 text-[13px] text-destructive">
          {problem}
        </p>
      )}
    </div>
  )
}

/** The last step of every sign-in. */
export function EmailCode({ sent, onSendAgain, onCode }: { sent: CodeSent; onSendAgain: () => Promise<void>; onCode: (code: string) => Promise<void> }) {
  const [code, setCode] = useState("")
  const { busy, problem, setProblem, send } = useSend()
  const check = (value = code) => {
    if (value.length < CODE_LENGTH) return setProblem(`Enter all ${CODE_LENGTH} digits`)
    void send(
      () => onCode(value),
      () => setCode("")
    )
  }
  return (
    <Step title="Check your email" hint={`We sent a code to ${sent.sentTo}`} busy={busy} submit="Sign in" onSubmit={() => check()} more={<SendAgain onSend={onSendAgain} />}>
      <CodeField
        id="email-code"
        value={code}
        problem={problem}
        onChange={(next) => {
          setCode(next)
          setProblem("")
          if (next.length === CODE_LENGTH) check(next)
        }}
      />
    </Step>
  )
}
