"use client"

import { useState } from "react"
import { Blocks } from "lucide-react"
import { toast } from "sonner"
import { FormDialog } from "@/components/form-dialog"
import { Badge, ClinicLink, Empty, Field, PageTitle, Pane, Select } from "@/components/kit"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Tip } from "@/components/ui/tooltip"
import { act } from "@/lib/act"
import { type Clinic, type ModuleId, MODULES } from "@/lib/data"
import { isLive, isOn, planOf, setModule, usePlatform } from "@/lib/store"

/** Asks for a reason when a switch goes against the plan. */
export function useModuleSwitch() {
  const [asking, setAsking] = useState<{ clinic: Clinic; id: ModuleId; on: boolean } | null>(null)
  const [reason, setReason] = useState("")
  const name = (id: ModuleId) => MODULES.find((m) => m.id === id)!.name
  const said = (clinic: Clinic, id: ModuleId, on: boolean) => `${name(id)} is ${on ? "on" : "off"} for ${clinic.name}`
  const change = (clinic: Clinic, id: ModuleId, on: boolean) => {
    if (planOf(clinic).modules.includes(id) === on) return void act(setModule(clinic.id, id, on, ""), said(clinic, id, on))
    setReason("")
    setAsking({ clinic, id, on })
  }
  const dialog = asking && (
    <FormDialog
      className="sm:max-w-md"
      icon={Blocks}
      title={`Switch ${asking.on ? "on" : "off"} ${name(asking.id)}`}
      description={asking.clinic.name}
      problem={reason.trim() ? "" : "Write the reason"}
      submit={asking.on ? "Switch on" : "Switch off"}
      onSubmit={async () => {
        await setModule(asking.clinic.id, asking.id, asking.on, reason.trim())
        toast.success(said(asking.clinic, asking.id, asking.on))
        setAsking(null)
      }}
      onClose={() => setAsking(null)}
    >
      <p className="text-[13px]">
        {asking.on ? `The ${planOf(asking.clinic).name} plan does not include this module. It will be added for this clinic only.` : `The ${planOf(asking.clinic).name} plan includes this module. The clinic will no longer see its pages. Its data is kept.`}
      </p>
      <Field label="Reason">
        <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={asking.on ? "Bought as an add-on" : "Clinic does not use it"} />
      </Field>
    </FormDialog>
  )
  return { change, dialog }
}

/** Modules of one clinic, one row each. */
export function ClinicModules({ clinic }: { clinic: Clinic }) {
  const { change, dialog } = useModuleSwitch()
  return (
    <>
      <ul className="grid gap-x-8 md:grid-cols-2">
        {MODULES.map((m) => {
          const own = clinic.overrides[m.id]
          return (
            <li key={m.id} className="flex items-center gap-3 border-b py-2.5 text-[13px]">
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2 font-medium">
                  {m.name}
                  {own && <Badge tone={own.on ? "blue" : "amber"}>{own.on ? "Added" : "Removed"}</Badge>}
                </span>
                <span className="block text-xs text-muted-foreground">{own ? own.reason : planOf(clinic).modules.includes(m.id) ? `In the ${planOf(clinic).name} plan` : "Not in the plan"}</span>
              </span>
              <Switch aria-label={m.name} checked={isOn(clinic, m.id)} onCheckedChange={(on) => change(clinic, m.id, on)} />
            </li>
          )
        })}
      </ul>
      {dialog}
    </>
  )
}

export function Modules() {
  const { clinics, plans } = usePlatform()
  const [plan, setPlan] = useState("")
  const { change, dialog } = useModuleSwitch()
  const live = clinics.filter(isLive)
  const rows = live.filter((c) => !plan || c.planId === plan)
  return (
    <>
      <PageTitle title="Modules" note="Which clinic can use what. The plan decides, and you can change it for one clinic.">
        <Select aria-label="Plan" className="w-36" value={plan} onChange={(e) => setPlan(e.target.value)}>
          <option value="">Any plan</option>
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
      </PageTitle>
      <Pane
        icon={Blocks}
        title="Modules by clinic"
        actions={
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="size-4 rounded ring-2 ring-amber-500/70" aria-hidden /> Different from the plan
          </p>
        }
        bodyClassName="p-0"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead className="border-b bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="sticky left-0 z-10 bg-muted px-4 py-2 text-left font-medium">
                  Clinic
                </th>
                {MODULES.map((m) => (
                  <th key={m.id} scope="col" className="px-2 py-2 text-center font-medium">
                    {m.short}
                    <span className="block font-normal tabular-nums">{live.filter((c) => isOn(c, m.id)).length}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {!rows.length && (
                <tr>
                  <td colSpan={MODULES.length + 1}>
                    <Empty>{live.length ? "No clinic is on this plan." : "No clinics yet. Add the first one on the page Clinics."}</Empty>
                  </td>
                </tr>
              )}
              {rows.map((c) => (
                <tr key={c.id} className="border-t first:border-t-0">
                  <td className="sticky left-0 z-10 max-w-52 bg-card px-4 py-2">
                    <ClinicLink clinic={c} note={planOf(c).name} />
                  </td>
                  {MODULES.map((m) => {
                    const own = c.overrides[m.id]
                    const toggle = <Switch aria-label={`${m.name} for ${c.name}`} checked={isOn(c, m.id)} onCheckedChange={(on) => change(c, m.id, on)} />
                    return (
                      <td key={m.id} className="px-2 py-2 text-center">
                        {own ? (
                          <Tip label={own.reason}>
                            <span className="inline-flex rounded-full p-1 ring-2 ring-amber-500/70">{toggle}</span>
                          </Tip>
                        ) : (
                          <span className="inline-flex p-1">{toggle}</span>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Pane>
      {dialog}
    </>
  )
}
