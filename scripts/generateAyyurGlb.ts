import fs from 'fs';
import path from 'path';
import { buildAyyurAnimations, buildAyyurSkeleton } from './ayyur/ayyurSkeleton';
import { buildAllAyyurMeshes } from './ayyur/ayyurSculpt';
import { buildBinaryGlb } from './ayyur/glbWriter';
import { generateAllAyyurTextures } from './ayyur/pngAndTextures';

const bones = buildAyyurSkeleton();
const textures = generateAllAyyurTextures();
const primitives = buildAllAyyurMeshes(bones);
const animations = buildAyyurAnimations(bones);

const glbBytes = buildBinaryGlb({
  bones,
  primitives,
  textures,
  animations,
});

const outPath = path.resolve(process.cwd(), 'public/assets/models/ayyur.glb');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, glbBytes);

const totalVerts = primitives.reduce((sum, p) => sum + p.positions.length / 3, 0);
const totalTris = primitives.reduce((sum, p) => sum + p.indices.length / 3, 0);
const texCount = Object.keys(textures).length * 3;

console.log(`Generated ${outPath}`);
console.log(`  Size: ${(glbBytes.byteLength / 1024).toFixed(1)} KB`);
console.log(`  Primitives: ${primitives.length}, Vertices: ${totalVerts}, Triangles: ${totalTris}`);
console.log(`  Skeleton Bones: ${bones.length}`);
console.log(`  Embedded PBR PNG Textures: ${texCount} (${Object.keys(textures).length} materials x Albedo/Normal/MR)`);
console.log(`  Skeletal Animations: ${animations.map((a) => a.name).join(', ')}`);
