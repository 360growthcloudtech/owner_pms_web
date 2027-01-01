"use client"

import { useState } from "react"
import { ArrowLeft } from "lucide-react"
import { EmailCode } from "@/components/auth/email-code"
import { Step, TextField, useSend } from "@/components/auth/step"
import { Button } from "@/components/ui/button"
import type { CodeSent } from "@/lib/api/admin"
import { api } from "@/lib/api/client"
import { isEmail } from "@/lib/login-rules"
import { openPanel, useSignInNotice } from "@/lib/session"

type Now = { step: "password" } | { step: "code"; sent: CodeSent }

/** Only for our own team: email and password, and a code by email when the backend asks for it. */
export function SignIn() {
  const notice = useSignInNotice()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [wrong, setWrong] = useState<{ at: "email" | "password"; text: string } | null>(null)
  const { busy, problem, setProblem, send } = useSend()
  const [now, setNow] = useState<Now>({ step: "password" })
  const clear = () => {
    setWrong(null)
    setProblem("")
  }
  const back = () => {
    setNow({ step: "password" })
    setPassword("")
    clear()
  }
  const askPassword = async () => {
    const { codeSent } = await api.login.signIn({ signInRequest: { email: email.trim(), password } })
    if (codeSent) setNow({ step: "code", sent: codeSent })
    else await openPanel()
  }
  const submit = () => {
    if (!isEmail(email)) return setWrong({ at: "email", text: "Enter your email" })
    if (!password) return setWrong({ at: "password", text: "Enter your password" })
    void send(askPassword)
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-sidebar p-4">
      <div className="w-full max-w-md space-y-6 rounded-3xl bg-card p-8 shadow-2xl">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-sidebar text-base font-bold text-white" aria-hidden>
            P
          </span>
          <span className="text-lg font-semibold">PMS Platform</span>
        </div>
        {now.step === "password" && (
          <Step
            title="Administration"
            hint="Sign in with your email and password"
            busy={busy}
            submit="Sign in"
            onSubmit={submit}
          >
            {notice && !problem && (
              <p role="status" className="rounded-lg bg-amber-500/15 px-3 py-2 text-sm text-amber-900">
                {notice}
              </p>
            )}
            <TextField
              id="email"
              label="Email"
              type="email"
              autoComplete="username"
              value={email}
              problem={wrong?.at === "email" ? wrong.text : undefined}
              onChange={(e) => {
                setEmail(e.target.value)
                clear()
              }}
            />
            <TextField
              id="password"
              label="Password"
              type="password"
              autoComplete="current-password"
              maxLength={128}
              value={password}
              problem={wrong?.at === "password" ? wrong.text : problem}
              onChange={(e) => {
                setPassword(e.target.value)
                clear()
              }}
            />
          </Step>
        )}
        {now.step === "code" && (
          <EmailCode
            key={now.sent.codeId}
            sent={now.sent}
            onSendAgain={askPassword}
            onCode={async (code) => {
              await api.login.useCode({ codeRequest: { codeId: now.sent.codeId, code } })
              await openPanel()
            }}
          />
        )}
        {now.step !== "password" && (
          <Button type="button" variant="ghost" className="-ml-3 text-muted-foreground" onClick={back}>
            <ArrowLeft /> Back to email and password
          </Button>
        )}
      </div>
    </main>
  )
}
