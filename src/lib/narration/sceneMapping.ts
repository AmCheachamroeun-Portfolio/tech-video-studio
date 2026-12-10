import { NarrationValidationError, type NarrationIssue, type NormalizedNarration } from "./types";

export type SceneStart = { id: string; startsAtSegment?: string };

/**
 * Lets a storyboard say where its scenes begin ("this scene starts at segment p003"), for narration
 * exported without scene ids. Only ids are configured: every timestamp still comes from the package.
 *
 * When any scene sets `startsAtSegment`, the storyboard decides scene membership and replaces the
 * package's own sceneIds. Otherwise the narration is returned unchanged.
 */
export const assignScenesBySegment = (narration: NormalizedNarration, scenes: readonly SceneStart[]): NormalizedNarration => {
  const mapped = scenes.filter((s) => s.startsAtSegment !== undefined);
  if (mapped.length === 0) {
    return narration;
  }
  const issues: NarrationIssue[] = [];
  const starts: { id: string; index: number }[] = [];
  for (const scene of mapped) {
    const index = narration.segments.findIndex((s) => s.id === scene.startsAtSegment);
    const path = `scenes.${scene.id}.startsAtSegment`;
    if (index < 0) {
      issues.push({ severity: "error", code: "unknown-segment", path, message: `The narration has no segment "${scene.startsAtSegment}".` });
    } else if (starts.length > 0 && index <= starts[starts.length - 1].index) {
      issues.push({ severity: "error", code: "scene-order", path, message: "Scenes must start at later segments than the scene before them." });
    } else {
      starts.push({ id: scene.id, index });
    }
  }
  if (issues.length > 0) {
    throw new NarrationValidationError(`Storyboard does not match narration "${narration.projectId}"`, issues);
  }
  return {
    ...narration,
    // Segments before the first mapped one belong to it (the first scene starts at frame 0 anyway).
    segments: narration.segments.map((seg, i) => ({ ...seg, sceneId: (starts.filter((s) => s.index <= i).pop() ?? starts[0]).id })),
  };
};
