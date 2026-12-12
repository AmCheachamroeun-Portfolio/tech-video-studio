import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import { TechVideo } from "../../components/layouts/TechVideo";
import { Presenter } from "../../components/presenter";
import { Window } from "../../components/web/Window";
import { ProductArt } from "../../components/web/products";
import { Txt } from "../../components/typography/Txt";
import {
  LaptopIllustration,
  ServerIllustration,
  DatabaseIllustration,
} from "../../components/diagrams/illustrations";
import { DataPacket } from "../../components/diagrams/flow";
import { useTheme } from "../../config/ThemeContext";
import { defaultPresenterKind } from "../../config/presenters";
import { progress, easings } from "../../lib/animation";
import { type Box, track } from "../../lib/keyframes";
import { resolveVideoSync } from "../../lib/resolve";
import type { TechVideoProps } from "../../types/video";
import { anchorsFrom } from "../csrVsSsr/timeline";
import { layout, paths } from "./geometry";
import { plan, type Plan } from "./timeline";

const row: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 16,
};
const place = ({ x, y, w, h, o }: Box): React.CSSProperties => ({
  position: "absolute",
  left: x,
  top: y,
  width: w,
  height: h,
  opacity: o,
});
const Empty = () => null;
export const RedisExplained: React.FC<TechVideoProps> = (props) => {
  const resolved = useMemo(
    () => props.resolved ?? resolveVideoSync(props.config),
    [props.config, props.resolved],
  );
  const story = useMemo(
    () => plan(anchorsFrom(resolved, props.config.fps)),
    [resolved, props.config.fps],
  );
  return (
    <TechVideo
      {...props}
      resolved={resolved}
      registry={{ stage: Empty }}
      overlay={<Stage story={story} presenter={props.presenter} />}
    />
  );
};

type Beat = [number, string];
const Line = ({
  beats,
  size = 42,
  color,
  mono = false,
}: {
  beats: Beat[];
  size?: number;
  color: string;
  mono?: boolean;
}) => {
  const f = useCurrentFrame();
  const [start, label] = beats.filter(([t]) => t <= f).pop() ?? [-20, ""];
  const next = beats.find(([t]) => t > f)?.[0] ?? Infinity;
  const p = progress(f, start, 14);
  return (
    <Txt
      size={size}
      mono={mono}
      weight={size > 55 ? 800 : 650}
      align="center"
      color={color}
      style={{
        opacity: p * Math.min(1, (next - f) / 7),
        transform: "translateY(" + (1 - p) * 10 + "px)",
      }}
    >
      {label}
    </Txt>
  );
};

