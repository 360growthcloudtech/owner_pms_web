import { ClinicsApi, Configuration, LoginApi, type Middleware, PlansApi, type Problem } from "./admin"

// The one place that talks to the backend. The folder admin/ is generated: never edit it, run "npm run api".

/** A mistake that the backend explains. The message can be shown as it is. */
export class ApiError extends Error {
  readonly status: number
  /** Fixed name, such as "wrong_code". Decide by this, never by the message. */
  readonly code: string
  /** The messages for each field of a form. */
  readonly fields: Record<string, string[]>

  constructor(problem: Partial<Problem>) {
    super(problem.title ?? "Something went wrong. Please try again")
    this.name = "ApiError"
    this.status = problem.status ?? 0
    this.code = problem.code ?? "failed"
    this.fields = problem.errors ?? {}
  }
}

let onSignedOut: (why: string) => void = () => {}
/** What the panel does when the login has ended, for example after 30 minutes without work. */
export const onAccessLost = (signedOut: (why: string) => void) => (onSignedOut = signedOut)

const problems: Middleware = {
  async post({ response }) {
    if (response.ok) return
    const problem: Partial<Problem> = await response.json().catch(() => ({}))
    // A wrong password is 401 too, but it ends no login.
    if (response.status === 401 && problem.code !== "wrong_login") onSignedOut(problem.code === "sign_in" || !problem.title ? "Your login has ended. Please sign in again" : problem.title)
    throw new ApiError({ ...problem, status: response.status })
  },
  async onError() {
    throw new ApiError({ code: "no_connection", title: "No connection to the server. Check the internet and try again" })
  },
}

const configuration = new Configuration({
  get basePath() {
    const server = process.env.NEXT_PUBLIC_API_URL
    if (!server) throw new Error("Set NEXT_PUBLIC_API_URL in .env.local, see .env.example")
    return server.replace(/\/+$/, "")
  },
  // The login is a cookie that the backend sets and no script can read. The browser sends it only when asked to.
  credentials: "include",
  middleware: [problems],
})

/** For example: await api.login.signIn({ signInRequest: { email, password } }) */
export const api = { login: new LoginApi(configuration), plans: new PlansApi(configuration), clinics: new ClinicsApi(configuration) }
