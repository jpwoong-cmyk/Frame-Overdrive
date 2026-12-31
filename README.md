# Frame Overdrive

The STEEL-02 garage lets you mix Steel (default), FrameZ and twelve FrameX signature armour sets on a shared black frame. Choose a full set or change each of the 13 slots independently. Pick **Bare** to remove a part.

Serve the project root over HTTP or open the GitHub Pages site with a WebGL 2 browser. The garage loads Steel, FrameZ and any saved outfit at startup. Other sets load when selected. For offline use, follow the rebuild steps below. Your current selection is stored locally when browser storage is available.

## Controls

- Drag to rotate. Use the wheel or pinch to zoom.
- Shift-drag or use two fingers to pan.
- Select a part name to inspect it. Left and right follow the robot.
- Press Home or 0 to reset the view.
- Undo restores up to 50 changes in the current session.

## Storage

Open **Storage** to fit equipment to the bare frame or over any armour set. The 26 shelf thumbnails use the same 3D models that attach to the robot. The crown Head equipment occupies one slot (single gun or matched pair). Side Head equipment occupies one separate slot (matched temple pair). The chest has one slot. Shoulders and forearms each have two independent slots; forelegs are one matched-set slot. There are eight logical equipment slots in total.

| Location | Available equipment |
| --- | --- |
| Head | Rattler, Ironfang (Gatling); Spark, Ember, Pulse (crown plasma pairs) |
| Side Head | Lumen, Lance (laser); Breach, Scatterjaw (shotgun); Arc, Furnace (plasma); Needle, Jackal (machine gun) |
| Shoulders | Hail (four-cell rocket volley), Vanguard (single heavy rocket launcher) |
| Forearms | Colossus, Striker, Boulder Fist, Mechanics Technician, Nova, Prism |
| Chest | Plasma, Burst impact |
| Forelegs | Speed, Recoil damper, Jump (each a matched set) |

Choose a location to filter the shelf. Colossus is a single weapon that occupies both forearms; clicking either regular arm slot replaces it and frees the opposite arm. It has one firing timer, not two. In idle and movement the Colossus is mechanically attached to the right forearm, angled forward and down. Starting Fire with Colossus selected (or All weapons) raises it into the original two-handed pose over approximately 0.42 seconds; the left hand reaches its support grip. The 0.65-second initial spin-up ensures no shot fires before the grip is reached. Release Fire or select another mount to lower it over approximately 0.48 seconds. The movement penalty remains while equipped. Select **Equip**, **Equip pair**, **L** or **R** to fit an item. Select it again to remove it, or choose another item for that mount to replace it. **Clear gear** empties all mounts. Storage and Armour have separate undo histories and save independently in this browser.

**Test motion** opens a motion preview. Try Run after fitting Speed, Fire after fitting Recoil damper, and Jump after fitting Jump. A matched foreleg set retains the combined bonuses from the former individual modules: 24% more sprint speed, 50% less recoil or 60% more jump height. Only one set can be equipped. These values are provisional. The firing pose follows the equipped forearm or both forearms if both have equipment.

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
| Head | Rattler and Ironfang fire rotary tracers; Spark, Ember and Pulse fire paired crown plasma bolts. |
| Side Head | Two matching emitters fire each side; lasers pulse, shotguns spread, plasma guns fire bolts and machine guns fire tracers. All eight have individual charge, firing intervals, heat and cooling. |
| Shoulders | Hail releases four distinct arcing rockets per volley. Vanguard launches a single heavier arcing rocket. |
| Forearms | Two-handed Colossus rotary, Striker tracers, Boulder Fist passive impact guard, Mechanics Technician ally repair, Nova plasma orb, Prism laser pulses. |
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
| Head | See the Grade 01 head profiles in src/head-arsenal.mjs. |
| Side Head | See the eight Grade 01 profiles below. |
| Shoulder | Hail 25 per rocket (four per volley), Vanguard 118 per rocket. |
| Forearm | See Grade 01 forearm profiles below. |
| Chest | Plasma 136, Burst impact 150 |

