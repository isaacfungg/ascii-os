import { AsciiPlay } from "~/shell/AsciiPlay";
import {
  AsciiDivider,
  AsciiIllustration,
  AsciiIndicator,
  AsciiStatus,
  TerminalHeading
} from "~/shell/AsciiUI";
import { portfolio } from "./content";
import "~/styles/experience.css";

const mountainLandscape = String.raw` .                   *        .--.
                .            /   .'
       +              .     |   (
                              \'-.
             .   /\       *    '--'
        /\      /::\    /\
   /\  /::\    /::::\  /::\    /\
  /::\/::##\  /:./\.:\/##::\  /::\
 /:::/::::::\/.:/::\.:\:::::\/::::\
/:::/::...::/:./::::\.:\::...\:::::\
   /:.'  '.:::/      \::'   '.\
  ^            :          ^       ^
 /|\         . : .       /|\     /|\
/_|_\      ..  :  ..    /_|_\   /_|_\
  |    .....   :   .....  |       |
====-----======--====--======----===
          ---======---
            ---==---
              ----`;

export default function Experience() {
  return (
    <article className="portfolio-app experience-app">
      <header>
        <TerminalHeading level={1}>Experience</TerminalHeading>
      </header>
      <AsciiDivider />
      <div className="experience-layout">
        <ol className="experience-history" aria-label="Career timeline">
          {portfolio.experience.map((entry, index) => (
            <li key={entry.id}>
              <div className="experience-node">
                <AsciiPlay
                  label={`Send a pulse from ${entry.organization}`}
                  effect="branch"
                  signal="⋮"
                >
                  <AsciiIndicator glyph="○" variant="pulse" delay={350 + index * 650} />
                  <span aria-hidden="true">─</span>
                </AsciiPlay>
              </div>
              <details className="experience-entry">
                <summary>
                  <span className="experience-period">
                    <AsciiStatus>{entry.period}</AsciiStatus>
                  </span>
                  <span className="experience-role">{entry.role}</span>
                  <span className="experience-organization">{entry.organization}</span>
                  <span className="experience-toggle" aria-hidden="true" />
                </summary>
                <div className="experience-detail">
                  <AsciiDivider />
                  <ul className="portfolio-stack" aria-label="Technologies">
                    {entry.technologies.map((technology) => (
                      <li key={technology}>
                        <AsciiStatus>{technology}</AsciiStatus>
                      </li>
                    ))}
                  </ul>
                  <ul className="portfolio-detail-list">
                    {entry.highlights.map((highlight) => (
                      <li key={highlight}>{highlight}</li>
                    ))}
                  </ul>
                </div>
              </details>
            </li>
          ))}
        </ol>
        <div className="experience-landscape ascii-art-frame ascii-scan">
          <AsciiIllustration art={mountainLandscape} animated shaded />
        </div>
      </div>
    </article>
  );
}
