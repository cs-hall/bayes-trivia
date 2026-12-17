import classNames from "classnames";
import React from "react";
import * as styles from "../styles/index-panel.css";

interface Props {
  children: React.ReactNode;
  className?: string;
  /** The ruled header line: left and right labels (Courier, small caps). */
  header?: { left: React.ReactNode; right?: React.ReactNode };
  /** Wider, for the home screen. */
  wide?: boolean;
}

/**
 * A menu screen's card, in the index-card style of the game: paper with an
 * ink top rule and a ruled Courier header line.
 */
export default function IndexPanel({
  children,
  className,
  header,
  wide = false,
}: Props) {
  return (
    <section
      className={classNames(styles.panel, { [styles.wide]: wide }, className)}
    >
      {header ? (
        <div className={styles.header}>
          <span className={styles.headerLeft}>{header.left}</span>
          {header.right ? (
            <span className={styles.headerRight}>{header.right}</span>
          ) : null}
        </div>
      ) : null}
      <div className={styles.body}>{children}</div>
    </section>
  );
}
