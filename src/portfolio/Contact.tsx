import { useState } from "react";
import {
  AsciiDivider,
  AsciiIllustration,
  AsciiPanel,
  AsciiStatus,
  BracketButton,
  TerminalHeading
} from "~/shell/AsciiUI";
import { portfolio } from "./content";
import "~/styles/contact.css";

const dish = String.raw`   .     .--.             .         *
        /::::\
  *     ':::-'       .                    .
                                 ))     )))
                            )      )       )
                      o      )      )       )
                   .-/|\      )      )      )
         .----..--' / | \      )      )     )
       .'::::::\   /  |  \      )     )    )
      /:.:.:::::\ /   |   \      )    )   )
     /:.:::::.:.'/____|____\
     |.::::.:::/  \.  |    /'.
     |:::.:.::/___/\._|___/   '.
     |:.:::::|    \  \|  / .:::.\
     \::::.::|-----\--+--/::.::::|
      \:.::::\     /\/ \/.::::.:/
       '.::::.\___/  \  |::.::.'
         '-.___   '---\_|__.-'
              _|\  /|_
             /_|_\/_|_\
              / / \ \
             /_/___\_\
         .--/_________\--.
   ._____|===============|_____.  .
    \___/| [] [] [] []  |\___/
      |  | [] [] [] []  |  |
  ^   |__|______________|__|      ^
 /|\  ..::::.::::..:.::.:..     /|\
/_|_\ ----------------------  /_|_\
`.trimEnd();

const logs = [
  "[01] Initialize console",
  "[02] Align antenna",
  "[03] Display contact channels"
];

export default function Contact() {
  const { email, github, linkedin } = portfolio.contact;
  const [copyStatus, setCopyStatus] = useState("");

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopyStatus("Email address copied.");
    } catch {
      setCopyStatus("Clipboard unavailable. Select the email address to copy it.");
    }
  };

  return (
    <article className="portfolio-app contact-app">
      <div className="contact-layout">
        <div className="contact-art">
          <AsciiIllustration art={dish} />
          <AsciiIllustration art="· · + · )))   )))" />
        </div>
        <div className="contact-console">
          <header>
            <TerminalHeading level={1}>Establish connection</TerminalHeading>
            <AsciiDivider />
            <p>Reach out about opportunities or collaborations.</p>
          </header>
          <dl className="contact-channels">
            <div>
              <dt>
                <span aria-hidden="true">&gt; </span>Email
              </dt>
              <dd>
                <a href={`mailto:${email}`}>{email}</a>
              </dd>
            </div>
            <div>
              <dt>
                <span aria-hidden="true">&gt; </span>GitHub
              </dt>
              <dd>
                <a href={github} target="_blank" rel="noopener noreferrer">
                  {new URL(github).host}
                  {new URL(github).pathname}
                </a>
              </dd>
            </div>
            <div>
              <dt>
                <span aria-hidden="true">&gt; </span>LinkedIn
              </dt>
              <dd>
                <a href={linkedin} target="_blank" rel="noopener noreferrer">
                  {new URL(linkedin).host.replace(/^www\./, "")}
                  {new URL(linkedin).pathname}
                </a>
              </dd>
            </div>
          </dl>
          <div className="contact-actions">
            <BracketButton className="contact-copy" onClick={() => void copyEmail()}>
              Copy email
            </BracketButton>
            <span role="status">{copyStatus}</span>
          </div>
          <AsciiPanel title="connection.log">
            <div className="contact-log-label">
              <AsciiStatus>SIMULATION</AsciiStatus>
              <p>Decorative logs only. No network activity.</p>
            </div>
            <ol className="contact-logs">
              {logs.map((log) => (
                <li key={log}>{log}</li>
              ))}
            </ol>
          </AsciiPanel>
        </div>
      </div>
    </article>
  );
}
