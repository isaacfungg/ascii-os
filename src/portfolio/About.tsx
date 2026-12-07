import { useRef } from "react";
import { useCrtGlitches } from "~/shell/use-crt-glitches";
import { launchApplication } from "~/apps/launch-application";
import {
  AsciiBullet,
  AsciiDivider,
  BracketButton,
  AsciiIndicator
} from "~/shell/AsciiUI";
import { portfolio } from "./content";

export default function About() {
  const container = useRef<HTMLElement>(null);
  useCrtGlitches(container);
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
    <article className="portfolio-app portfolio-about" ref={container}>
      <figure className="portfolio-portrait">
        <span className="ascii-scan portfolio-image-scan">
          <img
            data-crt-artwork
            src={profile.portrait.src}
            width={profile.portrait.width}
            height={profile.portrait.height}
            alt="Portrait of Isaac Fung rendered in ASCII characters"
          />
        </span>
      </figure>
      <div className="portfolio-introduction">
        <div className="portfolio-profile-header">
          <h1 aria-label="isaac@ascii-os">
            isaac@ascii-os
            <AsciiIndicator glyph="_" />
          </h1>
        </div>
        <AsciiDivider />
        <dl className="portfolio-profile-properties">
          {properties.map(([label, value]) => (
            <div key={label}>
              <dt>
                <AsciiBullet label={label} /> {label}
              </dt>
              <dd>
                {label === "Current status" && <AsciiIndicator delay={750} />} {value}
              </dd>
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
