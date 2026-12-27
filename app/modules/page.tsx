import type { Metadata } from "next"
import { Modules } from "@/components/pages/modules"

export const metadata: Metadata = { title: "Modules" }

export default function Page() {
  return <Modules />
}
