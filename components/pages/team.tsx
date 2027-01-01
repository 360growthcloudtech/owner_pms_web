"use client"

import { useState } from "react"
import { Crown, LifeBuoy, type LucideIcon, Plus, UserPlus, UsersRound } from "lucide-react"
import { toast } from "sonner"
import { FormDialog } from "@/components/form-dialog"
import { Badge, BigButton, Field, PageTitle, Pane, Select, StatStrip, Table } from "@/components/kit"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Member } from "@/lib/data"
import { dateTime } from "@/lib/format"
import { addMember, emailTaken, setMember, usePlatform } from "@/lib/store"
import { useLogin } from "@/lib/session"

const ROLES: Record<Member["role"], { label: string; can: string; icon: LucideIcon }> = {
  admin: { label: "Administrator", can: "Clinics, plans, modules and people", icon: Crown },
  support: { label: "Support", can: "Answers tickets of all clinics", icon: LifeBuoy },
}

function AddPersonDialog({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [role, setRole] = useState<Member["role"]>("support")
  const problem = !name.trim() ? "Enter the name" : !/^\S+@\S+\.\S+$/.test(email.trim()) ? "Enter the email" : emailTaken(email) ? "This email ID already exists" : ""
  const save = () => {
    addMember({ name: name.trim(), email: email.trim(), role })
    toast.success(`${name.trim()} added`)
    onClose()
  }
  return (
    <FormDialog className="sm:max-w-md" icon={UserPlus} title="Add person" description="Someone of our company." problem={problem} submit="Add" onSubmit={save} onClose={onClose}>
      <Field label="Name">
        <Input value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="Email">
        <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Role" hint={ROLES[role].can}>
        <Select value={role} onChange={(e) => setRole(e.target.value as Member["role"])}>
          {(Object.keys(ROLES) as Member["role"][]).map((r) => (
            <option key={r} value={r}>
              {ROLES[r].label}
            </option>
          ))}
        </Select>
      </Field>
    </FormDialog>
  )
}

export function Team() {
  const { members } = usePlatform()
  const me = useLogin()
  const [adding, setAdding] = useState(false)
  const [role, setRole] = useState<"all" | Member["role"]>("all")
  const rows = members.filter((m) => role === "all" || m.role === role)
  return (
    <>
      <PageTitle title="People" note="Sample data: these people are not saved and cannot sign in yet" />
      <div className="flex flex-wrap items-center gap-3">
        <StatStrip label="Role" value={role} onChange={setRole} stats={[{ id: "all", label: "Everyone", value: members.length, icon: UsersRound }, ...(Object.keys(ROLES) as Member["role"][]).map((r) => ({ id: r, label: ROLES[r].label, value: members.filter((m) => m.role === r).length, icon: ROLES[r].icon }))]} />
        <BigButton icon={Plus} onClick={() => setAdding(true)}>
          Add person
        </BigButton>
      </div>
      <Pane icon={UsersRound} title={`${rows.length} people`} bodyClassName="p-0">
        <Table head={[{ label: "Name" }, { label: "Role" }, { label: "Two-step sign-in" }, { label: "Last sign-in" }, { label: "Status" }, { label: <span className="sr-only">Action</span> }]}>
          {rows.map((m) => (
            <tr key={m.id}>
              <td>
                <b className="font-medium">{m.name}</b>
                <span className="block text-xs text-muted-foreground">{m.email}</span>
              </td>
              <td className="min-w-44">
                {ROLES[m.role].label}
                <span className="block text-xs text-muted-foreground">{ROLES[m.role].can}</span>
              </td>
              <td>
                <Badge tone={m.twoFactor ? "emerald" : "amber"}>{m.twoFactor ? "On" : "Off"}</Badge>
              </td>
              <td className="whitespace-nowrap">{m.lastLogin ? dateTime(m.lastLogin) : "Never"}</td>
              <td>
                <Badge tone={m.active ? "emerald" : "zinc"}>{m.active ? "Active" : "Inactive"}</Badge>
              </td>
              <td className="text-right">
                {m.email.toLowerCase() !== me?.email.toLowerCase() && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      if (!m.active && emailTaken(m.email)) return toast.error("This email ID already exists")
                      setMember(m.id, { active: !m.active })
                      toast.success(`${m.name} ${m.active ? "can no longer sign in" : "can sign in again"}`)
                    }}
                  >
                    {m.active ? "Deactivate" : "Activate"}
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </Pane>
      {adding && <AddPersonDialog onClose={() => setAdding(false)} />}
    </>
  )
}
