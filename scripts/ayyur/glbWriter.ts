import { EncodedPbrTextureSet } from './pngAndTextures';

export interface SkinnedPrimitiveData {
  name: string;
  materialKey: string;
  positions: number[]; // xyz flat
  normals: number[]; // xyz flat
  uvs: number[]; // uv flat
  joints: number[]; // 4 uint16 bone indices per vertex
  weights: number[]; // 4 float weights per vertex
  indices: number[]; // triangle indices
}

export interface BoneNodeDef {
  name: string;
  parent: number; // -1 for root
  translation: [number, number, number];
  worldRestPos: [number, number, number];
}

export interface AnimChannelDef {
  boneIndex: number;
  path: 'rotation' | 'translation';
  times: number[];
  values: number[]; // 4 per keyframe for rotation (xyzw), 3 per keyframe for translation (xyz)
}

export interface AnimClipDef {
  name: string;
  channels: AnimChannelDef[];
}

export function computeSmoothNormals(positions: number[], indices: number[]): number[] {
  const vCount = positions.length / 3;
  const normals = new Float32Array(vCount * 3);

  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3;
    const b = indices[i + 1] * 3;
    const c = indices[i + 2] * 3;
    const ax = positions[a],
      ay = positions[a + 1],
      az = positions[a + 2];
    const bx = positions[b],
      by = positions[b + 1],
      bz = positions[b + 2];
    const cx = positions[c],
      cy = positions[c + 1],
      cz = positions[c + 2];

    const e1x = bx - ax,
      e1y = by - ay,
      e1z = bz - az;
    const e2x = cx - ax,
      e2y = cy - ay,
      e2z = cz - az;
    // Area-weighted face normal
    const nx = e1y * e2z - e1z * e2y;
    const ny = e1z * e2x - e1x * e2z;
    const nz = e1x * e2y - e1y * e2x;

    normals[a] += nx;
    normals[a + 1] += ny;
    normals[a + 2] += nz;
    normals[b] += nx;
    normals[b + 1] += ny;
    normals[b + 2] += nz;
    normals[c] += nx;
    normals[c + 1] += ny;
    normals[c + 2] += nz;
  }

  const out: number[] = new Array(vCount * 3);
  for (let i = 0; i < vCount; i++) {
    const o = i * 3;
    const len = Math.hypot(normals[o], normals[o + 1], normals[o + 2]) || 1;
    out[o] = normals[o] / len;
    out[o + 1] = normals[o + 1] / len;
    out[o + 2] = normals[o + 2] / len;
  }
  return out;
}

class BinBuilder {
  private chunks: Uint8Array[] = [];
  private offset = 0;

  append(bytes: Uint8Array): { byteOffset: number; byteLength: number } {
    // 4-byte align start offset per glTF 2.0 spec
    const pad = (4 - (this.offset % 4)) % 4;
    if (pad > 0) {
      this.chunks.push(new Uint8Array(pad));
      this.offset += pad;
    }
    const byteOffset = this.offset;
    this.chunks.push(bytes);
    this.offset += bytes.length;
    return { byteOffset, byteLength: bytes.length };
  }

  finish(): Uint8Array {
    const pad = (4 - (this.offset % 4)) % 4;
    if (pad > 0) {
      this.chunks.push(new Uint8Array(pad));
      this.offset += pad;
    }
    const out = new Uint8Array(this.offset);
    let pos = 0;
    for (const c of this.chunks) {
      out.set(c, pos);
      pos += c.length;
    }
    return out;
  }
}

