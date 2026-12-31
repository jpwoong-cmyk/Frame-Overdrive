# Frame Overdrive v0.5 — Factions 01

The v0.5 player garage and Kestrel Valley use separate player, patrol and story armour. The Grade 01 arsenal is shared across modes.

## Player garage

The player has the standard STEEL-02 shell. Steel is the default. Red, Blue, Green, Gold, Violet and Graphite are paint options. The large swatch colours all 13 plates and the small swatches colour individual parts. Select Bare to remove a plate. Undo restores paint and equipped parts together. Gear keeps using the Steel or bare mounting points, regardless of colour.

The garage reads the old signature-preview save once and replaces equipped faction plates with Steel. Empty slots stay empty. Paint saves use frame-overdrive.player-paint.v1 and equipment retains its previous key. Storage depends on the browser and page address. Offline and hosted copies can have different saves.

## Factions

- FrameX story NPCs are Sovereign, Breaker, Bastion, Duplex, Carapace, Precision, Equinox, Requiem, Stratos, Dominion, Aether and Mirage. Their full armour is reserved for future encounters.
- FrameX troops share Steel body panels and each family has a compact helmet and two shoulder plates. The two friendly troops cycle through the twelve families over six encounters. The arena support target uses the Sovereign troop.
- FrameZ uses the existing matte-grey troop. Its named story roster is empty.
- The mouth grille has been removed from every jaw mesh. Troops inherit the clean jaw.
- The faction definitions live in `src/roster.mjs`. All numbered armour packs remain in the source. The offline game embeds the player and patrol assets it uses.

Serve the root over HTTP or build the single-file offline edition below. Use a WebGL 2 browser for the garage and 3D valley.

## Kestrel Valley

Start in the garage. Choose a finish or mix colours, fit gear in Storage, then choose **Deploy to valley**. **Test arena** still opens the original drills and duels. You can also enter the [valley directly](./?mode=valley) on your hosted copy. The scenery downloads only when you deploy. The garage and valley share the player paint and equipment settings.

- **P** or the menu button opens the map. Choose **Garage & arena** to return. Each deployment starts a new encounter. Reloading clears the current field position, patrols and uncollected loot. Fitted parts and salvage persist where local storage is available.
- **WASD** or arrow keys move. Hold **Shift** to run, double-tap to dash and press **Space** to jump. Use the mouse or **IJKL** to look. **M** releases the mouse. **Q** tracks the nearest FrameZ.
- **F** or the primary mouse button fires. **R** reloads, **E** cycles mounts and **0** links all weapons. Number keys select individual mount groups. Paired head and temple emitters share a selector and each tracks its own heat and ammunition.
- **G** collects drops within five metres. The Salvage panel lets you fit a recovered Striker or Nova to the right forearm. This updates the garage loadout. Replacing Colossus clears its left-hand reservation. **H** returns to the hangar and restores your hull.
- On touch, use the stick to move, drag to aim, tap the weapon name to cycle and tap the ammunition count to reload. Tap the map or menu for navigation.
- **V** or **Valley views** pauses the fight. Compare the bridge, pine grove, skyline and upstream views. **V**, **Esc** or **Return** resumes play. **P → Graphics** controls the 30/60 FPS limit, adaptive resolution, meshes, lighting, shadows, reflections and wind. Live reflections cover the nearby scenery. The overhead fallback omits 3D scenery when WebGL 2 is unavailable.

The 2 × 2 km area has seven encounter sites. Friendly FrameX troops have blue markers. Enemies use FrameZ with red markers. Both use the Grade 01 Striker and Nova. The nearest patrol simulates the battle. The garage and its forecourt are protected. Defeated patrols drop weapons, supplies or parts. Recruitment, persistent limb damage and multiplayer remain outside this version.

### Field equipment

A frame without equipment above the legs gets a temporary right-forearm Striker for that sortie. A deliberately equipped support-only frame retains its modules. Boulder Fist guards automatically. Mechanics Technician repairs live, damaged allies within range. The field uses the arena's charge, heat, range, damage, poses, grip and movement rules. Field magazines add a 1.72 second reload with unlimited reserves. Capacities are per physical emitter, measured in firing cycles. Hail spends one cycle for a four-rocket volley.

| Field equipment | Magazine |
| --- | --- |
| Rattler, Colossus | 60 |
| Ironfang, Lumen | 40 |
| Needle | 36 |
| Striker | 30 |
| Jackal | 24 |
| Prism | 20 |
| Spark | 16 |
| Lance | 15 |
| Arc | 14 |
| Pulse, Nova | 10 |
| Ember, Breach, Furnace | 8 |
| Scatterjaw | 6 |
| Chest plasma | 5 |
| Chest impact | 4 |
| Hail, Vanguard | 2 |

The original Kestrel test used different numbers for Racing and Cobalt. Its separate test armour key is deliberately ignored. Using the current garage selection prevents those IDs from silently equipping FrameZ or Sovereign. Old Striker and Nova prototype drops are recognised as their current versions.

## Garage controls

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
node build.cjs --offline --single
node validate-roster.mjs
```

The single-file build writes `offline/Frame-Overdrive-Factions-01.html`. The standard build combines the template, styles, JavaScript and compressed meshes in `src/` into a hosted `index.html` which reads the compressed armour from `src/`. Keep the compressed armour in `src/` and the three scenery packs in `art/` with the site. Run `npm run build:offline` from `src/` to create a separate `offline/` folder. Open its `index.html` with `armour-assets.js` beside it. Three.js is distributed under the [MIT license](src/THREE-LICENSE.txt).

### Valley assets and checks

The editable scenery is in `art/Valley.blend`. The browser assembles the world from the Blender kit and the terrain, river, atmosphere and lighting modules. The checked-in compressed packs are ready to use. You can regenerate them from the repository root with Node.js 22.12+ and Blender 4.3. Back up manual Blender edits first because the script regenerates the Blender scene and GLB.

```sh
node art/surfaces.cjs
node art/weather.cjs
blender -b -t 4 -P art/valley.py
node art/pack.cjs
```

From `src/`, run `node validate-deployment.mjs` for shared loadouts, paired mounts, pack decoding and field support. Run `node validate-valley.mjs` for all seven sites, reload and salvage. Run `node validate-landscape.mjs` and `node validate-graphics.mjs` for the Blender kit, wind, water, graphics and frame pacing. The FPS options are caps. Actual frame rates depend on the device.

## Model assets

The model source is `Frame-Overdrive-Factions-01.blend` for Blender 4.3. In the Outliner, keep 00 visible for the chassis. Switch on one collection between 01 and 14 for Steel, FrameZ or a named NPC. For a troop, use 01 with its crown and both shoulders switched off, then enable a Troop collection. The game shader adds the final body tint.

To export all the meshes, run `blender -b Frame-Overdrive-Factions-01.blend --python src/export.py` from the project root, then rebuild. The 36 parts in `src/infantry.gz` are ordered by family, helmet first, followed by the left and right shoulder. To export those parts alone, append `-- --infantry-only` to the Blender command.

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
