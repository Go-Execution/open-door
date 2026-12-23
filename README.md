# The Open Door Re-entry and Workforce Academy

A responsive, single-page React and TypeScript site for transitional housing, workforce programs, referrals, and community support.

## Run locally

```sh
npm ci
npm run dev
npm run build
```

Publish the contents of `dist` at the root of the public site. Copy `.env.example` to `.env.local` and set `VITE_PUBLIC_SITE_URL` to the production origin before building. This sets the canonical URL and absolute Open Graph image URL.

## Activate inquiries and volunteer applications

1. Link the Supabase CLI to the Academy's project, then apply the migration with `supabase db push`.
2. Set `PUBLIC_SITE_URL` to the production site URL and `ABUSE_HASH_SECRET` to a random secret of at least 32 characters in the Edge Function environment. If needed, set `ALLOWED_ORIGINS` to a comma-separated list of approved preview origins. Supabase supplies `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in the function runtime.
3. Deploy `open-door` with `supabase functions deploy open-door`. The function accepts public form requests, checks input, and enforces hourly rate limits. The database grants inquiry access only to privileged roles.
4. Set `VITE_SUPABASE_URL` to the project URL and rebuild the frontend. Submit a test inquiry and volunteer application from the deployed site and verify both records in `open_door_inquiries`.

The site offers direct phone and email contact while online submissions are unavailable. It confirms a submission after the backend acknowledges a stored record. Follow [Supabase's production deployment guide](https://supabase.com/docs/guides/functions/deploy) and [Edge Function secrets guide](https://supabase.com/docs/guides/functions/secrets).

For additional spam protection, configure a managed Turnstile widget for the public hostname. Set `TURNSTILE_SECRET_KEY` in Supabase and the corresponding `VITE_TURNSTILE_SITE_KEY` at build time. The form already uses a honeypot and database-backed request limits. See [Cloudflare's server verification documentation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/).

To notify Hueyjones108@gmail.com, verify a sender in Resend and set `RESEND_API_KEY` and `NOTIFICATION_FROM` in Supabase. Notifications contain a record reference for dashboard follow-up. The submission stays stored if delivery fails, and `notification_status` records its delivery state.

## Activate Stripe Checkout

Set `STRIPE_SECRET_KEY` on the Edge Function and use a Stripe test key first. Set `VITE_STRIPE_CHECKOUT_ENABLED=true` and rebuild the site. Test a one-time donation, a monthly donation, a custom amount, and a canceled checkout before switching to a live key. Checkout handles USD amounts from $1 to $100,000. Payment receipts and records are managed through Stripe. See [Stripe Checkout Session configuration](https://docs.stripe.com/api/checkout/sessions/create).

The donation dialog offers an email contact while Stripe is unconfigured. The application collects donor preferences and redirects to Stripe’s hosted payment form.

## Leadership and photography

Edit `src/content.ts` to add the approved photograph, position, and biography for Rev. Huey Jones, Jr. Add named profiles to the Board of Directors and Leadership Council Committee arrays as the Academy supplies details.

The WebP images in `public/images` were created with the built-in image generation tool as illustrative scenes. The mobile hero is a smaller export of the same image. The featured leadership placeholder is an original doorway illustration.

### Image prompts

- `public/images/hero.webp` — Wide cinematic 3:2 photograph for an editorial nonprofit homepage. View from the dark interior of an old but welcoming American brick building. One adult Black man in his late thirties with a close haircut and a dark olive work jacket stands in three-quarter back profile at an open wooden doorway, looking quietly toward warm late-afternoon sunshine, soft trees and neighborhood beyond. Door, subject and window of light occupy right half, subject centered at x=67%; far left 45% mostly quiet dim textured plaster wall and soft shadows, suitable for white title overlay. Architectural framing, tangible film grain, understated 35mm documentary composition, olive shadows and muted honey sunlight, deeply human and dignified. No prison association, signage, words, borders or text. Full bleed.
- `public/images/mission.webp` — Landscape documentary 35mm photograph of two adult men talking across a small wooden table in a welcoming Midwestern community center. Older African American mentor near left in a dark olive overshirt, younger adult Black man near right in a light tan work shirt, relaxed hands and candid engaged expressions captured mid-conversation. Large side window in aged brick room, soft warm daylight, forest green accents, natural skin and subtle film grain. Editorial nonprofit photography, authentic everyday details, muted golden browns with olive shadows. Frame both from medium distance, no text or signage.
- `public/images/housing.webp` — Landscape editorial 35mm photograph of a welcoming, tidy residential living room in a modest Midwestern brick house, linen sofa, dark green blanket, wood furniture, a houseplant, side window and natural amber daylight. A set of ordinary keys on a side table, gently lived-in detail, clean and inviting. Tangible film grain, warm olive shadows, muted cream and amber palette. Documentary nonprofit photography, naturally composed, no people, text or logos.
- `public/images/training.webp` — Landscape editorial documentary photograph of two adult men in a modest skilled-trades training workshop. Black adult learner in an olive work shirt focusing on measuring a timber board on the bench with a folding ruler while another older adult instructor in a canvas work apron guides him. Eye-level medium-wide shot with afternoon window light, dusty wood textures, muted olive and honey color grade, subtle 35mm grain, genuine expressions and grounded composition. No text, marks or logos.
- `public/images/workforce.webp` — Landscape editorial documentary photograph of an adult Black man and a Latino adult coach in a community employment training room looking together at a laptop and an unmarked page on a wooden table. Quiet candid frame, warm window light, modest real environment, muted cream, denim and olive colors with subtle 35mm grain. Hands relaxed and natural. No visible screens, words or logos.
- `public/images/life-skills.webp` — Landscape editorial documentary photograph of an adult man in a dark forest overshirt seated at a kitchen table writing in a notebook beside a mug, with another person's shoulder visible in soft focus. Real modest residential space, natural late afternoon side light, understated warm cream and olive color grade, 35mm film grain. Natural candid composition, no legible text or logos.
- `public/images/story.webp` — Very wide cinematic landscape documentary 35mm photograph for a full-width website image break, an adult Black skilled tradesman in a charcoal work shirt and protective glasses working confidently at a woodworking bench in a brick workshop with honey afternoon light, subject on right side and warm dark workshop details across the frame. Quiet dignity, warm realistic skin and shadows, desaturated olive and amber tones, no logos, text, sparks or staged poses.
- `public/images/community.webp` — Landscape 35mm documentary photo of three diverse adult community members in a warmly lit neighborhood nonprofit space, a Black man and two adult volunteers of different backgrounds carrying plain boxes of supplies next to a table, engaged and relaxed, candid expressions, natural side light, understated warm olive and ochre palette, soft film grain, medium-wide editorial framing. No labels, signs, text or logos.
