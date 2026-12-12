import { CanvasTexture, SRGBColorSpace } from "three";
import { FACE_COLS, FACE_ROWS, faceCells, type Expression } from "./expressions";

const CELL = 20;

/** Draws expressions onto the screen texture; redraws only when the face actually changes. */
export class FaceScreen {
  readonly texture: CanvasTexture;
  private readonly ctx: CanvasRenderingContext2D | null;
  private key = "";

  constructor(private readonly ink: string) {
    const canvas = document.createElement("canvas");
    canvas.width = FACE_COLS * CELL;
    canvas.height = FACE_ROWS * CELL;
    this.ctx = canvas.getContext("2d");
    this.texture = new CanvasTexture(canvas);
    this.texture.colorSpace = SRGBColorSpace;
    this.show("idle");
  }

  show(expression: Expression, frame = 0): void {
    const key = `${expression}:${frame}`;
    if (key === this.key || !this.ctx) return;
    this.key = key;
    const ctx = this.ctx;
    ctx.fillStyle = "#030605";
    ctx.fillRect(0, 0, FACE_COLS * CELL, FACE_ROWS * CELL);
    ctx.fillStyle = this.ink;
    ctx.shadowColor = this.ink;
    ctx.shadowBlur = 9;
    for (const [c, r] of faceCells(expression, frame)) {
      ctx.beginPath();
      ctx.roundRect(c * CELL + 2, r * CELL + 2, CELL - 4, CELL - 4, 4);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    this.texture.needsUpdate = true;
  }

  dispose(): void {
    this.texture.dispose();
  }
}
