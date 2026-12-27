# Public and authentication app blocks

## Landing page blocks
- Brand header and primary sign-in/register action.
- Product explanation focused on subject → topic → theory → PYQs.
- Academic scope statement (MAKAUT engineering pilot; never imply unsupported coverage).
- Feature explanation and transparent limitations.
- Footer links to privacy and terms.

## Authentication blocks
- Registration form: name (only if needed), email, password and accepted terms/privacy version.
- Email verification notice and resend control with rate limiting.
- Login form and generic error message that avoids account enumeration.
- Password reset request and reset form if included in the selected auth lifecycle.
- Session-expired notice and re-authentication flow.

## Validation and security
- Server-side validation is authoritative.
- Do not reveal whether an email exists through unauthenticated error text.
- Rate-limit login, verification resend and password reset.
- Never store tokens in localStorage when secure HTTP-only cookies are the selected strategy.
- Provide accessible labels, autocomplete attributes, password visibility toggle and keyboard navigation.
