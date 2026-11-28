import { sampleEarthPlanet, sampleSurfaceNormal } from './earthTerrain';
import {
  add3,
  clamp,
  cross3,
  dot3,
  length3,
  normalize3,
  scale3,
  sub3,
  type PlanetConfig,
  type Vec3d,
} from './planetMath';
import type { SparseVoxelWorld } from './voxelWorld';

export interface MoveInput {
  forwardAxis: number; // [-1, +1] W/S
  strafeAxis: number; // [-1, +1] A/D
  yawDeltaRad: number; // + right turn, - left turn
  jumpPressed: boolean;
  sprint: boolean;
  ascendAxis?: number; // [-1, +1] Q/Ctrl descend, Space/E ascend when flying
}

export interface MotionProfile {
  speedMultiplier: number;
  jumpMultiplier: number;
  flightEnabled: boolean;
  gravityScale: number;
}

const DEFAULT_MOTION_PROFILE: MotionProfile = {
  speedMultiplier: 1.0,
  jumpMultiplier: 1.0,
  flightEnabled: false,
  gravityScale: 1.0,
};

/**
 * Pole-safe spherical character controller using parallel transport of the local tangent frame.
 * Supports radial gravity, 45-degree cliff slope sliding, coyote time, jump buffering,
 * ocean swimming, species cosmic flight, and walking directly across the North & South Poles with zero gimbal lock.
 */
export class SphericalCharacterController {
  readonly cfg: PlanetConfig;
  pos64: Vec3d;
  vel64: Vec3d = { x: 0, y: 0, z: 0 };
  up: Vec3d = { x: 0, y: 1, z: 0 };
  forward: Vec3d = { x: 0, y: 0, z: -1 };
  right: Vec3d = { x: 1, y: 0, z: 0 };
  grounded = true;
  swimming = false;
  flying = false;
  coyoteTimer = 0;
  jumpBufferTimer = 0;
  motion: MotionProfile = { ...DEFAULT_MOTION_PROFILE };

  constructor(cfg: PlanetConfig) {
    this.cfg = cfg;
    this.pos64 = { x: 0, y: cfg.radiusMeters, z: 0 };
  }

  setMotionProfile(profile: Partial<MotionProfile>): void {
    this.motion = { ...this.motion, ...profile };
    this.flying = this.motion.flightEnabled;
  }

