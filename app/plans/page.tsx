import type { Metadata } from "next"
import { Plans } from "@/components/pages/plans"

export const metadata: Metadata = { title: "Subscription plans" }

export default function Page() {
  return <Plans />
}
