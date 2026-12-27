# PMS platform admin

The panel of our company above all clinics: clinics, their super admins and branches, modules, subscription plans, payments, load and support.
It is a front end only, with dummy data and no backend. There is no sign-in yet.

```bash
npm install
npm run dev        # http://localhost:3001
```

It runs on port 3001, so the clinic portal can stay open on 3000.

## Who does what

| Person | Works in | Does |
| --- | --- | --- |
| Administrator (our company) | This panel | Adds clinics with their zone, super admin and first branch, and more branches; subscription plans and their modules, payments, load |
| Support (our company) | This panel | Answers tickets |
| Super admin of a clinic | Clinic portal, `PMS_web` | Adds branches, users and staff, and sets what users can see and do under User management |

## Where things are

```
lib/data.ts        dummy data and types; the only place to replace with API answers
lib/store.ts       every change (addClinic, setModule, markPaid ...); each function becomes one API call
lib/load.ts        dummy load numbers
components/shell   the menu and the top bar, like the clinic portal
lib/nav.ts         the menu items
components/pages   one file for each page
components/kit.tsx shared pieces in the look of the clinic portal
components/ui      copied from the clinic portal
```

Patients, prescriptions and clinic bills are never shown here. Do not add them.

Check with `npm run lint` and `npm run build`.