  spawnOnSurface(unitDir: Vec3d, world: SparseVoxelWorld, facingDir?: Vec3d): void {
    this.up = normalize3(unitDir);
    const ref: Vec3d = Math.abs(this.up.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
    if (facingDir) {
      const proj = sub3(facingDir, scale3(this.up, dot3(facingDir, this.up)));
      this.forward = length3(proj) > 1e-6 ? normalize3(proj) : normalize3(cross3(this.up, normalize3(cross3(ref, this.up))));
      this.right = normalize3(cross3(this.forward, this.up));
    } else {
      this.right = normalize3(cross3(ref, this.up));
      this.forward = normalize3(cross3(this.up, this.right));
    }

    const baseAlt = sampleEarthPlanet(this.up, this.cfg, true).elevationMeters;
    const probePos = scale3(this.up, this.cfg.radiusMeters + Math.max(0, baseAlt));
    const floorAlt = Math.max(0, world.sampleWalkableFloorAltitude(probePos));
    this.pos64 = scale3(this.up, this.cfg.radiusMeters + floorAlt);
    this.vel64 = { x: 0, y: 0, z: 0 };
    this.grounded = true;
    this.swimming = baseAlt < 0;
    this.coyoteTimer = 0.1;
    this.jumpBufferTimer = 0;
  }

  step(rawDt: number, input: MoveInput, world: SparseVoxelWorld): void {
    const dt = clamp(rawDt, 1e-4, 0.05);

    // 1. Apply yaw on local tangent plane around radial up
    if (Math.abs(input.yawDeltaRad) > 1e-12) {
      const c = Math.cos(input.yawDeltaRad);
      const s = Math.sin(input.yawDeltaRad);
      this.forward = normalize3(add3(scale3(this.forward, c), scale3(this.right, s)));
      this.right = normalize3(cross3(this.forward, this.up));
    }

    // 2. Coyote time & jump buffer
    if (this.grounded) {
      this.coyoteTimer = 0.11;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    if (input.jumpPressed) {
      this.jumpBufferTimer = 0.12;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    // 3. Desired tangent movement velocity scaled by active species & owner speed multiplier
    let wish = add3(scale3(this.forward, input.forwardAxis), scale3(this.right, input.strafeAxis));
    const wishLen = length3(wish);
    if (wishLen > 1e-9) {
      wish = scale3(wish, 1 / Math.max(1, wishLen));
    }

    const speedMul = clamp(this.motion.speedMultiplier, 0.5, 5000);
    const jumpMul = clamp(this.motion.jumpMultiplier, 0.5, 16);
    const gravScale = clamp(this.motion.gravityScale, 0.0, 3.0);

    const baseSpeed = this.flying
      ? input.sprint
        ? 38.0
        : 18.0
      : this.swimming
        ? 5.5
        : input.sprint
          ? 14.0
          : 7.5;
    const speed = baseSpeed * speedMul;

    let vRadial = dot3(this.vel64, this.up);
    let vTangent = scale3(wish, speed);

    // 4. Enforce max walkable slope (~45°) against steep mountain cliffs when grounded
    if (this.grounded && !this.swimming && !this.flying) {
      const surfN = sampleSurfaceNormal(this.up, this.cfg, 1.5);
      const slopeCos = dot3(surfN, this.up);
      if (slopeCos < 0.7071 && dot3(vTangent, surfN) < 0) {
        const uphillTan = normalize3(sub3(surfN, scale3(this.up, slopeCos)));
        vTangent = sub3(vTangent, scale3(uphillTan, dot3(vTangent, uphillTan)));
      }
    }

    // 5. Flight ascent/descent OR buffered jump with coyote window
    if (this.flying) {
      const climbAxis = clamp(input.ascendAxis ?? (input.jumpPressed ? 1 : 0), -1, 1);
      vRadial = climbAxis * (input.sprint ? 24.0 : 12.0) * Math.min(speedMul, 200);
      if (climbAxis > 0) this.grounded = false;
    } else {
      if (this.jumpBufferTimer > 0 && (this.coyoteTimer > 0 || this.swimming)) {
        vRadial = (this.swimming ? 5.2 : 8.2) * jumpMul;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
      }

      // 6. Radial gravity or swimming buoyancy
      if (this.swimming) {
        vRadial += (input.jumpPressed ? 4.8 : -1.1) * dt;
        vRadial = clamp(vRadial, -3.2, 3.8);
      } else if (!this.grounded) {
        vRadial -= this.cfg.gravityMps2 * gravScale * dt;
      }
    }

    // 7. Integrate in float64
    this.vel64 = add3(vTangent, scale3(this.up, vRadial));
    this.pos64 = add3(this.pos64, scale3(this.vel64, dt));

    // 8. Parallel-transport tangent basis to new radial up (zero pole gimbal lock!)
    const rNow = length3(this.pos64);
    const newUp = scale3(this.pos64, 1 / rNow);
    this.forward = normalize3(sub3(this.forward, scale3(newUp, dot3(this.forward, newUp))));
    this.right = normalize3(cross3(this.forward, newUp));
    this.up = newUp;

    // 9. Resolve walkable floor (procedural terrain + sparse castle voxels) & sea level
    const floorAlt = world.sampleWalkableFloorAltitude(this.pos64, 1.5);
    const currentAlt = rNow - this.cfg.radiusMeters;
    this.swimming = !this.flying && currentAlt < -0.4 && floorAlt < -0.4;

    if (currentAlt <= floorAlt + 0.04 && vRadial <= 0) {
      this.pos64 = scale3(this.up, this.cfg.radiusMeters + floorAlt);
      this.vel64 = sub3(this.vel64, scale3(this.up, dot3(this.vel64, this.up)));
      this.grounded = true;
    } else if (this.swimming && currentAlt < -0.35 && floorAlt < -0.4) {
      // Gentle water surface float
      const waterFloor = Math.max(floorAlt, -0.35);
      if (currentAlt < waterFloor) {
        this.pos64 = scale3(this.up, this.cfg.radiusMeters + waterFloor);
      }
      this.grounded = false;
    } else {
      this.grounded = false;
    }
  }

  getAltitudeMeters(): number {
    return length3(this.pos64) - this.cfg.radiusMeters;
  }
}
