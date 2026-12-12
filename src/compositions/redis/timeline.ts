import type { Anchors } from "../csrVsSsr/timeline";
import { SEGMENT_IDS } from "../csrVsSsr/timeline";
import { paths } from "./geometry";

export const plan = (a: Anchors) => {
  const at = (n: number, f = 0) => a.at(SEGMENT_IDS[n - 1], f);
  const page = (n: number, i: number, f: number) =>
    a.page(SEGMENT_IDS[n - 1], i, f);
  const moves: {
    start: number;
    duration: number;
    link: keyof typeof paths;
    back: boolean;
    label: string;
  }[] = [];
  const send = (
    start: number,
    link: keyof typeof paths,
    label: string,
    back = false,
    duration = 34,
  ) => moves.push({ start, link, label, back, duration });
  const read = (start: number, d = 33) => {
    send(start, "web", "GET", false, d);
    send(start + d + 6, "db", "SQL", false, d);
    send(start + 2 * d + 14, "db", "Data", true, d);
    send(start + 3 * d + 20, "web", "OK", true, d);
  };
  // The opening traces one uncached request before Redis enters the diagram.
  send(at(1, 0.11), "web", "GET", false, 25);
  send(at(1, 0.21), "db", "SQL", false, 26);
  send(at(1, 0.31), "db", "Data", true, 26);
  send(at(1, 0.41), "web", "OK", true, 26);
  read(page(4, 1, 0.27) - 35);
  for (let t = page(4, 2, 0.56); t + 113 < at(6); t += 119) read(t, 23);
  send(at(7, 0.55) - 44, "db", "SQL");
  send(at(7, 0.55), "db", "Data", true);
  send(at(7, 0.68), "redis", "SET");
  const hit = (t: number) => {
    send(t, "web", "GET");
    send(t + 42, "redis", "GET");
    send(t + 86, "redis", "Data", true);
    send(t + 130, "web", "OK", true);
  };
  hit(at(8, 0.07));
  send(page(9, 1, 0.3) + 24, "web", "GET");
  send(page(9, 3, 0.85), "redis", "GET");
  send(at(10), "redis", "∅", true);
  const sql = page(10, 1, 0.3),
    store = page(10, 2, 0.56) + 24;
  send(sql, "db", "SQL");
  send(sql + 52, "db", "Data", true);
  send(store, "redis", "SET");
  send(page(10, 3, 0.88), "web", "OK", true);
  send(at(11, 0.12), "web", "GET");
  send(page(11, 1, 0.33), "redis", "GET");
  send(at(12), "redis", "Data", true);
  send(at(12, 0.3), "web", "OK", true);
  // Fit each hop into the new request phrase, before the price change.
  const change = page(14, 1, 0.44);
  const step = Math.floor((change - at(14) - 6) / 7);
  const refill = (
    i: number,
    link: keyof typeof paths,
    label: string,
    back = false,
  ) => send(at(14) + i * step, link, label, back, step - 4);
  refill(0, "web", "GET");
  refill(1, "redis", "GET");
  refill(2, "redis", "∅", true);
  refill(3, "db", "SQL");
  refill(4, "db", "Data", true);
  refill(5, "redis", "SET");
  refill(6, "web", "OK", true);
  const update = page(14, 2, 0.6) + 18;
  send(update, "redis", "SET");
  send(page(14, 3, 0.8), "web", "OK", true);
  send(at(15, 0.54), "web", "POST");
  send(at(15, 0.7), "redis", "SET");
  send(at(15, 0.84), "web", "OK", true);
  send(at(16, 0.21), "redis", "SET");
  send(at(16, 0.42), "web", "OTP", true);
  const attempts = Array.from({ length: 6 }, (_, i) => at(17, 0.055) + i * 35);
  for (const t of attempts) {
    send(t, "web", "Try", false, 14);
    send(t + 17, "redis", "+1", false, 15);
  }
  read(at(22), 20);
  hit(page(22, 1, 0.4));
  hit(page(23, 1, 0.34));
  hit(at(25, 0.06));
  return {
    moves,
    at,
    page,
    store: store + 34,
    refresh: at(14) + 6 * step - 4,
    refreshedResponse: at(14) + 7 * step - 4,
    refillQuery: at(14) + 3 * step,
    outro: a.end("p025"),
    change,
    updated: update + 34,
    attempts,
  };
};
export type Plan = ReturnType<typeof plan>;
