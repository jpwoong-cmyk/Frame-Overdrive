# Frame Overdrive

The STEEL-02 garage lets you mix Steel, Racing and Cobalt armour on a shared black frame. Choose a full set or change each of the 13 slots independently. Pick **Bare** to remove a part.

Open the root `index.html` in a modern WebGL 2 browser. The built file includes the model and renderer and works offline. Your current selection is stored locally when browser storage is available.

## Controls

- Drag to rotate. Use the wheel or pinch to zoom.
- Shift-drag or use two fingers to pan.
- Select a part name to inspect it. Left and right follow the robot.
- Press Home or 0 to reset the view.
- Undo restores up to 50 changes in the current session.

## Storage

Open **Storage** to fit equipment to the bare frame or over any armour set. The 16 shelf thumbnails use the same 3D models that attach to the robot. The head and chest each have a single mount. The other four locations have independent left and right mounts, for ten mounts total.

| Location | Available equipment |
| --- | --- |
| Head | Mini rocket, Mini guns |
| Side head | Laser, Shotgun, Plasma gun, Machine gun |
| Shoulders | Rocket launcher, Bazooka |
| Forearms | Machine gun, Plasma, Shotgun |
| Chest | Plasma, Burst impact |
| Forelegs | Speed, Recoil damper, Jump |

Choose a location to filter the shelf. Select **Equip**, **L** or **R** to fit an item. Select it again to remove it, or choose another item for that mount to replace it. **Clear gear** empties all mounts. Storage and Armour have separate undo histories and save independently in this browser.

**Test motion** opens a motion preview. Try Run after fitting Speed, Fire after fitting Recoil damper, and Jump after fitting Jump. Each foreleg contributes 12% more sprint speed, 25% less recoil or 30% more jump height in the preview. Two matching upgrades add together. These values are provisional. The firing pose follows the equipped forearm or both forearms if both have equipment.

## Test arena

Choose **Test arena** in the garage to take the current frame, armour and equipment into a third-person simulator. Aim freely at the holographic targets. **Storage** returns directly to the shelf. An unarmed robot can still explore and jump.

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Walk | WASD or arrows | Move the joystick partway |
| Run | Hold Shift while moving | Push the joystick to the outer edge |
| Jump | Space | Jump |
| Aim | Right-drag, or press M to capture the mouse | Drag on open space |
| Fire | Hold the primary mouse button or F | Hold Fire |
| Cycle fitted weapons | Q / E or mouse wheel | Weapon arrows or menu |
| Choose individual mount | 1–8 in menu order | Weapon menu |
| Fire together | Select 0, then fire | Select All weapons, then fire |
| Reset | R | Reset |
| Leave | Garage, or Esc outside mouse capture | Garage |

Mouse capture is optional. Escape releases it. Browser support varies when running inside an embedded viewer. The crosshair shows the aim point. Each shot leaves the fitted mount and follows its own trajectory. Independent reloads keep the different firing rhythms when firing all mounts. Hits count individual contacts, including pellets and laser pulses. Targets stay active for repeat testing.

| Mount | Firing behaviour |
| --- | --- |
| Head | Mini rockets arc in pairs. Mini guns alternate rapid tracers. |
| Side head | Laser sustains a beam. Shotgun fires a tight spread. Plasma gun fires small bolts. Machine gun fires short tracers. |
| Shoulders | Rocket launcher ripples six rockets. Bazooka launches a single heavy shell. |
| Forearms | Machine gun fires rapidly. Plasma fires medium orbs. Shotgun has a wide spread. |
| Chest | Plasma fires a large slow orb. Burst impact sends expanding shock rings. |

Equipped foreleg bonuses apply in the arena. The range tests firing and motion without enemy AI, combat damage or ammo costs. The simulator does not change the garage's separate dry-fire animation.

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

## Motion study

Use the Motion tab to preview idle, walk, sprint, aim, recoil, sprint with recoil and jump. Press B for the skeleton overlay or 1–7 to change clips. Pause and drag the timeline to inspect individual poses. Movement loops in place. Firing is an animation test without projectiles or damage.

Switch to Armour to change parts on the moving robot. Selecting a part name returns the robot to a static pose until you return to Motion.

Run `node validate-range.mjs` from `src/` for movement, loadouts, projectile paths, collisions and per-weapon tests.

The 17-bone motion solver is in `src/kinematics.mjs`. Run `node validate.mjs` from `src/` to check the joint mapping, clip seams, limb lengths sole clearance, equipment meshes and motion effects. Use a recent Node.js version with JSON import attributes, such as Node.js 22.12 or newer. The mesh vertex order must stay aligned with `skeleton.json`.
