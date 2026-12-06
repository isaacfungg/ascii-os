import { portfolio } from "./content";

export default function Resume() {
  const { resume } = portfolio;

  return (
    <article className="portfolio-app">
      <header className="portfolio-header portfolio-resume-header">
        <div>
          <h1>Résumé</h1>
          {resume.placeholder && <p>Placeholder document</p>}
        </div>
        <div className="portfolio-actions">
          <a
            className="os-action"
            href={resume.pdf}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open PDF
          </a>
          <a className="os-action" href={resume.pdf} download={resume.filename}>
            <span className="os-icon i-lucide:download" aria-hidden="true" />
            Download PDF
          </a>
        </div>
      </header>
      <figure className="portfolio-resume-preview" aria-label="Résumé PDF preview">
        <img
          src={resume.preview}
          alt={
            resume.placeholder
              ? "Résumé placeholder page with sections for a summary, experience, education, and skills"
              : "First page of the résumé"
          }
        />
      </figure>
    </article>
  );
}
