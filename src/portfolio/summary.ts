import { portfolio } from "./content";

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

export function renderPortfolioSummary(
  canonical: URL,
  policy: string,
  indexable: boolean
) {
  const { profile, projects, experience, skills, contact } = portfolio;
  const title = `${profile.name} | Software Engineering Portfolio`;
  const list = (items: readonly string[]) => items.map(escapeHtml).join(", ");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${escapeHtml(policy)}">
<meta name="description" content="${escapeHtml(profile.introduction)}">
<link rel="canonical" href="${escapeHtml(canonical.href)}">
<link rel="icon" href="./logo/ascii-os.svg" type="image/svg+xml">
${indexable ? "" : '<meta name="robots" content="noindex">'}
<title>${escapeHtml(title)}</title>
<style>
  :root { color-scheme: dark; font: 100%/1.6 ui-monospace, monospace; background: #080808; color: #e8e8e8; }
  body { max-width: 72ch; margin: auto; padding: clamp(1rem, 5vw, 3rem); overflow-wrap: anywhere; }
  nav, section { margin-block: 2rem; }
  h2 { border-bottom: 1px solid #777; }
  a { color: inherit; text-underline-offset: .2em; }
  a:focus-visible { outline: 2px solid; outline-offset: 4px; }
</style>
</head>
<body>
<header>
  <nav aria-label="Main"><a href="./">Enter ASCII OS desktop</a></nav>
  <h1>${escapeHtml(profile.name)}</h1>
  <p>${escapeHtml(profile.role)} · ${escapeHtml(profile.location)}</p>
  <p>${escapeHtml(profile.introduction)}</p>
</header>
<main>
  <section aria-labelledby="projects">
    <h2 id="projects">Projects</h2>
    ${projects
      .map(
        (project) => `<article>
      <h3>${escapeHtml(project.title)}</h3>
      <p>${escapeHtml(project.summary)}</p>
      <p>${list(project.technologies)}</p>
    </article>`
      )
      .join("\n")}
  </section>
  <section aria-labelledby="experience">
    <h2 id="experience">Experience</h2>
    ${experience
      .map(
        (entry) => `<article>
      <h3>${escapeHtml(entry.role)}</h3>
      <p>${escapeHtml(entry.organization)} · ${escapeHtml(entry.period)}</p>
      <ul>${entry.highlights.map((highlight) => `<li>${escapeHtml(highlight)}</li>`).join("")}</ul>
    </article>`
      )
      .join("\n")}
  </section>
  <section aria-labelledby="skills">
    <h2 id="skills">Skills</h2>
    <dl>${Object.entries(skills)
      .map(
        ([category, items]) => `<dt>${escapeHtml(category)}</dt><dd>${list(items)}</dd>`
      )
      .join("")}</dl>
  </section>
  <section aria-labelledby="contact">
    <h2 id="contact">Contact</h2>
    <ul>
      <li><a href="mailto:${escapeHtml(contact.email)}">Email ${escapeHtml(profile.name)}</a></li>
      <li><a href="${escapeHtml(contact.github)}">GitHub</a></li>
      <li><a href="${escapeHtml(contact.linkedin)}">LinkedIn</a></li>
    </ul>
  </section>
</main>
</body>
</html>`;
}
