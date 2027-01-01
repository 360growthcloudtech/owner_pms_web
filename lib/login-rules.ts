// The same rules as "Login" in the appsettings.json of the backend, which has the last word.
// Here they only help the person before anything is sent.

export const CODE_LENGTH = 6
export const MIN_PASSWORD = 10
/** After this time without work the login ends. */
export const IDLE_MINUTES = 30

export const isEmail = (text: string) => /^\S+@\S+\.\S+$/.test(text.trim())
