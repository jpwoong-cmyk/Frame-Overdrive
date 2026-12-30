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

## Motion study

Use the Motion tab to preview idle, walk, sprint, aim, recoil and sprint with recoil. Press B for the skeleton overlay or 1–6 to change clips. Pause and drag the timeline to inspect individual poses. Movement loops in place. Firing is an animation test without projectiles or damage.

Switch to Armour to change parts on the moving robot. Selecting a part name returns the robot to a static pose until you return to Motion.

The 17-bone motion solver is in `src/kinematics.mjs`. Run `node validate.mjs` from `src/` to check the joint mapping, clip seams, limb lengths and sole clearance. Use a recent Node.js version with JSON import attributes, such as Node.js 22.12 or newer. The mesh vertex order must stay aligned with `skeleton.json`.
