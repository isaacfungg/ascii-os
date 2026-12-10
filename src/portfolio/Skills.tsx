import { useRef } from "react";
import { useScanRows } from "~/shell/use-scan-rows";
import { AsciiPlay } from "~/shell/AsciiPlay";
import {
  AsciiIllustration,
  AsciiPanel,
  AsciiStatus,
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

const categoryArt: Record<SkillCategory, string> = {
  Languages: String.raw`  .--      --.
  | ::    .. |
 -+  </>     +-
  | ..    :: |
  '--      --'`,
  Frameworks: String.raw`    .--.
 .-(:__:)_.
(__(/'.'\)__)
  (\ ' /)
   '-..-'`,
  Libraries: String.raw`       .-----.
  .---.|:::::|
  |===||:::::| .--.
  |===||:::::| |--|
  '---''-----' '--'`,
  "Developer Tools": String.raw`+-------------+
| + + +  :::  |
|=============|
| >_   [##::] |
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
            <AsciiIllustration art={computer} animated shaded />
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
                <div className="skills-category-art">
                  <AsciiIllustration art={categoryArt[category]} animated shaded />
                </div>
              </div>
            </AsciiPanel>
          ))}
        </div>
      </div>
    </article>
  );
}
