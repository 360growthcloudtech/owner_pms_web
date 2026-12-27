import type { Metadata } from "next"
import { Load } from "@/components/pages/load"

export const metadata: Metadata = { title: "System load" }

export default function Page() {
  return <Load />
}
