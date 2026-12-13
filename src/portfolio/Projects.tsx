import { useCrtGlitches } from "~/shell/use-crt-glitches";
import { useScanRows } from "~/shell/use-scan-rows";
import { AsciiPlay } from "~/shell/AsciiPlay";
import { useLayoutEffect, useRef, useState } from "react";
import {
  AsciiDivider,
  AsciiIllustration,
  AsciiIndicator,
  BracketButton,
  TerminalHeading
} from "~/shell/AsciiUI";
import { portfolio } from "./content";
import { projectArtwork } from "./project-artwork";
import "~/styles/projects.css";

const projectSignals: Readonly<Record<string, readonly [string, string]>> = {
  cubingcoach: ["turn", "R  U  R′  U′"],
  nutrisnap: ["scan", "[ + + + ]"],
  "control-flow-visualizer": ["trace", "[] → <> → []"],
  affinidock: ["orbit", "o──o···o"],
  "event-scheduling-dsl": ["stamp", "[ SLOT RESERVED ]"],
  "video-game-statistics-platform": ["score", "▂ ▄ ▃ ▆ ▇"],
  "ascii-os": ["boot", ">_ BOOT OK"]
};

const numberLabel = (index: number) => String(index + 1).padStart(2, "0");

export default function Projects() {
  const [selected, setSelected] = useState<number | null>(null);
  const [inColor, setInColor] = useState(false);
  const container = useRef<HTMLElement>(null);
  const detailHeading = useRef<HTMLDivElement>(null);
  const activeTrigger = useRef<string | undefined>(undefined);
  const gridScroll = useRef(0);
  const project = selected === null ? undefined : portfolio.projects[selected];

  useScanRows(container, selected === null);
  useCrtGlitches(container, selected);

  const openProject = (index: number, trigger: HTMLButtonElement) => {
    gridScroll.current = container.current?.scrollTop ?? 0;
    activeTrigger.current = trigger.id;
    setInColor(false);
    setSelected(index);
  };

  useLayoutEffect(() => {
    if (selected !== null) {
      if (container.current) container.current.scrollTop = 0;
      detailHeading.current?.focus();
    } else if (activeTrigger.current) {
      document.getElementById(activeTrigger.current)?.focus({ preventScroll: true });
      if (container.current) container.current.scrollTop = gridScroll.current;
      activeTrigger.current = undefined;
    }
  }, [selected]);

  return (
    <article className="portfolio-app projects-app" ref={container}>
      {project && selected !== null ? (
        <>
          <BracketButton className="projects-button" onClick={() => setSelected(null)}>
            ← Projects
          </BracketButton>
          <div className="projects-detail-heading" ref={detailHeading} tabIndex={-1}>
            <TerminalHeading level={1}>
              [{numberLabel(selected)}] {project.title} <AsciiIndicator delay={650} />
            </TerminalHeading>
          </div>
          <p className="projects-summary">{project.summary}</p>
          {project.highlights && (
            <ul className="portfolio-highlights" aria-label="Highlights">
              {project.highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
          <ul className="portfolio-stack" aria-label="Technology stack">
            {project.technologies.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <section>
            <TerminalHeading>Overview</TerminalHeading>
            <ul className="portfolio-detail-list">
              {project.details.map((detail) => (
                <li key={detail}>{detail}</li>
              ))}
            </ul>
          </section>
          <div className="projects-links">
            {project.projectPage && (
              <a href={project.projectPage} target="_blank" rel="noopener noreferrer">
                View hackathon submission
              </a>
            )}
            {project.repository && (
              <a href={project.repository} target="_blank" rel="noopener noreferrer">
                Source repository
              </a>
            )}
          </div>
          {project.screenshots.length > 0 && (
            <section className="projects-gallery" data-color={inColor}>
              <header>
                <TerminalHeading>Screenshots</TerminalHeading>
                <BracketButton
                  className="projects-button"
                  onClick={() => setInColor(!inColor)}
                  aria-pressed={inColor}
                >
                  Full colour
                </BracketButton>
              </header>
              {project.screenshots.map(({ src, alt }) => (
                <img
                  data-crt-artwork
                  key={src}
                  src={src}
                  alt={alt}
                  loading="lazy"
                  decoding="async"
                />
              ))}
            </section>
          )}
        </>
      ) : (
        <>
          <header className="projects-heading">
            <TerminalHeading level={1}>Projects</TerminalHeading>
          </header>
          <AsciiDivider />
          <div className="projects-browser">
            <nav className="projects-index" aria-label="Project index">
              <p className="projects-index-path" title="~/portfolio/projects $ ls">
                ~/portfolio/projects $ ls
                <AsciiIndicator glyph="_" delay={250} />
              </p>
              <ol>
                {portfolio.projects.map((entry, index) => (
                  <li key={entry.id}>
                    <button
                      id={`project-index-${entry.id}`}
                      type="button"
                      title={entry.title}
                      onClick={(event) => openProject(index, event.currentTarget)}
                    >
                      <span aria-hidden="true">{numberLabel(index)}</span>
                      <span>{entry.title}</span>
                    </button>
                  </li>
                ))}
              </ol>
              <p>{portfolio.projects.length} projects found.</p>
            </nav>
            <div className="portfolio-project-grid">
              {portfolio.projects.map((entry, index) => (
                <article
                  className="projects-card ascii-scan"
                  data-neko-platform={`project-${entry.id}`}
                  key={entry.id}
                  onClick={(event) => {
                    if (event.target instanceof Element && event.target.closest("button"))
                      return;
                    const trigger = event.currentTarget.querySelector<HTMLButtonElement>(
                      ".projects-card-button"
                    );
                    if (trigger) openProject(index, trigger);
                  }}
                >
                  <h2>
                    <span aria-hidden="true">[{numberLabel(index)}]</span> {entry.title}
                  </h2>
                  <div className="projects-art" data-crt-artwork>
                    <AsciiPlay
                      label={`Animate ${entry.title} illustration`}
                      effect={projectSignals[entry.id][0]}
                      signal={projectSignals[entry.id][1]}
                    >
                      <AsciiIllustration art={projectArtwork[entry.id]} animated shaded />
                    </AsciiPlay>
                  </div>
                  <div className="projects-card-copy">
                    <p>{entry.summary}</p>
                    <ul className="portfolio-stack" aria-label="Technology stack">
                      {entry.technologies.slice(0, 3).map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                      {entry.technologies.length > 3 && (
                        <li>+{entry.technologies.length - 3}</li>
                      )}
                    </ul>
                    <BracketButton
                      id={`project-card-${entry.id}`}
                      className="projects-button projects-card-button"
                      aria-label={`Open ${entry.title}`}
                      onClick={(event) => openProject(index, event.currentTarget)}
                    >
                      Open →
                    </BracketButton>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </>
      )}
    </article>
  );
}
