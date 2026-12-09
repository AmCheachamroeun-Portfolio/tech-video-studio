import React from "react";
import { Appear, AppearProps } from "./Appear";

export type StaggerProps = Omit<AppearProps, "children" | "delay"> & {
  children: React.ReactNode;
  /** Delay of the first child. */
  delay?: number;
  /** Frames between consecutive children. */
  gap?: number;
  childStyle?: React.CSSProperties;
};

/** Wraps every child in an <Appear> that starts `gap` frames after the previous one. */
export const Stagger: React.FC<StaggerProps> = ({
  children,
  delay = 0,
  gap = 6,
  childStyle,
  style,
  ...appear
}) => (
  <>
    {React.Children.toArray(children).map((child, i) => (
      <Appear
        key={i}
        {...appear}
        delay={delay + i * gap}
        style={{ ...childStyle, ...style }}
      >
        {child}
      </Appear>
    ))}
  </>
);
