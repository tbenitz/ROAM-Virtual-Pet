# One pet across multiple screens

## Try it on a Chromebook

1. Open ROAM in Chrome. Give the screen a name in **Devices**.
2. Open the same page in a second window of the same Chrome profile. Tile the windows side by side so both are visible. They automatically share the same pet through BroadcastChannel and Web Locks.
3. Press **Call here** on the window without the pet. The old display plays the exit animation, hides the animal and releases its lease. The new display then plays the arrival.
4. Feed the pet or throw a ball on either screen. The command runs where the pet lives. Set the positions of the screens to control which way the animal runs.

The same-browser preview works offline once the app is cached. For different room layouts on separate screens, use separate devices or browser profiles. Windows in one profile use the same local settings store.

## Connect a phone, computer or television

* On a screen that can stay open and awake, open **Devices** and start pairing. Keep this host running. A phone may suspend an app in the background.
* On another screen, scan the QR code or open the same ROAM site and join with the 20-character code. Dashes, spaces and case are ignored. Anyone with the invitation can control the pet. Only invite trusted people.
* Use **Call here** on the destination or send the pet from the device list. Only available displays can receive it. A hidden tab releases its display. If a screen loses contact, allow time for its lease to expire.
* For a continuous display, enter TV mode in a compatible browser. Keep the browser in the foreground.

The default cross-device option uses WebRTC. PeerJS's public signaling service helps screens find each other. The signaling service sees connection metadata, including a partial room identifier. Browsers may use a network relay. The host holds the pet's save in IndexedDB. Guests try to reconnect on reload. If the host goes offline, a guest hides the animal until the host returns. To keep the pet available with no browser host, use the optional server below.

If pairing stalls, keep both browsers open, check the code and confirm the host has internet access. Networks that block WebRTC or external signaling may need the WebSocket option.

## Optional persistent WebSocket server

GitHub Pages serves the frontend. Run this small Node.js service on a separate trusted computer or server only if you want independent availability. It needs the repository's `server/` directory and `src/coord.mjs` in their original relative locations.

From the repository root, with Node.js 20 or later installed, run

```sh
cd server
npm ci --omit=dev
npm test
npm start
```

The default address is `127.0.0.1:8787`. For a test on the same computer, serve the frontend on localhost and enter `ws://127.0.0.1:8787` as the coordinator URL. Choose Devices → Use a shared server on the first screen to create a room. Join that room with the same URL and the resulting code from another browser profile.

### Use with the hosted site

1. Use a **single running instance** with a persistent writable data volume. Multiple independent instances could both grant a display lease. Keep the data directory outside any web root and back it up privately.
2. Provide a TLS reverse proxy with WebSocket upgrade support. Route a dedicated hostname to the service and use its `wss://` URL in ROAM. If the proxy runs on another machine or the platform requires a public bind, set `HOST=0.0.0.0` and restrict access appropriately.
3. Set `ORIGINS=https://tbenitz.github.io` for the GitHub Pages build. Multiple allowed origins can be separated by commas. The origin omits the repository path. For a private deployment, also limit access to trusted users through your network or proxy. The code is a bearer invitation and the service has no user accounts or account recovery.
4. Set `DATA_DIR` to the mounted private directory. The default is `./worlds` relative to the process working directory. Optional settings include `PORT` and `MAX_ROOMS`, which default to 8787 and 100.
5. In **Devices → Use a shared server**, enter the server URL and choose **Create server world**. Keep the issued code private. Use the same server and code on each additional screen. The server stores the shared pet as JSON. Rooms start with a copy of the current pet. Leaving a remote room returns to the local world and keeps the server copy available to the other paired screens.

For example, with a local reverse proxy and the frontend on GitHub Pages, start the service from the server directory with

```sh
ORIGINS=https://tbenitz.github.io DATA_DIR=/var/lib/roam HOST=127.0.0.1 PORT=8787 npm start
```

## How handoffs work

Each screen sends a heartbeat about every 0.6 seconds. Only the authorized screen receives a display lease. Its local deadline is 2.6 seconds after sending the heartbeat, so a delayed response cannot extend its lifetime. The coordinator reserves the lease for 4.3 seconds after receiving a heartbeat. An explicit release can hand control over sooner. A restart waits out previous leases before allowing another display.

The first eligible transfer wins. During the walk, the coordinator queues interactions for up to 12 seconds. Each command has an ID. Repeated IDs are ignored within a rolling window of 2,048 commands, and only the current lease holder can save the pet. Commands are transient. A crash or network interruption can lose the newest unsaved animation or interaction. Room layouts, screen names and local display choices stay on their respective devices.
