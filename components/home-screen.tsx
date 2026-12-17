import ButtonLink from "./button-link";
import IndexPanel from "./index-panel";
import PageShell from "./page-shell";
import SiteHero from "./site-hero";
import * as styles from "../styles/home-screen.css";

const ORIGINAL_URL = "https://wikitrivia.tomjwatson.com";

export default function HomeScreen() {
  return (
    <PageShell showHeader={false}>
      <div className={styles.home}>
        <div className={styles.wrapper}>
          <div className={styles.stage}>
            <IndexPanel
              className={styles.card}
              header={{ left: "Card file", right: "No. 0" }}
              wide
            >
              <SiteHero subtitle="The dates are hidden. Give each card a prior, place it on the timeline, and let the order update your beliefs." />
              <div className={styles.actions}>
                <ButtonLink fullWidth href="/daily" text="Daily" />
                <ButtonLink fullWidth href="/play" minimal text="Free play" />
                <ButtonLink
                  fullWidth
                  href="/tutorial"
                  minimal
                  text="Tutorial"
                />
              </div>
              {/* A sticky note on the card's corner. */}
              <a
                className={styles.originalLink}
                href={ORIGINAL_URL}
                rel="noopener noreferrer"
                target="_blank"
              >
                <span className={styles.originalKicker}>Based on</span>
                <span className={styles.originalName}>Wikitrivia</span>
                <span className={styles.originalMeta}>
                  by Tom Watson · play the original, with dates →
                </span>
              </a>
            </IndexPanel>
          </div>
          <p className={styles.footer}>
            Card data from Wikidata and Wikipedia.
          </p>
        </div>
      </div>
    </PageShell>
  );
}
