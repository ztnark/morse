# Morse Command

A peer-to-peer Morse code communication app. Two users connect via WebRTC (PeerJS) and send real-time Morse signals to each other by pressing and holding a button.

## Features

- **P2P Connection** — Auto-pairs two users via PeerJS (morse-1 / morse-2). No server needed beyond the PeerJS signaling broker.
- **Send Chart** — Reference grid showing dit/dah patterns for A–Z.
- **Receive Grid** — Interactive binary tree that lights up the path as incoming dits and dahs are decoded in real time.
- **Audio Feedback** — 600 Hz sine tone plays on transmit and receive. Mute toggle included.
- **Log Buffer** — Scratchpad for jotting down decoded messages.

## How It Works

Press and hold the **SIGNAL** button to transmit:
- **Short press** (< 200 ms) = dit
- **Long press** (>= 200 ms) = dah

The receive tree highlights the path through the Morse binary tree as signals come in, resetting after 1.5 s of inactivity.

## Getting Started

```bash
npm install
npm run dev
```

Open the app in two browser tabs or on two devices. The first tab becomes `morse-1`, the second auto-connects as `morse-2`.

## Tech Stack

- React 18
- Vite
- Tailwind CSS
- PeerJS (WebRTC)
