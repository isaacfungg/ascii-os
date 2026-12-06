import { launchApplication } from "~/apps/launch-application";
import { portfolio } from "./content";

export default function About() {
  const { profile } = portfolio;

  return (
    <article className="portfolio-app portfolio-about">
      <figure className="portfolio-portrait">
        <img
          src={profile.portrait.src}
          width={profile.portrait.width}
          height={profile.portrait.height}
          alt="Portrait rendered in ASCII characters"
        />
        <figcaption>ASCII portrait</figcaption>
      </figure>
      <div className="portfolio-introduction">
        <h1>{profile.name ?? "Name pending"}</h1>
        <p>{profile.introduction ?? "Personal introduction pending."}</p>
        <p>Explore software projects, career experience, and a résumé in ASCII OS.</p>
        <nav className="portfolio-actions" aria-label="Portfolio applications">
          <button className="os-action" onClick={() => launchApplication("projects")}>
            Projects
          </button>
          <button className="os-action" onClick={() => launchApplication("experience")}>
            Experience
          </button>
          <button className="os-action" onClick={() => launchApplication("resume")}>
            Résumé
          </button>
        </nav>
      </div>
    </article>
  );
}
