import * as THREE from 'three';

export interface StreamingLodEvalInput {
  inFrustum: boolean;
  dist: number;
  boundingRadius?: number;
  nearDist: number;
  farDist: number;
  interiorDist: number;
  lodMult: number;
  prevLod: 0 | 1 | 2;
  isPlayerInside: boolean;
}

export interface StreamingLodEvalResult {
  lod: 0 | 1 | 2;
  showDetail: boolean;
  showProxy: boolean;
  showInterior: boolean;
  culledOutOfView: boolean;
}

/**
 * Pure Rockstar RAGE-inspired Frustum + Distance Hierarchical LOD evaluation.
 * - Objects outside the camera frustum (behind camera or off-screen) drop immediately
 *   to lowest proxy / culled detail and hide interior furniture to save GPU & CPU work.
 * - Objects inside the active camera view cone seamlessly promote to full detail (LOD0)
 *   or mid-range proxy (LOD1) using a hysteresis band to prevent flicker.
 */
export function evaluateStreamingLod(input: StreamingLodEvalInput): StreamingLodEvalResult {
  if (input.isPlayerInside) {
    return {
      lod: 0,
      showDetail: true,
      showProxy: false,
      showInterior: true,
      culledOutOfView: false,
    };
  }

  const nearLimit = Math.max(12, input.nearDist * input.lodMult);
  const farLimit = Math.max(nearLimit + 18, input.farDist * input.lodMult);
  const interiorLimit = Math.max(10, input.interiorDist * input.lodMult);
  const radius = Number.isFinite(input.boundingRadius) ? Math.max(0, input.boundingRadius!) : 0;
  const surfaceDist = Math.max(0, input.dist - radius);

  if (!input.inFrustum) {
    // Behind or outside camera view: immediately drop full detail & interior props
    return {
      lod: 2,
      showDetail: false,
      showProxy: surfaceDist < nearLimit * 0.65,
      showInterior: false,
      culledOutOfView: true,
    };
  }

  // Smooth hysteresis band (±2.5m) prevents flickering when straddling a distance boundary
  const hysteresis = 2.5;
  const effectiveNear = input.prevLod === 0 ? nearLimit + hysteresis : nearLimit - hysteresis;
  const effectiveFar = input.prevLod === 1 ? farLimit + hysteresis : farLimit - hysteresis;

  if (surfaceDist <= effectiveNear) {
    return {
      lod: 0,
      showDetail: true,
      showProxy: false,
      showInterior: surfaceDist <= interiorLimit,
      culledOutOfView: false,
    };
  }

  if (surfaceDist <= effectiveFar) {
    return {
      lod: 1,
      showDetail: false,
      showProxy: true,
      showInterior: false,
      culledOutOfView: false,
    };
  }

  return {
    lod: 2,
    showDetail: false,
    showProxy: false,
    showInterior: false,
    culledOutOfView: false,
  };
}

export interface StreamingLodNode {
  id: string;
  center: THREE.Vector3;
  boundingRadius: number;
  detailGroup: THREE.Object3D;
  proxyGroup: THREE.Object3D;
  interiorGroup?: THREE.Object3D;
  interiorZoneId?: string;
  nearDist: number;
  farDist: number;
  interiorDist: number;
  currentLod: 0 | 1 | 2;
}

export interface StreamingLodStats {
  totalNodes: number;
  lod0Detail: number;
  lod1Proxy: number;
  culledOutOfView: number;
  interiorsStreamed: number;
}

/**
 * Manages frustum-aware LOD promotion/demotion and interior prop streaming across the world.
 */
export class StreamingLodController {
  private nodes: StreamingLodNode[] = [];
  private frustum = new THREE.Frustum();
  private projScreenMatrix = new THREE.Matrix4();
  private scratchSphere = new THREE.Sphere();
  private readonly cameraWorldPos = new THREE.Vector3();
  public stats: StreamingLodStats = {
    totalNodes: 0,
    lod0Detail: 0,
    lod1Proxy: 0,
    culledOutOfView: 0,
    interiorsStreamed: 0,
  };

  public register(node: Omit<StreamingLodNode, 'currentLod'>) {
    this.nodes.push({
      ...node,
      currentLod: 0,
    });
    this.stats.totalNodes = this.nodes.length;
  }

  public update(
    camera: THREE.PerspectiveCamera,
    lodMult: number,
    activeInteriorZoneId: string | null
  ) {
    camera.updateMatrixWorld();
    this.projScreenMatrix.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse
    );
    this.frustum.setFromProjectionMatrix(this.projScreenMatrix);

    let lod0Detail = 0;
    let lod1Proxy = 0;
    let culledOutOfView = 0;
    let interiorsStreamed = 0;

    const camPos = camera.getWorldPosition(this.cameraWorldPos);

    for (let i = 0; i < this.nodes.length; i++) {
      const node = this.nodes[i];
      this.scratchSphere.set(node.center, node.boundingRadius);
      const inFrustum = this.frustum.intersectsSphere(this.scratchSphere);
      const dist = camPos.distanceTo(node.center);
      const isPlayerInside =
        activeInteriorZoneId !== null && node.interiorZoneId === activeInteriorZoneId;

      const res = evaluateStreamingLod({
        inFrustum,
        dist,
        boundingRadius: node.boundingRadius,
        nearDist: node.nearDist,
        farDist: node.farDist,
        interiorDist: node.interiorDist,
        lodMult,
        prevLod: node.currentLod,
        isPlayerInside,
      });

      node.currentLod = res.lod;
      node.detailGroup.visible = res.showDetail;
      node.proxyGroup.visible = res.showProxy;
      if (node.interiorGroup) {
        node.interiorGroup.visible = res.showInterior;
        if (res.showInterior) interiorsStreamed++;
      }

      if (res.culledOutOfView) {
        culledOutOfView++;
      } else if (res.lod === 0) {
        lod0Detail++;
      } else if (res.lod === 1) {
        lod1Proxy++;
      }
    }

    this.stats.totalNodes = this.nodes.length;
    this.stats.lod0Detail = lod0Detail;
    this.stats.lod1Proxy = lod1Proxy;
    this.stats.culledOutOfView = culledOutOfView;
    this.stats.interiorsStreamed = interiorsStreamed;
  }
}
