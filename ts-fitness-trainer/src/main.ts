import "./styles.css";
import { SquatAnalyzer } from "./core/squatAnalyzer";
import { HamstringCurlAnalyzer } from "./core/hamstringCurlAnalyzer";
import { HeelRaiseAnalyzer } from "./core/heelRaiseAnalyzer";
import { DemoAnimator } from "./ui/demoAnimator";
import type {
  AnalyzerResult,
  ExerciseAnalyzer,
  ExerciseType,
  Side
} from "./types/common";

function requireElement<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`Missing required element: ${id}`);
  }
  return element as T;
}

const videoEl = requireElement<HTMLVideoElement>("input-video");
const canvasEl = requireElement<HTMLCanvasElement>("output-canvas");
const canvasCtx = canvasEl.getContext("2d");
if (!canvasCtx) {
  throw new Error("Canvas 2D context is unavailable.");
}

const demoCanvas = requireElement<HTMLCanvasElement>("demo-canvas");
const demoAnimator = new DemoAnimator(demoCanvas);

const exerciseSelect = requireElement<HTMLSelectElement>("exercise-select");
const sideSelect = requireElement<HTMLSelectElement>("side-select");
const stateValue = requireElement<HTMLSpanElement>("state-value");
const correctValue = requireElement<HTMLSpanElement>("correct-value");
const incorrectValue = requireElement<HTMLSpanElement>("incorrect-value");
const angleValue = requireElement<HTMLSpanElement>("angle-value");
const feedbackList = requireElement<HTMLUListElement>("feedback-list");
const statusText = requireElement<HTMLSpanElement>("status-text");

const analyzers: Record<ExerciseType, ExerciseAnalyzer> = {
  squat: new SquatAnalyzer(),
  hamstring_curl: new HamstringCurlAnalyzer(),
  heel_raise: new HeelRaiseAnalyzer()
};

let activeExercise: ExerciseType = "squat";
let activeSide: Side = sideSelect.value === "right" ? "right" : "left";

exerciseSelect.addEventListener("change", (event) => {
  const target = event.target as HTMLSelectElement;
  const selected = target.value as ExerciseType;
  if (!analyzers[selected]) {
    return;
  }
  activeExercise = selected;
  demoAnimator.setExercise(activeExercise);
});

sideSelect.addEventListener("change", (event) => {
  const target = event.target as HTMLSelectElement;
  activeSide = target.value === "right" ? "right" : "left";
});

function getActiveAnalyzer(): ExerciseAnalyzer {
  return analyzers[activeExercise];
}

function updatePanel(result: AnalyzerResult): void {
  stateValue.textContent = result.state ?? "-";
  correctValue.textContent = String(result.correct);
  incorrectValue.textContent = String(result.incorrect);
  angleValue.textContent = result.metricsText;

  feedbackList.innerHTML = "";
  const messages = result.feedback.length ? result.feedback : ["Form looks stable"];
  messages.slice(0, 4).forEach((message) => {
    const item = document.createElement("li");
    item.textContent = message;
    feedbackList.appendChild(item);
  });
}

function drawCanvasText(result: AnalyzerResult): void {
  canvasCtx.fillStyle = "#f5f5f5";
  canvasCtx.font = "18px ui-monospace, Menlo, Consolas, monospace";
  canvasCtx.fillText(`Exercise: ${activeExercise}`, 16, 30);
  canvasCtx.fillText(`State: ${result.state ?? "-"}`, 16, 56);
  canvasCtx.fillStyle = "#7dff7d";
  canvasCtx.fillText(`Correct: ${result.correct}`, 16, 84);
  canvasCtx.fillStyle = "#ff8f8f";
  canvasCtx.fillText(`Incorrect: ${result.incorrect}`, 16, 112);

  const messages = result.feedback.length ? result.feedback : ["Form looks stable"];
  canvasCtx.fillStyle = "#ffd36b";
  messages.slice(0, 3).forEach((message, index) => {
    canvasCtx.fillText(message, 16, 146 + index * 24);
  });
}

function onResults(results: PoseResults): void {
  const width = results.image.width;
  const height = results.image.height;

  if (canvasEl.width !== width || canvasEl.height !== height) {
    canvasEl.width = width;
    canvasEl.height = height;
  }

  canvasCtx.save();
  canvasCtx.clearRect(0, 0, width, height);
  canvasCtx.drawImage(results.image, 0, 0, width, height);

  const analyzer = getActiveAnalyzer();
  let result: AnalyzerResult;
  if (!results.poseLandmarks || results.poseLandmarks.length === 0) {
    result = analyzer.processNoPose();
  } else {
    window.drawConnectors(canvasCtx, results.poseLandmarks, window.POSE_CONNECTIONS, {
      color: "#34d399",
      lineWidth: 2
    });
    window.drawLandmarks(canvasCtx, results.poseLandmarks, {
      color: "#f3f4f6",
      lineWidth: 1,
      radius: 2
    });
    result = analyzer.process(results.poseLandmarks, width, height, activeSide);
  }

  drawCanvasText(result);
  updatePanel(result);
  canvasCtx.restore();
}

async function startApp(): Promise<void> {
  demoAnimator.setExercise(activeExercise);
  demoAnimator.start();

  const pose = new window.Pose({
    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`
  });

  pose.setOptions({
    modelComplexity: 1,
    smoothLandmarks: true,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
  });

  pose.onResults(onResults);

  const camera = new window.Camera(videoEl, {
    onFrame: async () => {
      await pose.send({ image: videoEl });
    },
    width: 960,
    height: 540
  });

  await camera.start();
  statusText.textContent = "Camera running";
}

startApp().catch((error: Error) => {
  statusText.textContent = "Camera failed to start";
  feedbackList.innerHTML = "";
  const item = document.createElement("li");
  item.textContent = `Error: ${error.message}`;
  feedbackList.appendChild(item);
});