Damage is the same for both robots. These are initial test values. Armour colour and coverage do not modify damage. The report caps the final hit at the remaining HP. A projectile that touches multiple parts of a robot counts once.

## Grade 01 Side Head arsenal

These are original game-only designs sharing the same keyed temple adapter. All weapon statistics are provisional game balance values, measured per emitter, with shots per second excluding initial charge, thermal shutdown and recovery.

| Name | Weapon type | Shape | Range (arena units) | Shots/s | Charge (ms) | Heat / shot | Damage per contact |
|---|---|---|---:|---:|---:|---:|---:|---:|
| Lumen | Laser | Compact optic | 28 | 9.5 | 55 | 3.5% | 7 |
| Lance | Laser | Long focused optic | 48 | 2.3 | 280 | 16% | 31 |
| Breach | Shotgun | Two vertical bores | 13 | 1.5 | 50 | 17% | 9 (6 pellets) |
| Scatterjaw | Shotgun | Quad spread pod | 17 | 1.0 | 100 | 22% | 8 (10 pellets) |
| Arc | Plasma gun | Compact blue accelerator | 26 | 3.3 | 120 | 10% | 23 |
| Furnace | Plasma gun | Heavy purple chamber | 32 | 1.4 | 350 | 24% | 48 |
| Needle | Machine gun | Slim precision barrel | 31 | 8.7 | 60 | 4% | 8 |
| Jackal | Machine gun | Armoured alternating twin barrels | 28 | 5.3 | 130 | 7% | 16 |

UI fire rates account for charge when it is repeated before each shot. Both sides of the set fire together, but each emitter has its own heat state. The thermal warning and overheat lockout are active in the arena. Select only Side Head, only the crown, or All weapons to compare loadouts. The five Grade 01 crown items, including the mirrored 15° crown saddle rolls, are unchanged.

Earlier provisional Side Head picks migrate to their nearest Grade 01 equivalent as a complete pair (left takes precedence if both were fitted). Forelegs are intentionally not redesigned yet.

The companion Blender file contains eight separate editable collections with paired linked meshes and muzzle markers, one set per collection. The model origins correspond to the game's head bone. All weapon-specific geometry and balance values are in src/side-arsenal.mjs. Run node validate-side-arsenal.mjs and node validate-head-arsenal.mjs from src/ to verify the equipment and thermal behaviour.

## Grade 01 Forearm arsenal

Each item retains the STEEL-02 industrial alloy finish. All five standard items can be mounted independently on either forearm. Colossus has a common weapon origin and matched two-hand wrist anchors.

| Name | Type | Range (arena units) | Damage / hit | Charge (ms) | Heat / shot |
|---|---|---:|---:|---:|---:|
| Colossus | Heavy Gatling | 35 | 33 | 650 | 5% |
| Striker | Machine gun | 31 | 13 | 75 | 4.5% |
| Boulder Fist | Automatic armour guard | Incoming contacts | 0 | — | — |
| Mechanics Technician | Ally support | 4.5 | 0 | — | — |
| Nova | Plasma | 31 | 66 | 250 | 22% |
| Prism | Laser | 47 | 27 | 140 | 11% |

- **Colossus:** one six-barrel animated rotary cluster, 9.3 shots per second after spin-up, both forearms reserved. Walking, sprinting and dash distance use a 0.58 mobility multiplier. The right hand stays fixed to its mounting grip throughout; the left hand is free in idle and movement, then reaches its support grip as the gun raises.
- **Boulder Fist:** a solid reinforced gauntlet that automatically raises to guard incoming attacks; no weapon selection or Fire needed. Each has 300 durability and absorbs 50% of damage when new, scaling linearly to zero as absorbed HP consumes durability. Two fists apply their reductions successively (75% maximum), with separate durability. The gauntlets darken as they wear and remain fitted when broken. Durability is restored by resetting the training arena, not by waiting.
- **Mechanics Technician:** a field repair module that automatically restores damaged, living friendly Frames within 4.5 arena units at 30 HP/s, drawing from a 360 HP repair reserve per module. It does not restore the owner, revive downed allies or restore Boulder durability. It raises its arm and displays a green link while repairing. Nearby friendly Frames are selected by lowest HP percentage, then distance. Utilities can operate independently while other weapons fire.
- **Support drill:** choose this arena mode to practice repairing a stationary friendly test Frame marked by a green ring. It also appears when a Technician is fitted in the other modes. Its starting HP is 420/1000; it does not attack or receive hostile damage in this prototype. The HUD reports distance, friendly HP, repair reserve, remaining block percentage and durability. Reset replenishes equipment and the test fixture. Old Aegis and Sever saves migrate to Boulder Fist and Mechanics Technician.
- The other weapons have their own firing cadence, charge, damage, range, cooling and shutdown behavior. Arena values are provisional, not final balancing.

