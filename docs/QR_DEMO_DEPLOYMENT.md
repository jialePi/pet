# QR demo

Use the [live EcoPaw site](https://pet-food-waste.jialepi-apps.workers.dev/) for a quick walkthrough. Visitors can try **Mock receipt** and local daily plans without entering an AI key. The [production Worker](development/DEPLOYMENT.md) also supports optional remote requests.

## Share a link

1. Open the HTTPS homepage without query parameters or fragments.
2. Select **Show QR** in the top bar. The browser encodes the page URL locally. Check the displayed address before sharing it.
3. Scan it from another phone. A `localhost` or `127.0.0.1` link points to the phone itself. Use a public HTTPS address for a roomful of devices.

## Build a separate static demo

Choose this option when the demo must use mock recognition and local planning even if someone changes their AI settings. From the repository root, use Node.js 24 and npm. The following build command uses POSIX shell syntax.

```sh
npm ci
VITE_ENABLE_REMOTE_AI=false npm run build
npm run preview
```

In PowerShell, set `$env:VITE_ENABLE_REMOTE_AI = "false"` before running `npm run build`. Serve only `dist/` at the root of an HTTPS origin. Apply the response headers from [public/_headers](../public/_headers) if your host does not recognize that file. This build needs no API server. The Cloudflare build also writes to `dist/`, so publish the static files before switching modes.

## Check the walkthrough

- Open **Check shopping list**. Enter `spinach`, `2 bags rice` and `ice cream` on separate lines, then select **Check list** and review any duplicate warnings.
- Select **Mock receipt**, edit a candidate and confirm the batch. In a static build, image selection also produces mock candidates and makes no recognition request.
- Create a daily plan. Use or freeze an item and check that its completed or frozen task disappears. Reload to confirm the pantry was saved.

## Sharing a device

Inventory, actions, purchase decisions and pet state belong to the browser profile and origin. Tabs on the same origin can share saved pantry data. The demo date and recipe progress are temporary. Use a fresh private browsing session for each visitor and close all private windows between sessions.

**Reload demo pantry** replaces the pantry with sample data. **Clear local data** removes pantry data. Neither control is a substitute for **Clear key** in AI settings. Use sample data throughout the walkthrough.
