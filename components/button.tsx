import classNames from "classnames";
import * as styles from "../styles/button.css";

interface Props {
  className?: string;
  fullWidth?: boolean;
  minimal?: boolean;
  onClick: () => void;
  text: string;
}

export default function Button(props: Props) {
  const {
    className,
    fullWidth = false,
    minimal = false,
    onClick,
    text,
  } = props;

  return (
    <button
      onClick={onClick}
      className={classNames(
        styles.button,
        {
          [styles.fullWidth]: fullWidth,
          [styles.minimal]: minimal,
        },
        className,
      )}
      type="button"
    >
      {text}
    </button>
  );
}
