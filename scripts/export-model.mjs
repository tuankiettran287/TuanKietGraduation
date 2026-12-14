import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { createGraduateModel } from '../src/figure.js';

// GLTFExporter uses FileReader for its binary Blob, even without image textures.
globalThis.FileReader ??= class FileReader {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then(result => { this.result=result;this.onload?.({target:this});this.onloadend?.({target:this}); })
      .catch(error => this.onerror?.(error));
  }
  readAsDataURL(blob) {
    blob.arrayBuffer().then(result => {this.result=`data:${blob.type};base64,${Buffer.from(result).toString('base64')}`;this.onloadend?.({target:this});})
      .catch(error => this.onerror?.(error));
  }
};

const model=createGraduateModel();
let meshes=0,triangles=0;
model.traverse(object=>{
  if(!object.isMesh)return;
  meshes++;
  const p=object.geometry.attributes.position;
  for(let i=0;i<p.array.length;i++)assert(Number.isFinite(p.array[i]),`${object.name}: invalid vertex`);
  const normals=object.geometry.attributes.normal;
  for(let i=0;i<normals.count;i++)assert(Math.abs(Math.hypot(normals.getX(i),normals.getY(i),normals.getZ(i))-1)<.001,`${object.name}: normal must be a finite unit vector`);
  triangles+=(object.geometry.index?.count??p.count)/3;
  if(object.name==='Sixteen sculpted gown pleats'){
    const n=object.geometry.attributes.normal;
    assert(n.getX(0)>0,'Robe normals must point outward');
  }
});
assert(meshes>100,'Expected the detailed sculpted model');
const size=new Box3().setFromObject(model).getSize(new Vector3());
assert(size.y>5&&size.y<6,'Expected full-height model');
const data=await new GLTFExporter().parseAsync(model,{binary:true,onlyVisible:true});
const output=new URL('../public/models/graduate-figure.glb',import.meta.url);
await mkdir(new URL('../public/models/',import.meta.url),{recursive:true});
await writeFile(output,Buffer.from(data));

// Check the actual saved GLB container and its embedded glTF references.
const file=await readFile(output);
assert.equal(file.toString('ascii',0,4),'glTF');
assert.equal(file.readUInt32LE(4),2);
assert.equal(file.readUInt32LE(8),file.length);
const jsonSize=file.readUInt32LE(12);
assert.equal(file.readUInt32LE(16),0x4e4f534a);
const gltf=JSON.parse(file.toString('utf8',20,20+jsonSize));
assert.equal(gltf.asset.version,'2.0');
assert(gltf.meshes.length>100);
assert(!gltf.images?.length,'The model must be self-contained geometry');
const binaryOffset=20+jsonSize;
assert.equal(file.readUInt32LE(binaryOffset+4),0x004e4942);
const binaryLength=file.readUInt32LE(binaryOffset);
assert.equal(binaryLength+binaryOffset+8,file.length);
for(const view of gltf.bufferViews)assert((view.byteOffset??0)+view.byteLength<=binaryLength);
console.log(JSON.stringify({path:fileURLToPath(output),bytes:file.length,meshes,triangles,dimensions:size.toArray(),gltfMeshes:gltf.meshes.length,materials:gltf.materials.length},null,2));
