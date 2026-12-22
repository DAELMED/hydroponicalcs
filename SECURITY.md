# Security Policy

## Supported version
The latest version on the `main` branch and the live production site are supported.

## Reporting a vulnerability
Please **do not** open a public GitHub issue for security vulnerabilities.

Report privately by contacting DAELMED SARL:
- Website: https://daelmed.ma
- Repository security advisory: https://github.com/DAELMED/hydroponicalcs/security/advisories/new

Include:
- affected page/calculator and version/commit
- reproduction steps or proof of concept
- impact assessment
- any suggested fix

We aim to acknowledge reports within 5 business days.

## Scope notes
- This is a static, client-side application (no backend, no user accounts, no stored personal data).
- Do not publish secrets, customer contracts, or tender documents in issues or pull requests.
- Production security headers (HSTS, frame-ancestors/CSP, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, Cache-Control) must be configured at the hosting layer (see `_headers`).
