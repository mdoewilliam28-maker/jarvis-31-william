# JARVIS 3.1 — William Mdoe Edition

A lightweight, mobile-friendly personal assistant dashboard.

## Included
- Responsive dark dashboard and animated visual core
- Basic local chat commands (greeting, time, date, local note capture)
- Browser speech recognition where supported and explicitly activated
- Browser speech synthesis is not yet wired to responses
- Notes stored locally in this browser
- Basic installable PWA shell and service-worker caching

## Important limitations
This is a starter web app, not a native Android APK or Windows executable. It does not yet include an online AI model, cloud account, cross-device sync, always-on wake phrase, or cloned voice. Voice recognition depends on browser support and may send audio to the browser provider. Do not enter passwords, private keys, or sensitive information.

## Deploy
Import this repository into Vercel as a static site. Leave the build command blank and use `.` as the output directory. Vercel will provide a hosted URL. Enable HTTPS (provided by Vercel) before installing the PWA.

## Local development
Open `index.html` through a local static web server. Some browser features are unavailable when opened as a local file.
