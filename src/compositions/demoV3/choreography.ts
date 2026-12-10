import { Beat, fitDuration, phraseFrame } from "../../lib/beats";
import { CUES } from "./config";

/** A travelling packet: starts at `at`, arrives `travel` frames later. */
export type Trip = { at: number; travel: number; arrive: number };

const trip = (beat: Beat, at: number, preferred: number, hold: number): Trip => {
  const travel = fitDuration(beat, at, preferred, hold);
  return { at, travel, arrive: at + travel };
};

/**
 * Every event frame of the video, derived from the beats (and so from the narration). Pure data: the
 * tests check that each animation ends inside its own scene.
 */
export const planChoreography = (beats: readonly Beat[]) => {
  const [hook, request, process, response, takeaway] = beats;
  const requestTrip = trip(request, phraseFrame(request, CUES.requestSend), 34, 12);
  const queryTrip = trip(process, phraseFrame(process, CUES.query), 24, 40);
  const rowsTrip = trip(process, Math.max(queryTrip.arrive + 6, phraseFrame(process, CUES.rows)), 22, 24);
  const responseTrip = trip(response, phraseFrame(response, CUES.responseSend), 30, 24);
  const loopStarts = CUES.loop.map((f) => phraseFrame(takeaway, f));
  const loop = loopStarts.map((at, i) => trip(takeaway, at, i < loopStarts.length - 1 ? loopStarts[i + 1] - at : 18, 6));
  return {
    questionAt: phraseFrame(hook, CUES.question),
    requestLaneAt: phraseFrame(request, CUES.requestLane),
    request: requestTrip,
    query: queryTrip,
    rows: rowsTrip,
    recordsAt: rowsTrip.arrive - 4,
    jsonAt: phraseFrame(response, CUES.json) + 6,
    response: responseTrip,
    loop,
    apiTakeawayAt: phraseFrame(takeaway, CUES.apiTakeaway),
  };
};

export type Choreography = ReturnType<typeof planChoreography>;