const Stage = ({
  story,
  presenter = defaultPresenterKind,
}: {
  story: Plan;
  presenter: TechVideoProps["presenter"];
}) => {
  const { colors: c, fonts } = useTheme();
  const f = useCurrentFrame();
  const { at, page, moves, attempts, store, refresh, change, updated } = story;
  const since = (t: number, d = 18) => progress(f, t, d);
  const between = (a: number, b: number) => since(a) * (1 - since(b));
  const users = page(3, 1, 0.4),
    ram = page(6, 2, 0.8),
    session = page(15, 1, 0.33),
    otp = at(16),
    limit = at(17),
    compare = at(19);
  const expire = at(14) - 8,
    signed = at(15, 0.84) + 34,
    otpEnd = at(16, 0.84);
  const count = attempts.filter((t) => f >= t + 32).length;
  const wide = track(f, 0, [
    { at: at(9), to: 1 },
    { at: at(15), to: 0 },
    { at: session - 22, to: 1 },
    { at: compare, to: 0 },
  ]);
  const shown = between(page(1, 1, 0.3) + 48, at(3)) + since(ram);
  const dbOpacity =
    since(at(1, 0.15)) *
    (1 -
      0.62 *
        (between(at(11), expire) +
          between(session, compare) +
          between(page(22, 1, 0.4), at(24))));
  const card = (b: Box, tone: string, focus = 0): React.CSSProperties => ({
    ...place(b),
    ...row,
    flexDirection: "column",
    gap: 8,
    background: c.surface,
    border: "4px solid " + tone,
    borderRadius: 28,
    boxSizing: "border-box",
    boxShadow:
      "0 16px 36px rgba(" +
      c.shadow +
      ",.10),0 0 0 " +
      focus * 10 +
      "px " +
      tone +
      "22",
  });
  const pulse = (key: keyof typeof paths) =>
    Math.max(
      0,
      ...moves
        .filter((m) => m.link === key)
        .map((m) =>
          between(m.start + m.duration - 10, m.start + m.duration + 14),
        ),
    );
  const timer = (start: number, end: number) => {
    const p = progress(f, start, end - start, easings.linear);
    const seconds = Math.ceil(300 * (1 - p));
    return (
      <div
        style={{
          ...row,
          fontFamily: fonts.mono,
          fontSize: 40,
          color: c.amberInk,
        }}
      >
        <svg width="54" height="54" viewBox="0 0 54 54">
          <circle
            cx="27"
            cy="27"
            r="22"
            fill="none"
            stroke={c.amberTint}
            strokeWidth="8"
          />
          <circle
            cx="27"
            cy="27"
            r="22"
            fill="none"
            stroke={c.amber}
            strokeWidth="8"
            pathLength="1"
            strokeDasharray={1 - p + " 1"}
            transform="rotate(-90 27 27)"
          />
        </svg>
        {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
      </div>
    );
  };
  const ttl = page(13, 2, 0.55);
  const auth = f >= session && f < compare;
  const product = f >= at(3) && !auth;
  const price = f >= page(14, 3, 0.8) + 34 ? "$749" : "$799";
  const compareAt = at(20);
  const waiting =
    (f >= at(9) && f < page(10, 3, 0.88) + 34) ||
    (f >= at(11) && f < at(12, 0.3) + 34) ||
    (f >= expire && f < story.refreshedResponse);
  const contentOpacity = [at(3), session, otp, limit, compare].reduce(
    (value, t) => Math.min(value, f < t ? Math.min(1, (t - f) / 10) : since(t)),
    1,
  );
  const packetPath = (key: keyof typeof paths, back: boolean) => {
    const [a, b] = paths[key];
    const inset = 34 / (b.y - a.y);
    const points = [inset, 1 - inset].map((t) => ({
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
    }));
    return back ? points.reverse() : points;
  };
  const warm = at(7, 0.68) + 34;
  const activeMove = moves.find(
    (m) => f >= m.start && f < m.start + m.duration,
  );
  const heading: Beat[] = [
    [-20, "Why Redis?"],
    [users, "1,000 shoppers"],
    [page(4, 2, 0.56), "Without a cache"],
    [at(6), "Can we reuse data?"],
    [ram, "Redis"],
    [at(8), "Caching"],
    [at(9), "First visit"],
    [at(10, 0.19), "Cache Miss"],
    [at(11), "Same product"],
    [page(11, 2, 0.86), "Cache Hit"],
    [at(13), "What if prices change?"],
    [page(13, 1, 0.28), "TTL · Time to Live"],
    [expire, "After expiry"],
    [change, "Price update"],
    [at(15), "Beyond caching"],
    [session, "Session storage"],
    [otp, "One-time code"],
    [limit, "Rate limiting"],
    [compare, "Replace the database?"],
    [compareAt, "RAM vs disk"],
    [page(21, 1, 0.34), "Working together"],
    [at(23), "Redis in memory"],
    [at(24), "Beyond caching"],
    [at(25), "Do you need Redis?"],
    [page(25, 1, 0.62), "Choose for your app"],
  ];
  return (
    <>
      <div style={{ position: "absolute", top: 229, left: 72, width: 880 }}>
        <Line beats={heading} size={62} color={c.ink} />
      </div>
      <svg
        width="1080"
        height="1100"
        style={{ position: "absolute", top: 0, left: 0 }}
      >
        {Object.entries(paths).map(([key, [a, b]]) => (
          <line
            key={key}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke={
              key === "redis" ? c.error : key === "db" ? c.blue : c.emerald
            }
            opacity={
              0.58 *
              (key === "redis"
                ? shown
                : key === "db"
                  ? dbOpacity
                  : since(at(1, 0.06)))
            }
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray="8 14"
            strokeDashoffset={
              activeMove?.link === key
                ? (activeMove.back ? 1 : -1) * (f - activeMove.start) * 1.6
                : 0
            }
          />
        ))}
      </svg>
      <div
        style={{
          ...place(layout.side),
          ...row,
          flexDirection: "column",
          opacity: between(compareAt, at(22) - 20),
        }}
      >
        {f < at(21) ? (
          <>
            <Txt size={38} weight={650}>
              Cost per GB
            </Txt>
            {["RAM", "Disk"].map((name, i) => (
              <div
                key={name}
                style={{
                  ...row,
                  width: 285,
                  justifyContent: "flex-start",
                  opacity: since(compareAt + i * 38),
                }}
              >
                <Txt size={38} style={{ width: 98 }}>
                  {name}
                </Txt>
                <Txt size={38} weight={700} color={i ? c.blue : c.amberInk}>
                  {i ? "Lower" : "Higher"}
                </Txt>
              </div>
            ))}
          </>
        ) : (
          <>
            <Txt size={38} weight={650}>
              Redis
            </Txt>
            <svg width={190} height={60}>
              <path stroke={c.line} strokeWidth={6} d="M95 0V60" />
              <circle
                cx={95}
                cy={8 + (44 * ((f - at(21)) % 65)) / 65}
                r={8}
                fill={c.error}
              />
            </svg>
            <Txt size={38} color={c.blue}>
              Persistence
            </Txt>
          </>
        )}
      </div>
      <Window
        box={{ ...layout.web, w: 552 + 328 * wide, o: since(-8) }}
        url={
          auth
            ? "shop.example/account"
            : product
              ? "shop.example/iphone"
              : "shop.example"
        }
        focus={pulse("web")}
      >
        <div
          style={{
            ...row,
            height: "100%",
            opacity: contentOpacity,
            fontFamily: fonts.latin,
            color: c.ink,
            fontSize: 40,
            fontWeight: 600,
          }}
        >
          {!product && !auth ? (
            <>
              <LaptopIllustration size={84} accent="blue" />
              Website
            </>
          ) : auth ? (
            f < otp ? (
              <>
                <span style={{ color: c.inkSoft }}>alex@example.com</span>
                <span
                  style={{
                    background: c.emeraldInk,
                    color: c.surface,
                    padding: "14px 22px",
                    borderRadius: 16,
                  }}
                >
                  {f < signed ? "Sign in" : "Signed in ✓"}
                </span>
              </>
            ) : f < limit ? (
              <>
                <span>Verify</span>
                {Array.from("381604").map((digit, i) => (
                  <span
                    key={i}
                    style={{
                      ...row,
                      width: 64,
                      height: 82,
                      borderRadius: 14,
                      background: c.backgroundAlt,
                      color: c.emeraldInk,
                      opacity:
                        f >= otpEnd ? 0.25 : since(at(16, 0.42) + 34 + i * 6),
                    }}
                  >
                    {digit}
                  </span>
                ))}
              </>
            ) : (
              <>
                <span>Sign in</span>
                {Array.from({ length: 6 }, (_, i) => (
                  <span
                    key={i}
                    style={{
                      ...row,
                      width: 64,
                      height: 64,
                      borderRadius: 32,
                      background:
                        i >= count ? c.inkTint : i === 5 ? c.error : c.emerald,
                      color: i >= count ? c.inkSoft : c.surface,
                    }}
                  >
                    {i === 5 && count === 6 ? "×" : i + 1}
                  </span>
                ))}
              </>
            )
          ) : (
            <>
              <div
                style={{
                  transform: "scale(" + (0.82 + 0.18 * since(at(3), 26)) + ")",
                }}
              >
                <ProductArt kind="phone" size={138} />
              </div>
              <div>
                iPhone
                <Txt size={38} tone="soft">
                  {waiting ? "Loading" : "128 GB"}
                </Txt>
              </div>
              <Txt size={46} weight={750} color={c.emeraldInk}>
                {waiting ? "…" : price}
              </Txt>
              {wide > 0.95 && (
                <Txt size={38} tone="soft">
                  {f < at(11) ? "User 1" : f < expire ? "User 2" : "Store"}
                </Txt>
              )}
            </>
          )}
        </div>
      </Window>
      <div
        style={{
          ...place(layout.side),
          ...row,
          flexDirection: "column",
          opacity: between(users, at(5) - 22),
        }}
      >
        <svg width="292" height="128">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g
              key={i}
              fill={i % 2 ? c.blue : c.emerald}
              opacity={since(users + i * 7)}
              transform={
                "translate(" +
                (46 + (i % 3) * 98) +
                " " +
                (17 + Math.floor(i / 3) * 66) +
                ")"
              }
            >
              <circle r="15" />
              <path d="M-28 41 Q-27 17 0 17 Q27 17 28 41Z" />
            </g>
          ))}
        </svg>
        <Txt size={40} weight={700}>
          Same item
        </Txt>
      </div>
      <div
        style={{
          ...place(layout.side),
          ...row,
          flexDirection: "column",
          opacity: between(at(7, 0.35), at(9) - 22),
        }}
      >
        <div
          style={{
            ...row,
            border: "4px solid " + c.error,
            padding: 12,
            borderRadius: 14,
            gap: 8,
          }}
        >
          {Array.from({ length: 6 }, (_, i) => (
            <div
              key={i}
              style={{
                width: 30,
                height: 65,
                borderRadius: 5,
                background: c.error,
                opacity: 0.18 + 0.82 * since(at(7, 0.38) + i * 18),
              }}
            />
          ))}
        </div>
        <Txt size={44} weight={700}>
          RAM
        </Txt>
      </div>
      <div
        style={{
          ...card(layout.backend, c.emerald),
          flexDirection: "row",
          opacity: since(at(1, 0.06)),
        }}
      >
        <ServerIllustration size={84} frame={f} active />
        <Txt size={45} weight={700}>
          Backend
        </Txt>
      </div>
      <div
        style={{
          ...card(layout.redis, c.error, pulse("redis")),
          opacity: shown,
          transform: "translateY(" + (1 - shown) * 22 + "px)",
        }}
      >
        <div style={row}>
          <svg width="76" height="66">
            {[2, 1, 0].map((i) => (
              <path
                key={i}
                d="M3 17 L38 2 L73 17 L38 32Z"
                transform={"translate(0 " + i * 15 + " )"}
                fill={c.error}
                stroke={c.surface}
                strokeWidth="3"
              />
            ))}
          </svg>
          <Txt size={46} weight={750}>
            Redis
          </Txt>
        </div>
        {f >= ttl && f < expire ? (
          timer(ttl + 30, expire)
        ) : f >= at(16, 0.21) + 34 && f < otpEnd ? (
          timer(at(16, 0.48), otpEnd)
        ) : (
          <Line
            size={38}
            color={f >= change && f < updated ? c.amberInk : c.ink}
            beats={[
              [0, "Why?"],
              [ram, "In memory"],
              [warm, "iPhone · $799"],
              [at(9), "Empty"],
              [at(10) + 34, "Key missing"],
              [store, "iPhone · $799"],
              [expire, "Expired"],
              [refresh, "iPhone · $799"],
              [updated, "iPhone · $749"],
              [session, "No session"],
              [at(15, 0.7) + 34, "session:alex"],
              [otp, "Temporary"],
              [otpEnd, "Expired"],
              [limit, "Counter"],
              ...attempts.map(
                (t, i): Beat => [
                  t + 32,
                  i === 0 ? "1 attempt" : i + 1 + " attempts",
                ],
              ),
              [compare, "Memory"],
              [compareAt, "RAM"],
              [page(21, 1, 0.34), "Cached copy"],
              [at(22), "iPhone · $749"],
              [at(24), "Short-lived data"],
              [at(25), "Optional cache"],
            ]}
          />
        )}
      </div>
      <div
        style={{ ...card(layout.db, c.blue, pulse("db")), opacity: dbOpacity }}
      >
        <div style={row}>
          <DatabaseIllustration size={78} accent="blue" />
          <Txt size={44} weight={750}>
            Database
          </Txt>
        </div>
        <Line
          size={38}
          color={c.blue}
          beats={[
            [0, "Product data"],
            [at(3), "iPhone · $799"],
            [at(5), "More queries"],
            [at(6), "iPhone · $799"],
            [at(11), "Idle"],
            [expire, "iPhone · $799"],
            [change, "iPhone · $749"],
            [session, "Idle"],
            [compare, "Product data"],
            [compareAt, "Disk"],
            [page(21, 2, 0.75), "PostgreSQL"],
            [at(22), "Source of truth"],
          ]}
        />
      </div>
      {moves.map(({ start, duration, link, back, label }, i) =>
        f < start - 4 || f > start + duration + 8 ? null : (
          <DataPacket
            key={i}
            points={packetPath(link, back)}
            start={start}
            duration={duration}
            label={back ? "↑" + label : label + "↓"}
            width={132}
            height={58}
            kind={
              label === "∅"
                ? "token"
                : back || label === "SET"
                  ? "response"
                  : "request"
            }
          />
        ),
      )}
      <div style={{ ...place(layout.footer), ...row }}>
        <Line
          color={c.emeraldInk}
          size={40}
          beats={[
            [at(1, 0.1), "One request for product data"],
            [page(1, 1, 0.3), "We already have a database…"],
            [at(2), "Where does Redis fit?"],
            [at(3), "One product page"],
            [at(4), "Request → Query → Response"],
            [page(4, 2, 0.56), "The same query can repeat"],
            [page(5, 2, 0.62), "More work can slow the app"],
            [at(6), "Keep a copy closer?"],
            [at(7), "In-Memory Data Store"],
            [warm, "product:iphone → $799"],
            [at(8), "Reuse a copy of the product"],
            [page(8, 1, 0.68), "Caching is one use of Redis"],
            [at(9), "User 1 opens the product"],
            [page(9, 3, 0.85), "Check product:iphone"],
            [at(10), "No cached copy"],
            [page(10, 1, 0.3), "Read from the database"],
            [page(10, 2, 0.55), "Save a copy in Redis"],
            [page(10, 3, 0.88), "Respond to User 1"],
            [at(11), "User 2 opens the same product"],
            [page(11, 1, 0.33), "Check product:iphone"],
            [at(11, 0.67), "Found in memory"],
            [at(12), "Return the cached copy"],
            [page(12, 1, 0.64), "No database query this time"],
            [at(13), "A copy can become stale"],
            [ttl, "5 minutes · time compressed"],
            [expire, "New request → check Redis"],
            [story.refillQuery, "Backend reads and caches again"],
            [change, "Old copy until the app updates it"],
            [updated, "Backend updated the cache"],
            [at(15), "What else can Redis store?"],
            [session, "Sign in to the shop"],
            [at(15, 0.7), "Store a session ID"],
            [otp, "Temporary verification data"],
            [at(16, 0.42), "5 minutes · time compressed"],
            [otpEnd, "Code expired"],
            [limit, "App rule · 5 attempts per minute"],
            [attempts[5] + 32, "Attempt 6 blocked by the app"],
            [at(18, 0.55), "Sessions · OTP · Rate limits"],
            [compare, "What does the app need to keep?"],
            [compareAt, "RAM usually costs more per GB"],
            [page(20, 1, 0.53), "Storage needs vary by app"],
            [at(21), "Redis can also persist to disk"],
            [page(21, 1, 0.34), "Cache + primary store"],
            [at(22), "Keep the original in PostgreSQL"],
            [page(22, 1, 0.4), "Reuse the copy for frequent reads"],
            [at(23), "In-Memory Data Store"],
            [page(23, 2, 0.59), "Fewer repeated queries"],
            [at(24), "Sessions"],
            [page(24, 1, 0.4), "Sessions · OTP · Rate limits"],
            [at(25), "Start with a real need"],
            [page(25, 1, 0.62), "Use Redis when it solves a problem"],
            [story.outro, "The Why Behind Tech"],
          ]}
        />
      </div>
      {presenter !== "none" &&
        (
          [
            [0, users - 24, "thinking"],
            [at(5), at(6), "surprised"],
            [ram, at(7, 0.35) - 20, "explaining"],
            [at(15), session - 45, "thinking"],
            [compare, compareAt, "thinking"],
            [at(23), at(24), "explaining"],
            [at(25), Infinity, "confident"],
          ] as const
        ).map(([start, end, pose]) => (
          <Presenter
            key={start}
            kind={presenter}
            side="right"
            scale={0.86}
            anchor={{ x: 801, y: 597 }}
            enterAt={start}
            exitAt={end === Infinity ? undefined : end}
            allowMirror
            timeline={[
              { at: start, pose },
              ...(start === 0
                ? [{ at: page(2, 1, 0.55), pose: "pointUpLeft" as const }]
                : []),
            ]}
          />
        ))}
    </>
  );
};
