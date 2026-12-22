# Low Tide

Kit’s missing sister calls a waterfront payphone six months after the flood. Get the original broadcast back, outrun Harbor Patrol, and decide which version goes on air. This is a short, original, single-player voxel game with five chapters, two endings, and four lost cassettes to find in Port Azure.

## Play

Open the bundled HTML file in a modern browser with WebGL 2 enabled. It includes the game, fonts, and synthesized sound. No installation or network connection is needed after downloading the file. On a phone, use a browser rather than a file preview.

Walk straight ahead to the yellow phone marker, or press **E** to take the red coupe. Press **E** again at the phone. Open the map for your current objective, nearby cars, and supply stations. If the frame rate is low, open the pause menu and select **Graphics: Performance**.

| Action                                     | Desktop                                      |
| ------------------------------------------ | -------------------------------------------- |
| Walk or drive                              | WASD                                         |
| Look                                       | Mouse after clicking the game, or arrow keys |
| Sprint                                     | Shift                                        |
| Jump or brake                              | Space                                        |
| Interact, enter, exit, or advance dialogue | E                                            |
| Aim / fire                                 | Right / left mouse button, or K / J          |
| Select weapon                              | 1–4, Q, or scroll wheel                      |
| Reload                                     | R                                            |
| Map and pause                              | M, P, or Escape                              |
| Toggle sound                               | V                                            |

On touchscreens, use the left stick to move or drive. Drag on the scene to look. Hold the fire button and drag to track a target. Tap the weapon to switch. The bottom prompt handles interactions.

The Kestrel pistol always has a fallback reload. The Switch fires quickly but loses accuracy in sustained bursts. The Breaker loads one shell at a time, so you can fire mid-reload. Aim with the Longwave for a magnified view. Green crosses sell supplies for $150.

Chapter checkpoints, cash, cassettes, and the ending save in this browser when local storage is available. Moving or renaming a local HTML file can change its storage location. Retry restarts the current chapter. New game erases the saved story after confirmation. You can keep exploring after the ending.

## Build and test

Use Node.js 22 or newer and npm.

```sh
npm ci
npm run dev       # http://localhost:5173, refresh after editing
npm test          # simulation, combat, navigation, and both complete campaign paths
npm run check     # source formatting
npm run build     # self-contained dist/index.html
```

The source entry point is `index.html`. The build inlines the CSS, scripts, and two font files. To distribute the game, copy just `dist/index.html`. The WebGL renderer uses batched voxel faces, a baked city shadow map, and simpler meshes at a distance. Auto mode reduces rendering resolution and switches to lighter shaders as needed. High mode keeps the detailed shading and a capped resolution.

All city, character, vehicle, and weapon models are built procedurally. The bundled Barlow Condensed and Space Grotesk fonts include their SIL Open Font License notices in the generated HTML.
