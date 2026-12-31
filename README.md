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
| Dash | Double-tap W, A, S or D | Aim the joystick and tap Dash |
| Jump | Space | Jump |
| Aim | Move the mouse freely. Esc releases the cursor, M resumes aiming. | Drag on open space |
| Fire | Hold the primary mouse button or F | Hold Fire |
| Toggle rival lock | Q | Tap the Rival 01 health bar |
| Cycle fitted weapons | E for next, Shift+E for previous, or mouse wheel | Weapon arrows or menu |
| Choose individual mount | 1–8 in menu order | Weapon menu |
| Fire together | Select 0, then fire | Select All weapons, then fire |
| Reset | R | Reset |
| Leave | Garage, or Esc outside mouse capture | Garage |

Press Q in **Live duel** or **Stationary** to centre the camera on Rival 01, even when it starts behind you. The cyan crosshair and **Locked** label indicate tracking. W and S move toward and away from the rival. A and D circle it. Double-tap to dash while keeping the lock. Fire manually. Shots keep their normal travel time and can miss. Press Q again to resume free aim from the current view. Reset, knockout and leaving the arena clear the lock. Holographic targets use free aim.

Your frame turns into each step, including sideways and backward inputs. While firing, the upper body tracks the crosshair independently of the legs. Reversing direction triggers a short pivot.

Double-tap the same movement key within 260 ms for a ground dash. It travels up to 4.6 arena units over 220 ms in the direction you chose. You can aim and fire throughout. The first 140 ms block damage. The Dash button lights up during protection and counts down the 1.6-second cooldown from launch. On touch, tapping Dash with the joystick centred boosts forward. Reduced motion hides the neon trails.

Entering the arena with a mouse starts free look. If the browser blocks pointer lock, moving across the canvas still turns the camera. Use Esc to reach the controls, then M or click the playfield to resume. The garage keeps its drag-to-rotate controls. The crosshair shows the aim point. Each shot leaves the fitted mount and follows its own trajectory. Independent reloads keep the different firing rhythms when firing all mounts. Hits count individual contacts, including pellets and laser pulses. Targets stay active for repeat testing.

| Mount | Firing behaviour |
| --- | --- |
| Head | Mini rockets arc in pairs. Mini guns alternate rapid tracers. |
| Side head | Laser sustains a beam. Shotgun fires a tight spread. Plasma gun fires small bolts. Machine gun fires short tracers. |
| Shoulders | Rocket launcher ripples six rockets. Bazooka launches a single heavy shell. |
| Forearms | Machine gun fires rapidly. Plasma fires medium orbs. Shotgun has a wide spread. |
| Chest | Plasma fires a large slow orb. Burst impact sends expanding shock rings. |

Equipped foreleg bonuses apply in the arena. Ammo is unlimited. The garage retains its separate dry-fire animation.

## Rival 01

**Live duel** starts both robots at 1,000 HP. Rival 01 uses the same black frame and skeleton as the player. It turns into each run, brakes to aim and fires in bursts. Its head and eyes follow your movement independently of its legs. Both robots narrow their eyes to fire and flinch when hit. Each burst aims at your position when the attack begins, so moving or jumping can dodge it. An arrow indicates when the rival leaves the camera view.

Rival 01 can dash sideways in response to aimed shots after a 180 ms reaction delay. It also uses boosts to reposition. It shares your range, protection and cooldown. Watch for the red trail and aim at its landing point. Your own trail is cyan.

Gold numbers rise over the rival when you land a hit. Pink numbers show incoming damage. Hits that arrive together share a number, while the report tracks each contact separately. Holograms show the base damage of landed shots.

**Stationary** keeps the rival in place without return fire. Use E and Shift+E to compare mounts. **Damage** pauses the duel to show hits, base damage per contact and actual damage dealt for each fitted weapon. The report also opens at zero HP. Choose **Rematch** for another round with the same gear.

**Targets** restores the original hologram range. Switching modes or pressing Reset starts a fresh test and clears projectiles and damage totals.

| Mount | Test damage per contact |
| --- | --- |
| Head | Mini rocket 42 each, Mini guns 7 |
| Side head | Laser 8 per pulse, Shotgun 11 per pellet, Plasma gun 36, Machine gun 12 |
| Shoulder | Rocket launcher 27 per rocket, Bazooka 158 |
| Forearm | Machine gun 9, Plasma 52, Shotgun 10 per pellet |
| Chest | Plasma 136, Burst impact 150 |

Damage is the same for both robots. These are initial test values. Armour colour and coverage do not modify damage. The report caps the final hit at the remaining HP. A projectile that touches multiple parts of a robot counts once.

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

Use the Motion tab to preview idle, walk, sprint, aim, recoil, sprint with recoil, jump and eye reactions. Choose **Eye reactions** for a close-up of tracking, focusing and recovering from a hit. Press B for the skeleton overlay or 1–8 to change clips. Pause and drag the timeline to inspect individual poses. Movement loops in place. Firing is an animation test without projectiles or damage.

Switch to Armour to change parts on the moving robot. Selecting a part name returns the robot to a static pose until you return to Motion.

Run `node validate-movement.mjs` from `src/` for turning, stride alignment, eye reactions and frame rate consistency.

Run `node validate-lock.mjs` from `src/` for Q, weapon cycling, camera tracking, release and dash checks.

Run `node validate-dash.mjs` from `src/` for input timing, dash distance, invincibility, cooldown and rival dodges.

Run `node validate-feedback.mjs` from `src/` for mouse look, pointer release and floating damage.

Run `node validate-combat.mjs` from `src/` for combat damage, AI movement, knockout and jump checks.

Run `node validate-range.mjs` from `src/` for movement, loadouts, projectile paths, collisions and per-weapon tests.

The 17-bone motion solver is in `src/kinematics.mjs`. Run `node validate.mjs` from `src/` to check the joint mapping, clip seams, limb lengths, sole clearance, equipment meshes and motion effects. Use a recent Node.js version with JSON import attributes, such as Node.js 22.12 or newer. The mesh vertex order must stay aligned with `skeleton.json`.
