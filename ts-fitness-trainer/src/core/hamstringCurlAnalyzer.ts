import { angleBetweenPoints, pixelPoint } from "../utils/geometry";
import type {
  AnalyzerResult,
  ExerciseAnalyzer,
  PoseLandmark,
  Side
} from "../types/common";

const LANDMARK = {
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
  LEFT_TOE: 31,
  RIGHT_TOE: 32
} as const;

type CurlPhase = "extended" | "mid" | "curl";

function getCurlPhase(kneeAngle: number): CurlPhase {
  if (kneeAngle < 138) {
    return "curl";
  }
  if (kneeAngle > 160) {
    return "extended";
  }
  return "mid";
}

const ALIGN_HEEL_MAX_LEG_RATIO = 0.45;
const ALIGN_TOE_MAX_LEG_RATIO = 0.7;
const MIN_REP_ANGLE_DELTA = 12;
const MIN_CURL_FRAMES = 2;

export class HamstringCurlAnalyzer implements ExerciseAnalyzer {
  private correct = 0;
  private incorrect = 0;
  private prevPhase: CurlPhase = "extended";
  private repActive = false;
  private repStartKneeAngle = 180;
  private repMinKneeAngle = 180;
  private repCurlFrames = 0;
  private repSawPeak = false;
  private repSawAlignedAtPeak = false;

  processNoPose(): AnalyzerResult {
    return {
      state: null,
      angles: { torso: 0, hipKnee: 0, kneeAnkle: 0 },
      metricsText: "Knee flex: 0.0 | Heel-Knee X: 0.0 | Toe-Knee X: 0.0",
      feedback: ["No pose detected"],
      correct: this.correct,
      incorrect: this.incorrect
    };
  }

  process(
    landmarks: PoseLandmark[],
    frameWidth: number,
    frameHeight: number,
    side: Side
  ): AnalyzerResult {
    const leftHip = pixelPoint(landmarks, LANDMARK.LEFT_HIP, frameWidth, frameHeight);
    const rightHip = pixelPoint(landmarks, LANDMARK.RIGHT_HIP, frameWidth, frameHeight);
    const leftKnee = pixelPoint(landmarks, LANDMARK.LEFT_KNEE, frameWidth, frameHeight);
    const rightKnee = pixelPoint(landmarks, LANDMARK.RIGHT_KNEE, frameWidth, frameHeight);
    const leftAnkle = pixelPoint(landmarks, LANDMARK.LEFT_ANKLE, frameWidth, frameHeight);
    const rightAnkle = pixelPoint(landmarks, LANDMARK.RIGHT_ANKLE, frameWidth, frameHeight);
    const leftToe = pixelPoint(landmarks, LANDMARK.LEFT_TOE, frameWidth, frameHeight);
    const rightToe = pixelPoint(landmarks, LANDMARK.RIGHT_TOE, frameWidth, frameHeight);

    const leftKneeAngle = angleBetweenPoints(leftHip, leftAnkle, leftKnee);
    const rightKneeAngle = angleBetweenPoints(rightHip, rightAnkle, rightKnee);

    const leftFlex = 180 - leftKneeAngle;
    const rightFlex = 180 - rightKneeAngle;

    let useRight = rightFlex > leftFlex;
    if (Math.abs(rightFlex - leftFlex) < 8) {
      useRight = side === "right";
    }

    const activeKnee = useRight ? rightKnee : leftKnee;
    const activeAnkle = useRight ? rightAnkle : leftAnkle;
    const activeToe = useRight ? rightToe : leftToe;
    const activeKneeAngle = useRight ? rightKneeAngle : leftKneeAngle;
    const activeFlex = 180 - activeKneeAngle;

    const shankLen = Math.max(
      1,
      Math.hypot(activeAnkle.x - activeKnee.x, activeAnkle.y - activeKnee.y)
    );
    const heelKneeXNorm = Math.abs(activeAnkle.x - activeKnee.x) / frameWidth;
    const toeKneeXNorm = Math.abs(activeToe.x - activeKnee.x) / frameWidth;
    const heelKneeXLegRatio = Math.abs(activeAnkle.x - activeKnee.x) / shankLen;
    const toeKneeXLegRatio = Math.abs(activeToe.x - activeKnee.x) / shankLen;
    const alignmentGood =
      heelKneeXLegRatio <= ALIGN_HEEL_MAX_LEG_RATIO &&
      toeKneeXLegRatio <= ALIGN_TOE_MAX_LEG_RATIO;

    const phase = getCurlPhase(activeKneeAngle);

    if (!this.repActive && this.prevPhase === "extended" && phase !== "extended") {
      this.repActive = true;
      this.repStartKneeAngle = activeKneeAngle;
      this.repMinKneeAngle = activeKneeAngle;
      this.repCurlFrames = 0;
      this.repSawPeak = false;
      this.repSawAlignedAtPeak = false;
    }

    if (this.repActive) {
      this.repMinKneeAngle = Math.min(this.repMinKneeAngle, activeKneeAngle);
    }

    if (this.repActive && phase === "curl") {
      this.repSawPeak = true;
      this.repCurlFrames += 1;
      if (alignmentGood) {
        this.repSawAlignedAtPeak = true;
      }
    }

    if (phase === "extended" && this.repActive && this.prevPhase !== "extended") {
      const repAngleDelta = this.repStartKneeAngle - this.repMinKneeAngle;
      const goodRep =
        this.repSawPeak &&
        this.repSawAlignedAtPeak &&
        this.repCurlFrames >= MIN_CURL_FRAMES &&
        repAngleDelta >= MIN_REP_ANGLE_DELTA;
      const likelyAttempt = this.repSawPeak || repAngleDelta >= MIN_REP_ANGLE_DELTA * 0.7;

      if (goodRep) {
        this.correct += 1;
      } else if (likelyAttempt) {
        this.incorrect += 1;
      }
      this.repActive = false;
      this.repStartKneeAngle = 180;
      this.repMinKneeAngle = 180;
      this.repCurlFrames = 0;
      this.repSawPeak = false;
      this.repSawAlignedAtPeak = false;
    }

    const feedback: string[] = [];
    if (phase === "curl") {
      if (alignmentGood) {
        feedback.push("Good alignment at curl peak");
      } else {
        feedback.push("Bring heel and toe in line with knee");
      }
    } else if (phase === "extended") {
      feedback.push("Curl your heel toward your glute");
    } else {
      feedback.push("Finish the curl, then return to full extension");
    }
    if (this.repActive && phase !== "extended") {
      const repAngleDelta = this.repStartKneeAngle - this.repMinKneeAngle;
      if (repAngleDelta < MIN_REP_ANGLE_DELTA) {
        feedback.push("Curl higher before returning down");
      }
    }

    this.prevPhase = phase;

    return {
      state: phase,
      angles: {
        torso: activeFlex,
        hipKnee: heelKneeXNorm * 100,
        kneeAnkle: toeKneeXNorm * 100
      },
      metricsText: `Knee flex: ${activeFlex.toFixed(1)} | Heel-Knee X: ${(heelKneeXNorm * 100).toFixed(1)}% | Toe-Knee X: ${(toeKneeXNorm * 100).toFixed(1)}%`,
      feedback,
      correct: this.correct,
      incorrect: this.incorrect
    };
  }
}
