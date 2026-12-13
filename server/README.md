# Server setup

The student enrollment form loads its Department and Course options from MongoDB. The catalog seeder and API both use the connection settings in `server/.env`. Start MongoDB, then run this from the `server` directory to add the starter catalog:

```sh
npm run seed:catalog
```

The command is safe to rerun: it adds missing starter records and updates matching starter courses. Start the API afterward with `npm run dev`.

## Student portal

New students receive a short enrollment ID such as `stud-2026-01` and can sign in with their enrollment ID and the default password `123` to open the student dashboard. Students can change their password from the dashboard. Existing student records without a password can also use the default password `123`.

Forgot-password recovery emails a short-lived verification code to the email address on the student record. Configure SMTP in the server environment before using recovery; add the settings shown in `.env.example` to the server's `.env` file. Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, and `SMTP_FROM`; set `SMTP_USER` and `SMTP_PASS` together if authentication is required. Never commit the `.env` file or share its secrets.