export function buildBinaryGlb(opts: {
  bones: BoneNodeDef[];
  primitives: SkinnedPrimitiveData[];
  textures: Record<string, EncodedPbrTextureSet>;
  animations: AnimClipDef[];
}): Uint8Array {
  const bin = new BinBuilder();
  const bufferViews: Record<string, unknown>[] = [];
  const accessors: Record<string, unknown>[] = [];
  const images: Record<string, unknown>[] = [];
  const texturesJson: Record<string, unknown>[] = [];
  const materials: Record<string, unknown>[] = [];
  const materialIndexByKey = new Map<string, number>();

  const pushBufferView = (bytes: Uint8Array, target?: number): number => {
    const { byteOffset, byteLength } = bin.append(bytes);
    const bv: Record<string, unknown> = { buffer: 0, byteOffset, byteLength };
    if (target !== undefined) bv.target = target;
    bufferViews.push(bv);
    return bufferViews.length - 1;
  };

  const pushFloatAccessor = (
    arr: number[],
    type: 'SCALAR' | 'VEC2' | 'VEC3' | 'VEC4' | 'MAT4',
    target?: number,
    computeMinMax = false
  ): number => {
    const f32 = new Float32Array(arr);
    const bv = pushBufferView(new Uint8Array(f32.buffer, f32.byteOffset, f32.byteLength), target);
    const comps = type === 'SCALAR' ? 1 : type === 'VEC2' ? 2 : type === 'VEC3' ? 3 : type === 'VEC4' ? 4 : 16;
    const count = arr.length / comps;
    const acc: Record<string, unknown> = {
      bufferView: bv,
      componentType: 5126, // FLOAT
      count,
      type,
    };
    if (computeMinMax && count > 0) {
      const min = new Array(comps).fill(Infinity);
      const max = new Array(comps).fill(-Infinity);
      for (let i = 0; i < count; i++) {
        for (let k = 0; k < comps; k++) {
          const val = arr[i * comps + k];
          if (val < min[k]) min[k] = val;
          if (val > max[k]) max[k] = val;
        }
      }
      acc.min = min;
      acc.max = max;
    }
    accessors.push(acc);
    return accessors.length - 1;
  };

  const pushUint16Vec4Accessor = (arr: number[], target?: number): number => {
    const u16 = new Uint16Array(arr);
    const bv = pushBufferView(new Uint8Array(u16.buffer, u16.byteOffset, u16.byteLength), target);
    accessors.push({
      bufferView: bv,
      componentType: 5123, // UNSIGNED_SHORT
      count: arr.length / 4,
      type: 'VEC4',
    });
    return accessors.length - 1;
  };

  const pushUint32IndexAccessor = (arr: number[]): number => {
    const u32 = new Uint32Array(arr);
    const bv = pushBufferView(new Uint8Array(u32.buffer, u32.byteOffset, u32.byteLength), 34963);
    accessors.push({
      bufferView: bv,
      componentType: 5125, // UNSIGNED_INT
      count: arr.length,
      type: 'SCALAR',
    });
    return accessors.length - 1;
  };

  // 1. Embed PBR PNG Textures & Materials
  const pushPngTexture = (png: Uint8Array, name: string): number => {
    const bv = pushBufferView(png);
    images.push({ bufferView: bv, mimeType: 'image/png', name });
    const imgIdx = images.length - 1;
    texturesJson.push({ sampler: 0, source: imgIdx, name });
    return texturesJson.length - 1;
  };

  for (const [key, texSet] of Object.entries(opts.textures)) {
    const baseColorIdx = pushPngTexture(texSet.baseColorPng, `${texSet.name}_BaseColor`);
    const normalIdx = pushPngTexture(texSet.normalPng, `${texSet.name}_Normal`);
    const mrIdx = pushPngTexture(texSet.metallicRoughnessPng, `${texSet.name}_MR`);

    materials.push({
      name: texSet.name,
      doubleSided: Boolean(texSet.doubleSided),
      pbrMetallicRoughness: {
        baseColorFactor: [1, 1, 1, 1],
        baseColorTexture: { index: baseColorIdx },
        metallicFactor: texSet.metallicFactor,
        roughnessFactor: texSet.roughnessFactor,
        metallicRoughnessTexture: { index: mrIdx },
      },
      normalTexture: {
        index: normalIdx,
        scale: texSet.normalScale,
      },
    });
    materialIndexByKey.set(key, materials.length - 1);
  }

  // 2. Nodes: Node 0 = Ayyur_Root, Nodes 1..N = Skeleton Bones, Node N+1 = Ayyur_CharacterMesh
  const nodes: Record<string, unknown>[] = [];
  const boneNodeStart = 1;
  const rootChildren: number[] = [];

  // Placeholder for Node 0 (Root)
  nodes.push({ name: 'Ayyur_Root', children: rootChildren });

  // Bone nodes
  const boneChildrenMap = new Map<number, number[]>();
  for (let i = 0; i < opts.bones.length; i++) boneChildrenMap.set(i, []);
  for (let i = 0; i < opts.bones.length; i++) {
    const parent = opts.bones[i].parent;
    if (parent >= 0) {
      boneChildrenMap.get(parent)!.push(boneNodeStart + i);
    } else {
      rootChildren.push(boneNodeStart + i);
    }
  }

  for (let i = 0; i < opts.bones.length; i++) {
    const b = opts.bones[i];
    const children = boneChildrenMap.get(i)!;
    const node: Record<string, unknown> = {
      name: b.name,
      translation: b.translation,
      rotation: [0, 0, 0, 1],
    };
    if (children.length > 0) node.children = children;
    nodes.push(node);
  }

  // 3. Inverse Bind Matrices (column-major 4x4 translation^-1 since all rest bones have identity rotation)
  const ibmFloats: number[] = [];
  for (const b of opts.bones) {
    const [wx, wy, wz] = b.worldRestPos;
    ibmFloats.push(
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      -wx, -wy, -wz, 1
    );
  }
  const ibmAccessor = pushFloatAccessor(ibmFloats, 'MAT4');

  // 4. Build multi-primitive Skinned Mesh
  const gltfPrimitives: Record<string, unknown>[] = [];
  for (const prim of opts.primitives) {
    const normals = prim.normals.length === prim.positions.length
      ? prim.normals
      : computeSmoothNormals(prim.positions, prim.indices);
    const posAcc = pushFloatAccessor(prim.positions, 'VEC3', 34962, true);
    const normAcc = pushFloatAccessor(normals, 'VEC3', 34962, false);
    const uvAcc = pushFloatAccessor(prim.uvs, 'VEC2', 34962, false);
    const jointAcc = pushUint16Vec4Accessor(prim.joints, 34962);
    const weightAcc = pushFloatAccessor(prim.weights, 'VEC4', 34962, false);
    const idxAcc = pushUint32IndexAccessor(prim.indices);

    const matIdx = materialIndexByKey.get(prim.materialKey);
    if (matIdx === undefined) {
      throw new Error(`Unknown materialKey: ${prim.materialKey}`);
    }

    gltfPrimitives.push({
      attributes: {
        POSITION: posAcc,
        NORMAL: normAcc,
        TEXCOORD_0: uvAcc,
        JOINTS_0: jointAcc,
        WEIGHTS_0: weightAcc,
      },
      indices: idxAcc,
      material: matIdx,
      mode: 4, // TRIANGLES
    });
  }

  const meshNodeIndex = nodes.length;
  nodes.push({
    name: 'Ayyur_SkinnedMesh',
    mesh: 0,
    skin: 0,
  });
  rootChildren.push(meshNodeIndex);

  // 5. Animations
  const animationsJson: Record<string, unknown>[] = [];
  for (const clip of opts.animations) {
    const samplers: Record<string, unknown>[] = [];
    const channels: Record<string, unknown>[] = [];

    for (const ch of clip.channels) {
      const timeAcc = pushFloatAccessor(ch.times, 'SCALAR', undefined, true);
      const valAcc = pushFloatAccessor(
        ch.values,
        ch.path === 'rotation' ? 'VEC4' : 'VEC3',
        undefined,
        false
      );
      const samplerIdx = samplers.length;
      samplers.push({
        input: timeAcc,
        interpolation: 'LINEAR',
        output: valAcc,
      });
      channels.push({
        sampler: samplerIdx,
        target: {
          node: boneNodeStart + ch.boneIndex,
          path: ch.path,
        },
      });
    }

    animationsJson.push({
      name: clip.name,
      samplers,
      channels,
    });
  }

  const binBytes = bin.finish();

  const gltf: Record<string, unknown> = {
    asset: {
      version: '2.0',
      generator: 'AMANAR Ayyur 3D Character Compiler v1.0',
    },
    scene: 0,
    scenes: [{ name: 'AyyurScene', nodes: [0] }],
    nodes,
    skins: [
      {
        name: 'Ayyur_Skeleton',
        skeleton: boneNodeStart,
        joints: opts.bones.map((_, i) => boneNodeStart + i),
        inverseBindMatrices: ibmAccessor,
      },
    ],
    meshes: [
      {
        name: 'Ayyur_BodyAndGear',
        primitives: gltfPrimitives,
      },
    ],
    materials,
    textures: texturesJson,
    images,
    samplers: [
      {
        magFilter: 9729, // LINEAR
        minFilter: 9987, // LINEAR_MIPMAP_LINEAR
        wrapS: 10497, // REPEAT
        wrapT: 10497, // REPEAT
      },
    ],
    animations: animationsJson,
    accessors,
    bufferViews,
    buffers: [{ byteLength: binBytes.length }],
  };

  // Encode JSON chunk (space-padded to 4-byte boundary per glTF 2.0 spec)
  const rawJson = Buffer.from(JSON.stringify(gltf), 'utf8');
  const jsonPad = (4 - (rawJson.length % 4)) % 4;
  const jsonBytes = new Uint8Array(rawJson.length + jsonPad);
  jsonBytes.set(rawJson, 0);
  for (let i = 0; i < jsonPad; i++) jsonBytes[rawJson.length + i] = 0x20; // ASCII space

  const totalLength = 12 + 8 + jsonBytes.length + 8 + binBytes.length;
  const glb = new Uint8Array(totalLength);
  const view = new DataView(glb.buffer);

  // Header
  view.setUint32(0, 0x46546c67, true); // 'glTF'
  view.setUint32(4, 2, true); // version 2
  view.setUint32(8, totalLength, true);

  // JSON Chunk
  let pos = 12;
  view.setUint32(pos, jsonBytes.length, true);
  view.setUint32(pos + 4, 0x4e4f534a, true); // 'JSON'
  glb.set(jsonBytes, pos + 8);
  pos += 8 + jsonBytes.length;

  // BIN Chunk
  view.setUint32(pos, binBytes.length, true);
  view.setUint32(pos + 4, 0x004e4942, true); // 'BIN\0'
  glb.set(binBytes, pos + 8);

  return glb;
}
