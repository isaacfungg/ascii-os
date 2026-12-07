import { useRef } from "react";
import { useScanRows } from "~/shell/use-scan-rows";
import { AsciiPlay } from "~/shell/AsciiPlay";
import {
  AsciiDivider,
  AsciiIllustration,
  AsciiPanel,
  AsciiStatus,
  AsciiIndicator,
  TerminalHeading
} from "~/shell/AsciiUI";
import { portfolio, type SkillCategory } from "./content";
import "~/styles/skills.css";

const computer = String.raw`              ______________
       ______/_____________/|       ____________
      /____________________/ |      /___________/|
     /|                    | |     |-----------| |
    | |  .--------------.  | |     | [=======] | |
    | | / .------------. \ | |     | [=======] | |
    | | | |            | | | |     |           | |
    | | | |  >_        | | | |     |   o   :   | |
    | | | |            | | | |     |   .   :   | |
    | | \ '------------' / | /     | ::::::::: | /
    | |  '--------------'  |/      |___________|/
    |/_____________________/          |_____|
             |______|
          ___/______/___
     ____/______________/_________________
    /_[]_[]_[]_[]_[]_[]_[]_[]_[]_[]_[]___/|
   /_[]_[]_[]_[]_[]_[]_[]_[]_[]_[]_[]___/ /
  /_______[_________________]__________/ /
  '------------------------------------'-'`;

const waveform = `        .           :
   .   :::    .    :::    .
  ::: :::::  :::  :::::  :::
::::::::::::::::::::::::::::::
  ::: :::::  :::  :::::  :::
   '   :::    '    :::    '
        '           '`;

const categoryArt: Record<SkillCategory, string> = {
  Languages: String.raw`  .--      --.
  |          |
 -+  </>     +-
  |          |
  '--      --'`,
  Frameworks: String.raw`    .--.
 .-( __ )-.
(__(/'.'\)__)
  (\ ' /)
   '-..-'`,
  Libraries: String.raw`       .-----.
  .---.|:::::|
  |===||:::::| .--.
  |===||:::::| |--|
  '---''-----' '--'`,
  "Developer Tools": String.raw`+-------------+
| + + +       |
|-------------|
| >_          |
+-------------+`
};

export default function Skills() {
  const container = useRef<HTMLElement>(null);
  useScanRows(container);
  const { profile, skills } = portfolio;
  const categories = Object.keys(categoryArt) as SkillCategory[];

  return (
    <article className="portfolio-app skills-app" ref={container}>
      <div className="skills-layout">
        <div className="skills-machine">
          <header>
            <TerminalHeading level={1}>system/skills</TerminalHeading>
            <AsciiDivider />
            <p>
              <span aria-hidden="true">&gt; </span>Developer diagnostics
            </p>
          </header>
          <AsciiPlay
            className="ascii-art-frame ascii-scan"
            label="Wake the ASCII computer"
            effect="boot"
            signal="> POST OK"
          >
            <AsciiIllustration art={computer} animated />
          </AsciiPlay>
          <AsciiPanel className="ascii-scan" title="System profile">
            <dl>
              <div>
                <dt>User</dt>
                <dd>{profile.name}</dd>
              </div>
              <div>
                <dt>Role</dt>
                <dd>{profile.role}</dd>
              </div>
              <div>
                <dt>Environment</dt>
                <dd>ASCII OS</dd>
              </div>
            </dl>
          </AsciiPanel>
        </div>
        <div className="skills-main">
          <AsciiPanel className="ascii-scan" title="Skill overview">
            <div className="skills-overview">
              <ul aria-label="Skill categories">
                {categories.map((category, index) => (
                  <li key={category}>
                    <AsciiIndicator delay={index * 450} />
                    <span>{category}</span>
                  </li>
                ))}
              </ul>
              <div className="skills-waveform">
                <AsciiPlay
                  label="Pulse the diagnostic waveform"
                  effect="score"
                  signal="▂ ▄ ▃ ▆ ▇"
                >
                  <AsciiIllustration art={waveform} animated />
                </AsciiPlay>
              </div>
            </div>
          </AsciiPanel>
          <div className="skills-categories">
            {categories.map((category) => (
              <AsciiPanel className="ascii-scan" title={category} key={category}>
                <div className="skills-category-body">
                  <ul>
                    {skills[category].map((skill) => (
                      <li key={skill}>
                        <AsciiStatus>{skill}</AsciiStatus>
                      </li>
                    ))}
                  </ul>
                  <AsciiIllustration art={categoryArt[category]} animated />
                </div>
              </AsciiPanel>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
