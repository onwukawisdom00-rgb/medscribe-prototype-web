# MedScribe AI prototype: website

The phone website for the MedScribe AI pitch demo: sign in, pick a patient, record a ward round, review the
SOAP note, approve it. The backend is in `medscribe-prototype-api`. **Fake patient data only. A demo, not the product.**

## What is in it

- Sign up and sign in. Each doctor sees only their own patients.
- Patient list with search, add patient, visit history.
- Record a ward round (microphone), or use the phone's own recorder, or type what was said.
- **Recordings are saved on the phone first (IndexedDB)** and shown as "Waiting to upload". They upload by
  themselves when the internet is back, and are only removed from the phone after the server has confirmed them.
  A failed call shows a message and a Retry button and never loses the recording.
- Review screen: what was heard, Pidgin turned into clinical English, an editable SOAP note ("Not stated" for
  anything that was not said), approve and save to the patient's history.
- An editable Pidgin glossary.
- **Sample mode** (a switch at the top): a clearly labelled backup that uses made-up ward rounds, for when there is
  no internet or no Groq key.

## Run it for a phone (one address, easiest)

You need Node.js 22.13 or newer. Do the backend README first (`medscribe-prototype-api`), then:

1. In this folder:

```powershell
npm install
```

2. Build the website:

```powershell
npm run build
```

3. In the **backend** folder, open `.env` and set this line (the website is built into the `dist` folder next door):

```
WEB_DIST=../medscribe-prototype-web/dist
```

4. In the backend folder, start it:

```powershell
npm start
```

   Success: it prints "Open on a phone on the same Wi-Fi: http://192.168.x.x:3001". Type that address in the phone's
   browser. The phone and the laptop must be on the same Wi-Fi (a phone hotspot works too). If Windows asks about
   the firewall, allow **Private networks**.

## Run it for development (two windows)

```powershell
npm run dev
```

It opens on port 5173 and passes `/api` calls to the backend on port 3001, which must be running.

## The microphone on a phone

Browsers only allow the microphone on secure (https) pages, and `http://192.168...` is not one. Options:

- **Android Chrome:** open `chrome://flags/#unsafely-treat-insecure-origin-as-secure`, add the address
  (for example `http://192.168.1.20:3001`), set it to **Enabled**, and relaunch Chrome. Then the microphone works.
- **Any phone:** use "Record with your phone's own recorder" on the Record screen, or type the round, or use sample mode.
- On the laptop itself (`http://localhost:...`) the microphone just works.

## Offline

Open the website while you still have internet, then record. If the connection drops, the recording is saved on the
phone and uploads later. The list of patients is remembered from the last time. (The page itself must already be
loaded: this prototype has no offline app install.)

### Recordings from the phone's own recorder

Phone recorders save in many formats (m4a, aac, ogg, amr...) and the AI accepts only a few. The page converts any
recording the browser can play into a plain 16 kHz mono WAV on the phone before uploading (`src/wav.ts`). If the browser
cannot read the file it says so and offers typing instead. The built-in microphone button does not need this.

## What was tested

In a phone-sized Chrome (automated), with a fake microphone and a **pretend Groq**: sign up and sign in (and a wrong
password), a second doctor seeing none of the first doctor's patients, search, add patient, record, the note with
"Not stated" for empty sections, edit and approve, history, recording while offline then uploading by itself when the
connection came back, a failed server call keeping the recording with a working Retry, sample mode, and the glossary
(add, edit, remove).

**Not tested:** the real Groq service (needs your key), a real phone, the microphone over plain `http://` on a phone
(see above), and iPhones.

## Not built on purpose

Email verification, password reset, payments, a hosted version, an installable app. This is a prototype.
