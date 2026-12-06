import { portfolio } from "./content";

export default function Experience() {
  return (
    <article className="portfolio-app">
      <header className="portfolio-header">
        <h1>Experience</h1>
      </header>
      <ol className="portfolio-timeline" aria-label="Career timeline">
        {portfolio.experience.map((entry) => (
          <li key={entry.id}>
            <p className="portfolio-period">{entry.period}</p>
            <h2>{entry.role}</h2>
            <p>{entry.organization}</p>
            <ul className="portfolio-detail-list">
              {entry.highlights.map((highlight) => (
                <li key={highlight}>{highlight}</li>
              ))}
            </ul>
          </li>
        ))}
        {portfolio.experience.length === 0 && (
          <li>
            <p className="portfolio-period">Dates pending</p>
            <h2>Career history pending</h2>
            <p>Roles, organizations, and career highlights will appear here.</p>
          </li>
        )}
      </ol>
    </article>
  );
}
