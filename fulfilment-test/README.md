# Private staging only

Run node test.mjs on Node 24. External requests are mocked. Deploy this folder as a separate Cloudflare Worker with npx wrangler deploy. Never deploy secrets to GitHub Pages.

Use Cloudflare encrypted secrets for ADMIN_TOKEN (random bearer token), STRIPE_KEY (Stripe sandbox sk_test_), ZELA_KEY (zp_test_), ARTWORK (JSON string mapping each approved SKU to its test file ID, e.g. {"isle-of-skye_a2":"file_REPLACE"}), and SIGNING_SECRET (whsec_ from the Stripe sandbox endpoint). Register POST /stripe for checkout.session.completed and checkout.session.async_payment_succeeded. Verify satin-270 against Zela /products and upload approved test files before enabling. Never use the site thumbnails.

From a private admin client POST JSON {"map":"isle-of-skye","size":"a2"} to /checkout with Authorization Bearer ADMIN_TOKEN. Open the returned Stripe URL and use synthetic UK shipping details and a test card. Check Stripe delivery and the matching external_id in Zela test orders. Repeat for A1. Replaying the event should return the same order. A 422 requires manual review, a 502 requires checking the Zela order before retry. Monitor status in Zela after processing. No automated dispatch emails or production mode.

One unframed satin map per session, £34.99 A2 or £49.99 A1 including tracked UK shipping. Existing public checkout is separate and must not be used for this test. Never embed the admin token in the frontend.
