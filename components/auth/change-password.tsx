"use client"

import { useState } from "react"
import { KeyRound } from "lucide-react"
import { toast } from "sonner"
import { TextField, useSend } from "@/components/auth/step"
import { FormDialog } from "@/components/form-dialog"
import { api } from "@/lib/api/client"
import { MIN_PASSWORD } from "@/lib/login-rules"

export function ChangePassword({ onClose }: { onClose: () => void }) {
  const [old, setOld] = useState("")
  const [next, setNext] = useState("")
  const { busy, problem, setProblem, send } = useSend()
  const save = () => {
    if (!old) return setProblem("Enter your password")
    if (next.trim().length < MIN_PASSWORD) return setProblem(`Use at least ${MIN_PASSWORD} characters for the new password`)
    void send(async () => {
      await api.login.changePassword({ changePasswordRequest: { password: old, newPassword: next } })
      toast.success("Your password is changed")
      onClose()
    })
  }
  return (
    <FormDialog className="sm:max-w-md" icon={KeyRound} title="Change password" description="You stay signed in here. Every other computer is signed out." problem={problem} canSubmit={!busy} submit="Save" onSubmit={save} onClose={onClose}>
      <TextField
        id="old-password"
        label="Your password"
        type="password"
        autoComplete="current-password"
        maxLength={128}
        value={old}
        onChange={(e) => {
          setOld(e.target.value)
          setProblem("")
        }}
      />
      <TextField
        id="next-password"
        label={`New password, at least ${MIN_PASSWORD} characters`}
        type="password"
        autoComplete="new-password"
        maxLength={128}
        value={next}
        onChange={(e) => {
          setNext(e.target.value)
          setProblem("")
        }}
      />
    </FormDialog>
  )
}
