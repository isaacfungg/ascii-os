import { useState } from "react";
import { ApplicationIcon } from "~/components/ApplicationIcon";
import {
  AsciiDivider,
  AsciiStatus,
  BracketButton,
  TerminalHeading
} from "~/shell/AsciiUI";
import { portfolio } from "./content";
import "~/styles/resume.css";

export default function Resume() {
  const { resume } = portfolio;
  const [zoomed, setZoomed] = useState(false);

  return (
    <article className="portfolio-app resume-app">
      <header className="resume-header">
        <ApplicationIcon name="document" />
        <div>
          <TerminalHeading level={1}>Résumé</TerminalHeading>
          <p className="resume-filename">{resume.filename}</p>
        </div>
        {resume.placeholder && <AsciiStatus>Placeholder</AsciiStatus>}
      </header>
      <AsciiDivider />
      <div className="resume-toolbar">
        <div className="resume-actions" role="group" aria-label="Preview zoom">
          <BracketButton aria-pressed={!zoomed} onClick={() => setZoomed(false)}>
            Fit page
          </BracketButton>
          <BracketButton aria-pressed={zoomed} onClick={() => setZoomed(true)}>
            Zoom in
          </BracketButton>
        </div>
        <div className="resume-actions" role="group" aria-label="PDF actions">
          <a
            className="os-action"
            href={resume.pdf}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open PDF
          </a>
          <a className="os-action" href={resume.pdf} download={resume.filename}>
            Download PDF
          </a>
        </div>
      </div>
      <section className="resume-viewport" aria-label="Résumé preview" tabIndex={0}>
        <figure className="portfolio-resume-preview" data-zoomed={zoomed}>
          <img
            src={resume.preview}
            alt={
              resume.placeholder
                ? "Résumé placeholder page with sections for a summary, experience, education, and skills"
                : "First page of the résumé"
            }
          />
        </figure>
      </section>
    </article>
  );
}