The previous forearm machine gun and plasma prototypes migrate to Striker and Nova respectively; the provisional forearm shotgun is removed from the player shelf. Its legacy combat fixture remains supported. The rival retains its earlier loadout. Head and Side Head Grade 01 weapons are unchanged.

The full companion Blender file contains all 26 shelf equipment designs grouped by category, with editable component meshes, mirrored matched sets, the Colossus rotor and wrist anchors, muzzle markers, and the two new utility models. The game poses and deployment animation are in src/kinematics.mjs and src/range.mjs, not baked into the asset library. Weapon geometry and values are defined in src/arm-arsenal.mjs. Run node validate-arm-arsenal.mjs from src/ to check paired grips, movement penalty, weapon timers, automatic guard, durability and ally support.

## Grade 01 Shoulder rocket launchers

| Name | Type | Range | Damage | Charge | Heat / launch |
|---|---|---:|---:|---:|---:|
| Hail | Four-cell volley | 35u | 25 × 4 | 220 ms | 22% |
| Vanguard | Heavy single rocket | 43u | 118 | 460 ms | 29% |

Each shoulder can equip one launcher. Rockets originate at their particular weapon ports, follow arcing trajectories and have independent charge and thermal cycles. The earlier shoulder rocket pod and bazooka selections migrate to Hail and Vanguard respectively. Rival 01 retains its previous loadout, supported by the legacy combat profiles.

## Foreleg matched sets

Speed, Recoil damper and Jump retain their original 3D models. One shelf selection equips both shins simultaneously. Older independent selections migrate to the left selection if present, otherwise the right. This also preserves the prior combined bonus for two identical modules. If an older loadout mixed upgrades, it now uses only the selected matched set. The existing chest Plasma and Burst impact remain unchanged.

Run node validate-shoulder-foreleg.mjs from src/ to verify the logical slots, set effects, rocket counts, range and thermal behaviour.

## Rebuild

Run these commands from the repository root with Node.js installed.

```sh
cd src
npm install
npm run build
```

The build combines the template, styles, JavaScript and compressed meshes in `src/` into a hosted `index.html` which reads the compressed armour from `src/`. Keep those files with the site. Run `npm run build:offline` from `src/` to create a separate `offline/` folder. Open its `index.html` with `armour-assets.js` beside it. Three.js is distributed under the [MIT license](src/THREE-LICENSE.txt).

## Model assets

`src/steel.gz` contains the black frame and original Steel set. `src/framez.gz` contains the existing FrameZ armour. `src/sovereign-x.gz` contains approved Sovereign X. Each additional signature has its own .gz file listed in `src/set-meta.json`. The optional Blender exporter in `src/export.py` regenerates the mesh files and bone ranges from the supplied Signature Collection Blender project.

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

## FrameX Signature Collection 01

Steel is unchanged and remains the default. FrameZ remains the distinct matte-grey armour set and rival. Sovereign X retains the approved maroon/scarlet and gold mesh. Breaker, Bastion, Duplex, Carapace, Precision, Equinox, Requiem, Stratos, Dominion, Aether and Mirage are separate 13-part editable armour collections; each uses its own physical panel geometry, silhouette and materials. Sovereign Z, Racing and Cobalt are not available. Use the Full armour set selector or mix parts independently. The shared chassis, animation skeleton and Grade 01 equipment are retained. Armour choices are visual in this prototype; comprehensive weapon clearance checks are still pending.
