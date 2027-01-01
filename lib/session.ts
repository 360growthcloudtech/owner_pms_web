"use client"

import { useSyncExternalStore } from "react"
import { api, onAccessLost } from "@/lib/api/client"
import type { TeamProfile } from "@/lib/api/admin"
import { IDLE_MINUTES } from "@/lib/login-rules"

// Who has signed in on this browser, shared by all its tabs. The login itself is a cookie that only the backend
// reads. What is kept here only decides what to show; the backend checks every request again.
const LOGIN = "pms-admin-login"
const USED = "pms-admin-last-used"
/** How often the backend hears that somebody is working. Without it, it would end the login. */
const TELL_EVERY = 60_000
const WORK = ["pointerdown", "keydown", "wheel", "touchstart"] as const

const listeners = new Set<() => void>()
const tell = () => listeners.forEach((notify) => notify())
function subscribe(notify: () => void) {
  listeners.add(notify)
  // Signing in or out in another tab.
  window.addEventListener("storage", notify)
  return () => {
    listeners.delete(notify)
    window.removeEventListener("storage", notify)
  }
}

let text = ""
let login: TeamProfile | null = null
export function currentLogin() {
  const now = localStorage.getItem(LOGIN) ?? ""
  if (now !== text) {
    text = now
    login = now ? JSON.parse(now) : null
  }
  return login
}
/** Undefined on the web server, which cannot know who that is. Null when nobody has signed in. */
export const useLogin = () => useSyncExternalStore<TeamProfile | null | undefined>(subscribe, currentLogin, () => undefined)

let notice = ""
/** Why the person has to sign in again. */
export const useSignInNotice = () => useSyncExternalStore(subscribe, () => notice, () => "")

/** After the last step of the sign-in. */
export async function openPanel() {
  const me = await api.login.me()
  notice = ""
  toldAt = Date.now()
  noteUse()
  localStorage.setItem(LOGIN, JSON.stringify(me))
  tell()
}

let toldAt = 0
/** Tells the backend that somebody is working, and brings back a changed name or role. */
async function refreshLogin() {
  const before = currentLogin()
  if (!before || Date.now() - toldAt < TELL_EVERY) return
  toldAt = Date.now()
  // A lost login is handled below, and without a connection there is nothing to do now.
  const me = await api.login.me().catch(() => null)
  if (me?.id !== before.id || currentLogin()?.id !== before.id) return
  localStorage.setItem(LOGIN, JSON.stringify(me))
  tell()
}

export function signOut(why = "") {
  void api.login.signOut().catch(() => {})
  forget(why)
}
function forget(why: string) {
  notice = why
  toldAt = 0
  for (const key of [LOGIN, USED]) localStorage.removeItem(key)
  tell()
}
onAccessLost(forget)

const noteUse = () => localStorage.setItem(USED, String(Date.now()))
function endIfUnused() {
  const used = Number(localStorage.getItem(USED))
  if (currentLogin() && used && Date.now() - used > IDLE_MINUTES * 60_000) signOut(`You were signed out after ${IDLE_MINUTES} minutes without work`)
}

/** Ends the login after a time without work. Returns the function that stops watching. */
export function watchWork() {
  let noted = 0
  const onWork = () => {
    // A computer that slept wakes up with a key: that must end the login, not count as work.
    endIfUnused()
    if (!currentLogin() || Date.now() - noted < 5_000) return
    noted = Date.now()
    noteUse()
    void refreshLogin()
  }
  onWork()
  WORK.forEach((e) => window.addEventListener(e, onWork, { capture: true, passive: true }))
  document.addEventListener("visibilitychange", endIfUnused)
  const timer = setInterval(endIfUnused, 10_000)
  return () => {
    WORK.forEach((e) => window.removeEventListener(e, onWork, { capture: true }))
    document.removeEventListener("visibilitychange", endIfUnused)
    clearInterval(timer)
  }
}
