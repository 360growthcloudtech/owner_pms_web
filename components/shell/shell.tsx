"use client"

import { useEffect } from "react"
import { Loader2 } from "lucide-react"
import { SignIn } from "@/components/auth/sign-in"
import { Header } from "@/components/shell/header"
import { Sidebar } from "@/components/shell/sidebar"
import { Button } from "@/components/ui/button"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { useLogin, watchWork } from "@/lib/session"
import { clearPlatform, loadPlatform, usePlatform } from "@/lib/store"

function Panel({ children }: { children: React.ReactNode }) {
  const { ready, problem } = usePlatform()
  useEffect(() => watchWork(), [])
  useEffect(() => {
    void loadPlatform()
    return clearPlatform
  }, [])
  return (
    <div className="min-h-dvh bg-sidebar md:py-2 md:pr-2 md:pl-[5.25rem]">
      <Sidebar />
      <div className="flex min-h-dvh min-w-0 flex-col bg-background md:min-h-[calc(100dvh-1rem)] md:rounded-xl">
        <Header />
        <main className="min-w-0 flex-1 space-y-4 p-4 md:p-5">
          {ready ? (
            children
          ) : problem ? (
            <div role="alert" className="space-y-3 py-16 text-center text-sm">
              <p>{problem}</p>
              <Button variant="outline" onClick={() => void loadPlatform()}>
                Try again
              </Button>
            </div>
          ) : (
            <p role="status" className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden /> Loading clinics
            </p>
          )}
        </main>
      </div>
    </div>
  )
}

/** Every address of the panel asks for the login first and then shows its page. */
export function Shell({ children }: { children: React.ReactNode }) {
  const login = useLogin()
  return (
    <TooltipProvider delayDuration={200}>
      {login ? <Panel key={login.id}>{children}</Panel> : login === null ? <SignIn /> : <div className="min-h-dvh bg-sidebar" />}
      <Toaster richColors position="top-right" />
    </TooltipProvider>
  )
}
