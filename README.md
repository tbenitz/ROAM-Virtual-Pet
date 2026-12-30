# ROAM

A virtual pet that can walk from one screen to another. Start with Maple, a red panda in a mountain cabin. Your companion moves, rests and interacts with its surroundings on its own. Travel starts in Manual mode.

## Open the game

The repository root contains the complete static app. In GitHub Pages, select **Deploy from a branch**, **main**, and **/ (root)**. Once published, open [ROAM](https://tbenitz.github.io/ROAM-Virtual-Pet/) in a browser with WebGL 2 and hardware acceleration. Phone, Chromebook and TV browsers can use the same URL.

No build or sign-in is required to play. Chrome can install the web app. Once the game assets are cached, the local world works offline. Keep the original browser profile and site data to keep your saves.

## First things to try

| Control | What it does |
| --- | --- |
| Tap Maple | Pet or wake your companion. Tap the floor to send it there. |
| Name card | See 12 wellbeing meters, customize the name, species, fur and accessories, or choose permanent adult mode. Switching species keeps the same progress. |
| Feed | Pick a meal, a treat or water. Tap the bowl for quick feeding. |
| Play | Try fetch, bubbles, agility, fishing, the puzzle box or a travel hunt. Practice tricks and earn XP for accessories. |
| Play → Chain reaction | Watch the ball hit the block stack, trigger the toy car and turn on the sprinkler. Try this in a clear play area. |
| Habitat name | Choose a setting or create another room with its own objects, weather and lighting. |
| Build | Place an object, drag it across the floor, then adjust its size, color and rotation. Press Save layout to keep it. A photo frame can use an image from this device. |
| Devices | Name the screen, pair it, arrange its position and choose a travel mode. |
| More | Whistle, bathe, play music, switch lights, send a gift, review memories or start voice control. |
| Camera | Save a picture to this browser’s album or download it. |
| Fullscreen or F | Enter TV mode. Tap or press any key to return. |

Drag the background to orbit and scroll to zoom. Double-tap to reset. Swipe the ball to throw it. Arrow keys and Enter navigate the controls. Settings offers Auto, Eco and High graphics. Try Eco for lower battery use. Sound starts muted. Voice commands require microphone permission and may use the browser’s online speech service.

## Move one pet between screens

Open **Devices → Pair a screen** on a device that can stay awake. Scan the private QR code on the other device and confirm the invitation. Alternatively, choose **Devices → Join with a code** there. Keep the host tab open. Tap a destination on the device map or use **Call here**. The old display hides the animal before releasing its permission. An offline guest will wait for the coordinator. Feed and play commands work from either screen. **Play → Swipe to throw** turns the phone into a controller.

The default pairing option relies on PeerJS signaling and a direct WebRTC connection. Two visible windows in the same browser profile can also try the handoff without internet. For an independently hosted coordinator, see [Pairing and server setup](SYNC.md). GitHub Pages alone does not run the optional server.

A world shares the pet, care history, training and travel rules. Each device stores its own room layouts and photos. A browser’s local world is separate from any other world it joins. Joining never merges saves. A new server world starts from a copy of the host’s current progress. Keep pairing codes private. Only trusted participants should be allowed in a world.

## What is simulated

The 15 original animated animals and 21 habitats use stylized Three.js models, procedural textures and lightweight behavior rules. Dynamic objects such as the ball, blocks and boxes use Rapier. Water, fur, fabric, footprints and reactions use visual effects and animation. Some objects and scenery are decorative. Rooms retain their layouts, while temporary effects and active games stay on the current screen. Time away adjusts needs on return. Your pet never dies from neglect. TV mode runs in the foreground browser.

## Development

The bundled game and its local fonts are committed so GitHub Pages can serve them directly. For changes to the source, use Node.js 20 or later in the repository root.

```sh
npm ci
npm test
npm run build
```

Commit the updated app.js and sw.js with any source changes. Use a static HTTP server on localhost to test service workers. The optional coordinator has a separate package in server/. Its persistent data must stay outside the served directory.

See [third-party notices](THIRD-PARTY.txt) and the included font licenses.
