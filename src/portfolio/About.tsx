import { launchApplication } from "~/apps/launch-application";
import {
  AsciiDivider,
  AsciiIllustration,
  BracketButton,
  CharacterEffect
} from "~/shell/AsciiUI";
import { portfolio } from "./content";

export default function About() {
  const { profile } = portfolio;
  const properties = [
    ["Name", profile.name],
    ["Role", profile.role],
    ["Education", profile.education],
    ["Location", profile.location],
    ["Interests", profile.interests.join(", ")],
    ["Current status", profile.status]
  ];

  return (
    <article className="portfolio-app portfolio-about">
      <figure className="portfolio-portrait">
        <img
          src={profile.portrait.src}
          width={profile.portrait.width}
          height={profile.portrait.height}
          alt="Portrait of Isaac Fung rendered in ASCII characters"
        />
      </figure>
      <div className="portfolio-introduction">
        <div className="portfolio-profile-header">
          <h1 aria-label="isaac@ascii-os">
            <CharacterEffect text="isaac@ascii-os" effect="typing" />
            <CharacterEffect text="_" effect="cursor" />
          </h1>
          <AsciiIllustration art="////" />
        </div>
        <AsciiDivider />
        <dl className="portfolio-profile-properties">
          {properties.map(([label, value]) => (
            <div key={label}>
              <dt>
                <span aria-hidden="true">&gt; </span>
                {label}
              </dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <p>{profile.introduction}</p>
      </div>
      <nav className="portfolio-actions" aria-label="Portfolio applications">
        <BracketButton
          className="portfolio-profile-primary"
          onClick={() => launchApplication("projects")}
        >
          Projects
        </BracketButton>
        <BracketButton onClick={() => launchApplication("experience")}>
          Experience
        </BracketButton>
        <BracketButton onClick={() => launchApplication("skills")}>Skills</BracketButton>
        <BracketButton onClick={() => launchApplication("resume")}>Résumé</BracketButton>
        <BracketButton onClick={() => launchApplication("contact")}>
          Contact
        </BracketButton>
      </nav>
    </article>
  );
}
