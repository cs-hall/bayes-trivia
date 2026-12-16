import classNames from "classnames";
import React from "react";
import * as buttonStyles from "../styles/button.css";
import * as styles from "../styles/share-sheet.css";

interface Props {
  /** Extra classes for the Share button (to match where it sits). */
  buttonClassName?: string;
  /** The exact text that Copy puts on the clipboard. */
  text: string;
}

/**
 * A Share button that opens a panel showing the text that will be copied,
 * with a Copy button. Nothing is copied until Copy is pressed.
 */
export default function ShareSheet(props: Props) {
  const { buttonClassName, text } = props;
  const [open, setOpen] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  const copy = React.useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // No clipboard access: the text is shown, so it can be selected.
    }
  }, [text]);

  return (
    <div className={styles.wrapper}>
      <button
        aria-expanded={open}
        className={classNames(buttonStyles.button, buttonClassName)}
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        {open ? "Close" : "Share"}
      </button>
      {open ? (
        <div aria-label="Share" className={styles.sheet} role="dialog">
          <pre className={styles.preview}>{text}</pre>
          <button
            className={classNames(
              buttonStyles.button,
              buttonStyles.stamp,
              styles.copyButton,
            )}
            onClick={copy}
            type="button"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
