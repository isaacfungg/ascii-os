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
              {project.screenshots[0] ? (
                <img
                  src={project.screenshots[0].src}
                  alt={project.screenshots[0].alt}
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <div className="portfolio-media-placeholder">
                  <span className="os-icon i-lucide:image" aria-hidden="true" />
                  <span>Screenshot pending</span>
                </div>
              )}
            </figure>
            <div className="portfolio-project-content">
              <h2>{project.title}</h2>
              <p>{project.summary}</p>
              {project.highlights && (
                <ul className="portfolio-highlights" aria-label="Highlights">
                  {project.highlights.map((highlight) => (
                    <li key={highlight}>{highlight}</li>
                  ))}
                </ul>
              )}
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
                {project.screenshots.slice(1).map(({ src, alt }) => (
                  <figure className="portfolio-project-media" key={src}>
                    <img src={src} alt={alt} loading="lazy" decoding="async" />
                  </figure>
                ))}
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
              </details>
            </div>
          </article>
        ))}
      </div>
    </article>
  );
}
