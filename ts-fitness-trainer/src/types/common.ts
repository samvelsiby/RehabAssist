export type Side = "left" | "right";
export type SquatState = "s1" | "s2" | "s3";
export type ExerciseType = "squat" | "hamstring_curl" | "heel_raise";

export interface Point {
  x: number;
  y: number;
}

export interface PoseLandmark {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

export interface Angles {
  torso: number;
  hipKnee: number;
  kneeAnkle: number;
}

export interface AnalyzerResult {
  state: string | null;
  angles: Angles;
  metricsText: string;
  feedback: string[];
  correct: number;
  incorrect: number;
}

export interface ExerciseAnalyzer {
  processNoPose(): AnalyzerResult;
  process(
    landmarks: PoseLandmark[],
    frameWidth: number,
    frameHeight: number,
    side: Side
  ): AnalyzerResult;
}
