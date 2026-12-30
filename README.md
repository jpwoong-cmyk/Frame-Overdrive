# Frame Overdrive

The STEEL-02 garage lets you mix Steel, Racing and Cobalt armour on a shared black frame. Choose a full set or change each of the 13 slots independently. Pick **Bare** to remove a part.

Open the root `index.html` in a modern WebGL 2 browser. The built file includes the model and renderer and works offline. Your current selection is stored locally when browser storage is available.

## Controls

- Drag to rotate. Use the wheel or pinch to zoom.
- Shift-drag or use two fingers to pan.
- Select a part name to inspect it. Left and right follow the robot.
- Press Home or 0 to reset the view.
- Undo restores up to 50 changes in the current session.

## Rebuild

Run these commands from the repository root with Node.js installed.

```sh
cd src
npm install
npm run build
```

The build combines the template, styles, JavaScript and compressed meshes in `src/` into the root `index.html`. Three.js is distributed under the [MIT license](src/THREE-LICENSE.txt).

## Model assets

`src/steel.gz` contains the black frame and original Steel set. `src/extra.gz` contains Racing and Cobalt. The optional Blender exporter in `src/export.py` regenerates both files from the separately maintained Blender project.

## Firing range

Select **Firing range** from the garage. The range uses the equipped armour and a separate, locally saved loadout. A stationary practice target is eight metres ahead. The robot aims automatically. Hits count each pellet or laser tick that connects. Damage accumulates until reset or exit.

| Mount | Options |
| --- | --- |
| 1 · Head | Shotgun, plasma gun, machine gun |
| 2–3 · Side head and 6–7 · Forearms | Laser, shotgun, plasma gun, machine gun |
| 4–5 · Shoulders | Rocket, railgun |
| 8 · Chest | Plasma, burst impact |
| Forelegs | Speed (+30%), recoil reduction (−35%), jump height (+40%) per leg |

Use the mount buttons or number keys to select a weapon. Hold **Fire** (Space) to repeat, or press **0** to select all and then hold Fire. The full volley button fires once and selects all. Each mount has its own cooldown. Hold **Boost** (W) to move up to 5.2 m forward, release to return, and tap **Jump** (J) to lift off. Get close before using Burst Impact, which has a 4.4 m radius. On touchscreens use separate fingers to boost and fire. Escape returns to the garage.

The range previews movement with thrusters on the rigid garage model. It does not implement walking, enemy AI, or a full battle. Edit weapon parameters and anchors in `src/arsenal.js`. Run `node --test arsenal.test.mjs` in `src` with Node 22.12+ after installing dependencies.
