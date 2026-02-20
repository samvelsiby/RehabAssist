declare global {
  interface PoseResults {
    image: HTMLVideoElement | HTMLCanvasElement;
    poseLandmarks?: Array<{
      x: number;
      y: number;
      z?: number;
      visibility?: number;
    }>;
  }

  interface PoseRunner {
    setOptions(options: {
      modelComplexity?: number;
      smoothLandmarks?: boolean;
      minDetectionConfidence?: number;
      minTrackingConfidence?: number;
    }): void;
    onResults(callback: (results: PoseResults) => void): void;
    send(input: { image: HTMLVideoElement | HTMLCanvasElement }): Promise<void>;
  }

  interface CameraRunner {
    start(): Promise<void>;
    stop?: () => void;
  }

  interface Window {
    Pose: new (config: { locateFile: (file: string) => string }) => PoseRunner;
    Camera: new (
      video: HTMLVideoElement,
      config: {
        onFrame: () => Promise<void>;
        width: number;
        height: number;
      }
    ) => CameraRunner;
    drawConnectors: (
      ctx: CanvasRenderingContext2D,
      landmarks: Array<{ x: number; y: number }>,
      connections: unknown,
      style?: { color?: string; lineWidth?: number }
    ) => void;
    drawLandmarks: (
      ctx: CanvasRenderingContext2D,
      landmarks: Array<{ x: number; y: number }>,
      style?: { color?: string; lineWidth?: number; radius?: number }
    ) => void;
    POSE_CONNECTIONS: unknown;
  }
}

export {};
