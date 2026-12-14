# Leadfeeder geographic policy

The Vercel function reads x-vercel-ip-country only on the production host.
CA and US are eligible for explicit opt-in. All other and unknown countries
are blocked. Responses cannot be cached. No IP is read or logged by this
function. Vercel and Leadfeeder still process IPs for their services.

Automatic tracking is disabled for the current configuration. A hidden BIOS
notice alone does not establish meaningful implied consent for unexpected
company identification. US duties depend on operator applicability, state and
whether the vendor acts as a processor or uses data for its own purposes.
We have not verified the account contract, retention or onward uses.
Do not infer permission from CA/US geography alone.

Sources reviewed for this implementation:
- https://www.priv.gc.ca/en/privacy-topics/privacy-for-businesses/appropriate-handling-of-personal-information/collecting-personal-information-and-consent/consent/gl_omc_201805
- https://help.dealfront.com/en/articles/3769703-frequently-asked-questions-about-the-leadfeeder-tracker
- https://vercel.com/docs/headers/request-headers

The isolated frame still prevents desktop data access. GPC and saved opt-outs
override eligibility. A deployment check must verify the function response
on Vercel because Vite preview does not run serverless functions.
