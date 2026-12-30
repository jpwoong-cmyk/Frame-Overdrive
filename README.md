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
