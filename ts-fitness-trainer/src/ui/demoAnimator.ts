import type { ExerciseType, Point } from "../types/common";

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function drawJoint(ctx: CanvasRenderingContext2D, p: Point): void {
  ctx.beginPath();
  ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawSegment(ctx: CanvasRenderingContext2D, a: Point, b: Point): void {
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

export class DemoAnimator {
  private ctx: CanvasRenderingContext2D;
  private exercise: ExerciseType = "squat";
  private rafId: number | null = null;
  private startTime = 0;

  constructor(private canvas: HTMLCanvasElement) {
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Demo canvas context is unavailable.");
    }
    this.ctx = context;
  }

  setExercise(exercise: ExerciseType): void {
    this.exercise = exercise;
  }

  start(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    this.startTime = performance.now();
    const loop = (timestamp: number) => {
      this.render((timestamp - this.startTime) / 1000);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  private render(t: number): void {
    const w = this.canvas.width;
    const h = this.canvas.height;
    const phase = (Math.sin(t * 2.4) + 1) / 2;

    this.ctx.clearRect(0, 0, w, h);
    this.ctx.fillStyle = "#0b1324";
    this.ctx.fillRect(0, 0, w, h);

    this.ctx.strokeStyle = "#334155";
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(18, h - 26);
    this.ctx.lineTo(w - 18, h - 26);
    this.ctx.stroke();

    this.ctx.fillStyle = "#9ca3af";
    this.ctx.font = "14px ui-monospace, Menlo, Consolas, monospace";
    this.ctx.fillText("Good Rep Demo", 16, 20);

    if (this.exercise === "squat") {
      this.drawSquat(phase, w, h);
      return;
    }
    if (this.exercise === "hamstring_curl") {
      this.drawHamstringCurl(phase, w, h);
      return;
    }
    this.drawHeelRaise(phase, w, h);
  }

  private drawBody(baseColor = "#e5e7eb"): void {
    this.ctx.strokeStyle = baseColor;
    this.ctx.fillStyle = baseColor;
    this.ctx.lineWidth = 3;
  }

  private drawSquat(phase: number, w: number, h: number): void {
    this.drawBody();
    const ankle: Point = { x: w * 0.56, y: h - 26 };
    const knee: Point = { x: lerp(w * 0.53, w * 0.5, phase), y: h - 74 };
    const hip: Point = { x: lerp(w * 0.5, w * 0.44, phase), y: lerp(h - 122, h - 88, phase) };
    const shoulder: Point = { x: lerp(w * 0.49, w * 0.41, phase), y: hip.y - 58 };
    const head: Point = { x: shoulder.x, y: shoulder.y - 22 };

    drawSegment(this.ctx, head, shoulder);
    drawSegment(this.ctx, shoulder, hip);
    drawSegment(this.ctx, hip, knee);
    drawSegment(this.ctx, knee, ankle);
    drawJoint(this.ctx, shoulder);
    drawJoint(this.ctx, hip);
    drawJoint(this.ctx, knee);
    drawJoint(this.ctx, ankle);
    drawJoint(this.ctx, head);
  }

  private drawHamstringCurl(phase: number, w: number, h: number): void {
    this.drawBody();
    const hip: Point = { x: w * 0.5, y: h - 118 };
    const shoulder: Point = { x: w * 0.5, y: h - 178 };
    const head: Point = { x: shoulder.x, y: shoulder.y - 22 };

    const stanceKnee: Point = { x: w * 0.48, y: h - 74 };
    const stanceAnkle: Point = { x: w * 0.48, y: h - 26 };

    const curlKnee: Point = { x: w * 0.54, y: h - 78 };
    const curlAnkle: Point = {
      x: lerp(w * 0.56, w * 0.47, phase),
      y: lerp(h - 28, h - 92, phase)
    };

    drawSegment(this.ctx, head, shoulder);
    drawSegment(this.ctx, shoulder, hip);
    drawSegment(this.ctx, hip, stanceKnee);
    drawSegment(this.ctx, stanceKnee, stanceAnkle);
    drawSegment(this.ctx, hip, curlKnee);
    drawSegment(this.ctx, curlKnee, curlAnkle);
    drawJoint(this.ctx, head);
    drawJoint(this.ctx, shoulder);
    drawJoint(this.ctx, hip);
    drawJoint(this.ctx, stanceKnee);
    drawJoint(this.ctx, stanceAnkle);
    drawJoint(this.ctx, curlKnee);
    drawJoint(this.ctx, curlAnkle);
  }

  private drawHeelRaise(phase: number, w: number, h: number): void {
    this.drawBody();
    const bodyRise = phase * 20;
    const heelLift = phase * 16;

    const hip: Point = { x: w * 0.5, y: h - 118 - bodyRise };
    const shoulder: Point = { x: w * 0.5, y: h - 178 - bodyRise };
    const head: Point = { x: shoulder.x, y: shoulder.y - 22 };
    const kneeL: Point = { x: w * 0.47, y: h - 74 - bodyRise };
    const kneeR: Point = { x: w * 0.53, y: h - 74 - bodyRise };
    const ankleL: Point = { x: w * 0.47, y: h - 26 - bodyRise };
    const ankleR: Point = { x: w * 0.53, y: h - 26 - bodyRise };
    const toeL: Point = { x: w * 0.49, y: h - 26 };
    const toeR: Point = { x: w * 0.55, y: h - 26 };
    const heelL: Point = { x: w * 0.45, y: h - 26 - heelLift };
    const heelR: Point = { x: w * 0.51, y: h - 26 - heelLift };

    drawSegment(this.ctx, head, shoulder);
    drawSegment(this.ctx, shoulder, hip);
    drawSegment(this.ctx, hip, kneeL);
    drawSegment(this.ctx, hip, kneeR);
    drawSegment(this.ctx, kneeL, ankleL);
    drawSegment(this.ctx, kneeR, ankleR);
    drawSegment(this.ctx, heelL, toeL);
    drawSegment(this.ctx, heelR, toeR);

    drawJoint(this.ctx, head);
    drawJoint(this.ctx, shoulder);
    drawJoint(this.ctx, hip);
    drawJoint(this.ctx, kneeL);
    drawJoint(this.ctx, kneeR);
    drawJoint(this.ctx, ankleL);
    drawJoint(this.ctx, ankleR);
  }
}
