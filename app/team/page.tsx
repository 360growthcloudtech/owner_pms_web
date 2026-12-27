import type { Metadata } from "next"
import { Team } from "@/components/pages/team"

export const metadata: Metadata = { title: "People" }

export default function Page() {
  return <Team />
}
