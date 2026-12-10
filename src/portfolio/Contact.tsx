import { AsciiPlay } from "~/shell/AsciiPlay";
import { useState } from "react";
import {
  AsciiDivider,
  AsciiIllustration,
  AsciiIndicator,
  AsciiPanel,
  AsciiStatus,
  BracketButton,
  TerminalHeading
} from "~/shell/AsciiUI";
import { portfolio } from "./content";
import "~/styles/contact.css";

const dish = String.raw`     .   .-:--.                  +           .
         /%%:. \
   *    |%%:.  |                    .-''''-.
         \%%:. /                 .-'        '-.
          '-:-'     .         .-'   .-''''-.   '.
                            .'   .-'  .--.  '.   )
                       <*>     .'   .'    )   )  )
                     _/|||\_                .'
                   _/ / | \ \_
        .---....--/--/--|--\--\--.
      .'::::...__/  /   |   \  \_ ''-.
     /:::..__.-./__/____|____\__\'-._ '-.
    /::..-'  _/| /_\.../|\.../_\ |\::'-.'.
   |::.'  .-' /|/:::\/::|::\/:::\| \-.::'.\
   |:/ .-'___/ |::../\..|../\..::|  \_'-.:\|
   |/.'     /\ |.../::\.|./::\...| /\    '.|
   |/______/__\|__/::::\|/::::\__|/__\____\|
    \#:::..\   \  '---' + '---'  /   /...:/
     '._:::..\   \'-----|-----'/   /::_.'
        '---._'._ \     |     / _.'_---'
              '--.\_____|____/.-'
                   '-.====.-'
                    /|####|\
                 __/_|####|_\__
                /===/|####|\===\
               /___/ |####| \___\
            .------/========\------.
      ______|_____/__________\_____|______
  ^   '-----|=[]=[]=[]=[]=[]=[]=====|-----'   ^
 /|\    :   |  ##  ::  ##  ::     |   .    /|\
/_|_\ .::::.|_____________________|.::::. /_|_\
        .:.:::..:::::...:::::::..:::::.
            ~~~::==:::::==::~~~`;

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
        <div className="contact-art ascii-art-frame ascii-scan">
          <AsciiPlay
            label="Send a simulated satellite transmission"
            effect="transmit"
            signal=")  ))  )))"
          >
            <AsciiIllustration art={dish} animated shaded />
          </AsciiPlay>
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
              <AsciiStatus>
                <AsciiIndicator delay={900} /> SIMULATION
              </AsciiStatus>
              <p>Decorative logs only. No network activity.</p>
            </div>
            <ol className="contact-logs">
              {logs.map((log, index) => (
                <li
                  className="ascii-log-entry"
                  key={log}
                  style={{ animationDelay: `${index * 360}ms` }}
                >
                  {log}
                </li>
              ))}
            </ol>
          </AsciiPanel>
        </div>
      </div>
    </article>
  );
}
