import { pixelPoint } from "../utils/geometry";
import type {
  AnalyzerResult,
  ExerciseAnalyzer,
  PoseLandmark,
  Side
} from "../types/common";

const LANDMARK = {
  NOSE: 0,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
  LEFT_HEEL: 29,
  RIGHT_HEEL: 30,
  LEFT_TOE: 31,
  RIGHT_TOE: 32
} as const;

type RaisePhase = "lowered" | "rising";

export class HeelRaiseAnalyzer implements ExerciseAnalyzer {
  private correct = 0;
  private incorrect = 0;
  private prevPhase: RaisePhase = "lowered";
  private repActive = false;
  private repSawToeDrive = false;
  private repPeakLift = 0;
  private repRisingFrames = 0;
  private baselineNoseY: number | null = null;
  private baselineToeDelta: number | null = null;

  processNoPose(): AnalyzerResult {
    return {
      state: null,
      angles: { torso: 0, hipKnee: 0, kneeAnkle: 0 },
      metricsText: "Head rise: 0.0px | Toe flex: 0.0px | Heel lift: 0.0px",
      feedback: ["No pose detected"],
      correct: this.correct,
      incorrect: this.incorrect
    };
  }

  process(
    landmarks: PoseLandmark[],
    frameWidth: number,
    frameHeight: number,
    _side: Side
  ): AnalyzerResult {
    const nose = pixelPoint(landmarks, LANDMARK.NOSE, frameWidth, frameHeight);
    const leftAnkle = pixelPoint(landmarks, LANDMARK.LEFT_ANKLE, frameWidth, frameHeight);
    const rightAnkle = pixelPoint(landmarks, LANDMARK.RIGHT_ANKLE, frameWidth, frameHeight);
    const leftHeel = pixelPoint(landmarks, LANDMARK.LEFT_HEEL, frameWidth, frameHeight);
    const rightHeel = pixelPoint(landmarks, LANDMARK.RIGHT_HEEL, frameWidth, frameHeight);
    const leftToe = pixelPoint(landmarks, LANDMARK.LEFT_TOE, frameWidth, frameHeight);
    const rightToe = pixelPoint(landmarks, LANDMARK.RIGHT_TOE, frameWidth, frameHeight);

    const meanAnkleY = (leftAnkle.y + rightAnkle.y) / 2;
    const meanToeY = (leftToe.y + rightToe.y) / 2;
    const meanHeelY = (leftHeel.y + rightHeel.y) / 2;

    const toeDelta = meanToeY - meanAnkleY;
    const heelLift = meanToeY - meanHeelY;

    if (this.baselineNoseY === null || this.baselineToeDelta === null) {
      this.baselineNoseY = nose.y;
      this.baselineToeDelta = toeDelta;
    }

    const headRise = (this.baselineNoseY ?? nose.y) - nose.y;
    const toeFlexDelta = toeDelta - (this.baselineToeDelta ?? toeDelta);

    const riseThreshold = frameHeight * 0.009;
    const lowerThreshold = frameHeight * 0.004;
    const toeFlexThreshold = frameHeight * 0.003;
    const heelLiftThreshold = frameHeight * 0.006;

    const isRising = headRise > riseThreshold || heelLift > heelLiftThreshold;
    const isLowered = headRise < lowerThreshold && heelLift < heelLiftThreshold * 0.6;
    const toeDrive = toeFlexDelta > toeFlexThreshold || heelLift > heelLiftThreshold;

    const phase: RaisePhase = isRising ? "rising" : "lowered";

    if (phase === "rising" && this.prevPhase === "lowered") {
      this.repActive = true;
      this.repSawToeDrive = false;
      this.repPeakLift = 0;
      this.repRisingFrames = 0;
    }

    if (this.repActive && phase === "rising") {
      this.repRisingFrames += 1;
      this.repPeakLift = Math.max(this.repPeakLift, headRise);
      if (toeDrive) {
        this.repSawToeDrive = true;
      }
    }

    if (phase === "lowered" && this.repActive && this.prevPhase === "rising") {
      const reachedHeight = this.repPeakLift >= riseThreshold;
      const sustained = this.repRisingFrames >= 2;
      const likelyAttempt = reachedHeight || this.repRisingFrames >= 2;
      if (reachedHeight && sustained && this.repSawToeDrive) {
        this.correct += 1;
      } else if (likelyAttempt) {
        this.incorrect += 1;
      }
      this.repActive = false;
      this.repSawToeDrive = false;
      this.repPeakLift = 0;
      this.repRisingFrames = 0;
    }

    // Update baseline only while lowered so "head rise" remains meaningful.
    if (isLowered) {
      this.baselineNoseY = (this.baselineNoseY ?? nose.y) * 0.92 + nose.y * 0.08;
      this.baselineToeDelta = (this.baselineToeDelta ?? toeDelta) * 0.9 + toeDelta * 0.1;
    }

    const feedback: string[] = [];
    if (phase === "rising") {
      if (!toeDrive) {
        feedback.push("Drive through your toes as you rise");
      } else {
        feedback.push("Good toe drive");
      }
      if (headRise < riseThreshold * 1.15) {
        feedback.push("Rise a little taller");
      }
    } else {
      feedback.push("Lift up onto your toes");
    }

    this.prevPhase = phase;

    return {
      state: phase,
      angles: {
        torso: headRise,
        hipKnee: toeFlexDelta,
        kneeAnkle: heelLift
      },
      metricsText: `Head rise: ${headRise.toFixed(1)}px | Toe flex: ${toeFlexDelta.toFixed(1)}px | Heel lift: ${heelLift.toFixed(1)}px`,
      feedback,
      correct: this.correct,
      incorrect: this.incorrect
    };
  }
}
