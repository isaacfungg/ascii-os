import { portfolio } from "./content";

export default function Projects() {
  return (
    <article className="portfolio-app">
      <header className="portfolio-header">
        <h1>Projects</h1>
      </header>
      <div className="portfolio-project-grid">
        {portfolio.projects.map((project) => (
          <article className="portfolio-project" key={project.id}>
            <figure className="portfolio-project-media">
              {project.screenshot.kind === "image" ? (
                <img
                  src={project.screenshot.src}
                  alt={project.screenshot.alt}
                  loading="lazy"
                />
              ) : (
                <div className="portfolio-media-placeholder">
                  <span className="os-icon i-lucide:image" aria-hidden="true" />
                  <span>{project.screenshot.label}</span>
                </div>
              )}
            </figure>
            <div className="portfolio-project-content">
              <h2>{project.title}</h2>
              <p>{project.summary}</p>
              {project.technologies.length > 0 && (
                <ul
                  className="portfolio-stack"
                  aria-label={`${project.title} technology stack`}
                >
                  {project.technologies.map((technology) => (
                    <li key={technology}>{technology}</li>
                  ))}
                </ul>
              )}
              <details>
                <summary>Project details</summary>
                <ul className="portfolio-detail-list">
                  {project.details.map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                </ul>
                {project.repository && (
                  <a href={project.repository} target="_blank" rel="noopener noreferrer">
                    Source repository
                  </a>
                )}
              </details>
            </div>
          </article>
        ))}
      </div>
    </article>
  );
}
