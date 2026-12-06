import { projectRepository } from "~/portfolio/content";

export default function Safari() {
  return (
    <section className="portfolio-app">
      <header className="portfolio-header">
        <h1>Web links</h1>
      </header>
      <p>External sites open in a separate browser tab.</p>
      <a
        className="os-action mt-4"
        href={projectRepository}
        target="_blank"
        rel="noopener noreferrer"
      >
        ASCII OS source repository
      </a>
    </section>
  );
}
