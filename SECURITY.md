# Security Policy

## Reporting a vulnerability
Please **do not open a public issue**. Use GitHub's private vulnerability reporting (Security tab → "Report a vulnerability") for this repository. We aim to acknowledge reports within 7 days.

## Scope notes
- This project generates **synthetic** data only; it must never receive or store real PHI.
- Secrets (e.g. `METRIPORT_API_KEY`) belong in `.env` (gitignored); see `.env.sample`. Never commit keys.
- When self-hosting, put the API behind TLS and authentication; the server has none by default.
