# PMS platform admin

The panel of our company above all clinics: clinics, their super admins and branches, modules, subscription plans, payments, load and support.
The sign-in is connected to the backend (`pms_server`). So are plans and clinics, with their branches, modules and subscription. People are still sample data. Payments, support tickets and the load have no API yet, so these pages are empty.

```bash
npm install
npm run dev        # http://localhost:3001
```

Set the address of the backend in `.env.local` (see `.env.example`) and start the backend. Its README says how to add the first person of our team. Sign in with email and password. A new password for the owner is set with the same command. When the backend has `Login:OurTeam:CodeByEmail` on, the panel also asks for a code by email.

It runs on port 3001, so the clinic portal can stay open on 3000.

## Who does what

| Person | Works in | Does |
| --- | --- | --- |
| Administrator (our company) | This panel | Adds clinics with their zone, super admin and first branch, and more branches; subscription plans and their modules, payments, load |
| Support (our company) | This panel | Answers tickets |
| Super admin of a clinic | Clinic portal, `PMS_web` | Adds branches, users and staff, and sets what users can see and do under User management |

## Where things are

```
lib/data.ts        types, fixed lists, and the sample people
lib/store.ts       every change (addClinic, setModule, markPaid ...); each function becomes one API call
lib/load.ts        the load of the modules; empty until the backend measures it
lib/api            the client of the backend, made from the Swagger of the backend
lib/session.ts     who has signed in; the login itself is a cookie that no script can read
components/auth    the sign-in
components/shell   the menu and the top bar, like the clinic portal
lib/nav.ts         the menu items
components/pages   one file for each page
components/kit.tsx shared pieces in the look of the clinic portal
components/ui      copied from the clinic portal
```

Patients, prescriptions and clinic bills are never shown here. Do not add them.

## Talking to the backend

`lib/api/admin` has the types and functions of the admin APIs, made by OpenAPI Generator from the Swagger of the backend. Never edit it by hand.

```bash
cp .env.example .env.local   # once: the address of the backend
npm run api                  # after an API has changed; the backend must be running with Swagger on
npm run api -- --saved       # the same from the saved lib/api/admin.swagger.json, without a backend
npm run api:check            # for CI: fails when the client does not match the saved Swagger
```

Making it needs Java 11 or newer; running the panel does not. The version of the generator is in `openapitools.json`.
Commit `lib/api` with the change that needed it, so the difference in the APIs can be read.

Always call through `lib/api/client.ts`. It adds the address, sends the login cookie, and turns every mistake into an `ApiError`:

```ts
import { api, ApiError } from "@/lib/api/client"

try {
  await api.login.changePassword({ changePasswordRequest: { password, newPassword } })
} catch (e) {
  if (e instanceof ApiError) show(e.message) // e.code is for decisions, e.fields for the fields of a form
}
```

Check with `npm run lint` and `npm run build`.
