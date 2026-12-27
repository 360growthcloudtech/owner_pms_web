import type { Metadata } from "next"
import { ClinicDetail } from "@/components/pages/clinic-detail"

export const metadata: Metadata = { title: "Clinic" }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ClinicDetail id={(await params).id} />
}
