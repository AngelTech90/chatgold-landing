import {
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from "three";
import type { SceneEnv } from "../types";

// New component: the bank. A vault door whose wheel turns while the statement is searched,
// a column of statement rows where the matching movement lights up, and a status halo:
// green when the bank shows the money, red when it does not add up.

export const LEDGER_ROWS = 6;
/** The statement row that holds the customer's transfer. */
export const MATCH_ROW = 3;

export type VaultSignal = "idle" | "search" | "match" | "flag";

export interface BankVault {
  group: Group;
  /** Where the laser link lands, in vault space. */
  hub: Vector3;
  update(seconds: number, signal: VaultSignal, progress: number): void;
}

export function buildBankVault(env: SceneEnv): BankVault {
  const { palette } = env;
  const hi = env.budget.detail === "high";
  const steel = new MeshStandardMaterial({ color: palette.steel, roughness: 0.35, metalness: 0.2 });
  const dark = new MeshStandardMaterial({ color: palette.steelDark, roughness: 0.5, metalness: 0.15 });
  const halo = new MeshStandardMaterial({ color: palette.accent, emissive: palette.accent, emissiveIntensity: 0.3 });
  const group = new Group();

  const door = new Group();
  const slab = new Mesh(new CylinderGeometry(0.5, 0.5, 0.16, hi ? 48 : 28), dark);
  slab.rotation.x = Math.PI / 2;
  const plate = new Mesh(new CylinderGeometry(0.4, 0.4, 0.04, hi ? 48 : 28), steel);
  plate.rotation.x = Math.PI / 2;
  plate.position.z = 0.09;
  const rim = new Mesh(new TorusGeometry(0.5, 0.035, 10, hi ? 56 : 32), steel);
  rim.position.z = 0.05;
  door.add(slab, plate, rim);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const bolt = new Mesh(new CylinderGeometry(0.024, 0.024, 0.04, 10), dark);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(Math.cos(a) * 0.33, Math.sin(a) * 0.33, 0.115);
    door.add(bolt);
  }
  const wheel = new Group();
  wheel.position.z = 0.15;
  wheel.add(new Mesh(new TorusGeometry(0.2, 0.02, 8, 32), steel));
  for (let i = 0; i < 3; i++) {
    const spoke = new Mesh(new BoxGeometry(0.42, 0.03, 0.03), steel);
    spoke.rotation.z = (i / 3) * Math.PI;
    wheel.add(spoke);
  }
  wheel.add(new Mesh(new SphereGeometry(0.05, 14, 12), halo));
  door.add(wheel);
  const ring = new Mesh(new TorusGeometry(0.6, 0.012, 8, hi ? 64 : 40), halo);
  door.add(ring);
  door.position.y = 1.02;
  group.add(door);

  const stand = new Mesh(new CylinderGeometry(0.2, 0.34, 0.5, 20), dark);
  stand.position.set(0, 0.25, -0.02);
  group.add(stand);

  // Statement rows floating beside the door.
  const rows: MeshStandardMaterial[] = [];
  const ledger = new Group();
  ledger.position.set(-0.86, 1.02, 0.12);
  for (let i = 0; i < LEDGER_ROWS; i++) {
    const mat = new MeshStandardMaterial({ color: palette.steel, emissive: palette.accent, emissiveIntensity: 0 });
    const row = new Mesh(new BoxGeometry(i % 2 ? 0.26 : 0.34, 0.032, 0.02), mat);
    row.position.set(i % 2 ? -0.04 : 0, (LEDGER_ROWS / 2 - i - 0.5) * 0.075, 0);
    ledger.add(row);
    rows.push(mat);
  }
  group.add(ledger);

  return {
    group,
    hub: new Vector3(0, 1.02, 0.2),
    update(seconds, signal, progress) {
      const searching = signal === "search";
      wheel.rotation.z = searching ? -progress * Math.PI * 3 : wheel.rotation.z * 0.94;
      const colour = signal === "flag" ? palette.warn : signal === "match" ? palette.ok : palette.accent;
      halo.color.setHex(colour);
      halo.emissive.setHex(colour);
      halo.emissiveIntensity = signal === "idle" ? 0.25 : searching ? 0.5 + 0.4 * Math.sin(seconds * 9) : 1.8;
      ring.rotation.z = seconds * (searching ? 1.4 : 0.25);
      ring.scale.setScalar(signal === "match" || signal === "flag" ? 1 + 0.06 * Math.sin(seconds * 6) : 1);
      const cursor = Math.floor(progress * LEDGER_ROWS * 2.5) % LEDGER_ROWS;
      rows.forEach((mat, i) => {
        mat.emissive.setHex(colour);
        if (searching) mat.emissiveIntensity = i === cursor ? 1.4 : 0.05;
        else if (signal === "idle") mat.emissiveIntensity = 0.05;
        else mat.emissiveIntensity = i === MATCH_ROW ? 2.2 : 0.05;
      });
    },
  };
}

export interface Receipt {
  group: Group;
  /** Scan beam: position 0..1 down the paper, or null to hide it. */
  scan(position: number | null): void;
  /** Tint the paper when the payment is flagged. */
  flag(on: boolean): void;
}

/** The customer's receipt photo: generic lines, no bank marks. */
export function buildReceipt(env: SceneEnv): Receipt {
  const { palette } = env;
  const canvas = document.createElement("canvas");
  canvas.width = 150;
  canvas.height = 210;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#f6f7f2";
    ctx.fillRect(0, 0, 150, 210);
    ctx.fillStyle = "#1f2a33";
    ctx.fillRect(16, 16, 70, 14);
    ctx.fillStyle = "#9aa5ae";
    [48, 68, 88, 128, 148].forEach((y, i) => ctx.fillRect(16, y, i % 2 ? 84 : 112, 7));
    ctx.fillStyle = "#3d6a08";
    ctx.fillRect(16, 170, 96, 20);
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  const paper = new MeshStandardMaterial({ color: palette.paper, map, roughness: 0.85 });
  const group = new Group();
  const sheet = new Mesh(new BoxGeometry(0.3, 0.42, 0.012), [
    new MeshStandardMaterial({ color: palette.paper }),
    new MeshStandardMaterial({ color: palette.paper }),
    new MeshStandardMaterial({ color: palette.paper }),
    new MeshStandardMaterial({ color: palette.paper }),
    paper,
    new MeshStandardMaterial({ color: palette.paper }),
  ]);
  const beam = new Mesh(
    new BoxGeometry(0.36, 0.014, 0.03),
    new MeshBasicMaterial({ color: palette.accent, toneMapped: false }),
  );
  beam.visible = false;
  group.add(sheet, beam);
  return {
    group,
    scan(position) {
      beam.visible = position !== null;
      if (position !== null) beam.position.y = 0.2 - 0.4 * position;
    },
    flag(on) {
      paper.color.setHex(on ? 0xffd9a0 : palette.paper);
    },
  };
}
