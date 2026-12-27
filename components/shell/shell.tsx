"use client"

import { Header } from "@/components/shell/header"
import { Sidebar } from "@/components/shell/sidebar"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider delayDuration={200}>
      <div className="min-h-dvh bg-sidebar md:py-2 md:pr-2 md:pl-[5.25rem]">
        <Sidebar />
        <div className="flex min-h-dvh min-w-0 flex-col bg-background md:min-h-[calc(100dvh-1rem)] md:rounded-xl">
          <Header />
          <main className="min-w-0 flex-1 space-y-4 p-4 md:p-5">
            {children}
            <p className="text-xs text-muted-foreground">Sample data. Changes stay until the page is reloaded.</p>
          </main>
        </div>
      </div>
      <Toaster richColors position="top-right" />
    </TooltipProvider>
  )
}
