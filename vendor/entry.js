// Source of three-bundle.js. Rebuild command is in the README.
export * from 'three';
export {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
export {FBXLoader} from 'three/examples/jsm/loaders/FBXLoader.js';
export {OBJLoader} from 'three/examples/jsm/loaders/OBJLoader.js';
export {MTLLoader} from 'three/examples/jsm/loaders/MTLLoader.js';
export {TGALoader} from 'three/examples/jsm/loaders/TGALoader.js';
export {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
export {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
export {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
export {unzipSync} from 'three/examples/jsm/libs/fflate.module.js';
import {DRACOLoader as D} from 'three/examples/jsm/loaders/DRACOLoader.js';
import decoder from 'three/examples/jsm/libs/draco/gltf/draco_decoder.js';
// The decoder travels inside this file, so nothing is fetched while a model opens.
export class DRACOLoader extends D{constructor(m){super(m);this.setDecoderConfig({type:'js'})}_loadLibrary(){return Promise.resolve(decoder)}}
