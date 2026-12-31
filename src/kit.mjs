import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {readPack} from './assets.mjs'
import packs from './valley-packs.json' with {type:'json'}
export async function models(){
 const [mesh,surface,sky]=await Promise.all(packs.map(path=>readPack(path)))
 const {scene}=await new GLTFLoader().parseAsync(mesh,'')
 const textures=new Uint8Array(surface)
 const weather=new Uint8Array(sky)
 const split=192*192*36*2
 const lib={clouds:weather.subarray(0,split),waves:weather.subarray(split),sprigs:textures.subarray(0,1048576),surfaces:textures.subarray(1048576)}
 scene.traverse(o=>{if(o.isMesh){lib[o.name]=o.geometry;o.material.dispose()}})
 return lib
}
