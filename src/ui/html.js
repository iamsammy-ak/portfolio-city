// Turns the facts in content.js into HTML. The same fragments are used by the
// detail panels in the 3D city and by the plain view, so the two never drift.
import * as data from '../content.js'

export const esc = value =>
  String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch])

const ext = (href, label, cls = 'link') =>
  `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)}<span class="sr-only"> (opens in a new tab)</span></a>`

const chips = items => `<ul class="chips">${items.map(item => `<li>${esc(item)}</li>`).join('')}</ul>`
const bullets = items => `<ul class="bullets">${items.map(item => `<li>${esc(item)}</li>`).join('')}</ul>`

const fold = (summary, body, open = false) => `<details class="fold"${open ? ' open' : ''}><summary>${summary}</summary><div class="fold__body">${body}</div></details>`

const entry = item => `
  <article class="entry">
    <p class="entry__meta">${esc(item.date)}${item.tag ? ` <span class="tag">${esc(item.tag)}</span>` : ''}${item.place ? ` <span class="tag tag--win">${esc(item.place)}</span>` : ''}</p>
    <h3>${esc(item.title)}</h3>
    <p class="entry__org">${esc(item.org)}</p>
    <p>${esc(item.text)}</p>
  </article>`

const projectBody = p => `
  <p>${esc(p.summary)}</p>
  ${bullets(p.points)}
  ${chips(p.tech)}
  ${p.href ? `<p class="actions">${ext(p.href, 'View on GitHub', 'btn btn--ghost')}</p>` : ''}`

const systemsList = () => `
  <ul class="systems">
    ${data.moreSystems.map(s => `<li><h3>${ext(s.href, s.name)}</h3><p>${esc(s.text)}</p></li>`).join('')}
  </ul>`

const statsRow = stats => `<dl class="stats">${stats.map(s => `<div><dt>${esc(s.value)}</dt><dd>${esc(s.label)}</dd></div>`).join('')}</dl>`

const certList = () => `
  <ul class="certs">
    ${data.certifications.map(c => `<li><span>${esc(c.name)}</span><span class="certs__meta">${esc(c.issuer)} · ${esc(c.date)}</span></li>`).join('')}
  </ul>`

const contactActions = () => `
  <p class="actions actions--stack">
    <a class="btn" href="mailto:${esc(data.person.email)}">Email Abhishek</a>
    <a class="btn btn--ghost" href="${esc(data.person.links.cv)}" download="Abhishek_Kumar_CV.pdf">Download CV (PDF)</a>
  </p>
  <ul class="contact-list">
    <li><span>Email</span><a class="link" href="mailto:${esc(data.person.email)}">${esc(data.person.email)}</a></li>
    <li><span>GitHub</span>${ext(data.person.links.github, 'github.com/iamsammy-ak')}</li>
    <li><span>LinkedIn</span>${ext(data.person.links.linkedin, 'linkedin.com/in/sammy4bhishek')}</li>
    <li><span>Based in</span><span>${esc(data.person.city)}</span></li>
  </ul>`

const sections = {
  degrees: () => data.education.map(entry).join(''),
  universityProjects: (openFirst = false) =>
    data.universityProjects.map((p, i) => fold(`<span class="fold__title">${esc(p.name)}</span><span class="fold__kind">${esc(p.kind)}</span>`, projectBody(p), openFirst && i === 0)).join(''),
  tools: () => data.tools.map(group => `<h3 class="group">${esc(group.title)}</h3>${chips(group.items)}`).join(''),
  skills: () => data.skills.map(group => `<h3 class="group">${esc(group.title)}</h3>${chips(group.items)}`).join(''),
  stack: () => `<h3 class="group">AI and machine learning</h3>${chips(data.stackRows[0])}<h3 class="group">Software, data and platforms</h3>${chips(data.stackRows[1])}`,
  hackathons: () => data.hackathons.map(entry).join(''),
  experience: () => data.experience.map(entry).join(''),
  leadership: () => data.leadership.map(entry).join(''),
  about: () => data.about.map(p => `<p>${esc(p)}</p>`).join(''),
  principles: () => `<ul class="principles">${data.principles.map(p => `<li><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></li>`).join('')}</ul>`,
  steps: () => `<ol class="steps">${data.shippingSteps.map(s => `<li><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join('')}</ol>`,
  portfolios: () => `<ul class="systems">${data.portfolios.map(p => `<li><h3>${ext(p.href, p.name)}</h3><p>${esc(p.text)}</p>${chips(p.tech)}</li>`).join('')}</ul>`,
}

/** The panel shown when the car reaches a stop. */
export function panelFor(stop) {
  const { id } = stop
  if (id === 'start') {
    return {
      kicker: `AK City · ${data.person.city}`,
      title: data.person.name,
      html: `
        <ul class="roles">${data.person.roles.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
        <p class="lead">${esc(data.person.bio)}</p>
        <p class="actions"><button type="button" class="btn" data-action="depart">Explore my world</button></p>
        <p class="hint">Scroll, press the up arrow or use the Next button to drive.</p>`,
    }
  }
  if (id === 'education') {
    return {
      kicker: 'Education district',
      title: data.education[0].org,
      html: `${sections.degrees()}<h3 class="sub">University projects</h3>${sections.universityProjects()}`,
    }
  }
  if (id === 'technology') {
    return {
      kicker: 'Technology district',
      title: 'Tools, skills and stack',
      html: `${fold('<span class="fold__title">Tools</span>', sections.tools(), true)}${fold('<span class="fold__title">Skills</span>', sections.skills())}${fold('<span class="fold__title">Full stack</span>', sections.stack())}`,
    }
  }
  if (stop.project) {
    const p = stop.project
    const number = stop.id.split('-')[1]
    return {
      kicker: `Projects boulevard · ${number} of ${data.agentSystems.length + data.hackathonBuilds.length}`,
      title: p.name,
      html: `<p class="entry__meta">${p.place ? `<span class="tag tag--win">${esc(p.place)}</span> ` : ''}${esc(p.kind)}</p>${projectBody(p)}`,
    }
  }
  if (id === 'more-systems') {
    return { kicker: 'Projects boulevard · More systems', title: `${data.moreSystems.length} more builds`, html: systemsList() }
  }
  if (id === 'achievements') {
    return {
      kicker: 'Achievements plaza',
      title: 'Podiums, numbers and certificates',
      html: `${statsRow(data.heroStats)}
        <h3 class="sub">Hackathons</h3>${sections.hackathons()}
        ${fold('<span class="fold__title">Measured results</span>', statsRow(data.workStats))}
        ${fold(`<span class="fold__title">Certifications (${data.certifications.length})</span>`, certList())}`,
    }
  }
  if (id === 'experience') {
    return {
      kicker: 'Experience district',
      title: 'Work and leadership',
      html: `<h3 class="sub">Experience</h3>${sections.experience()}<h3 class="sub">Leadership</h3>${sections.leadership()}`,
    }
  }
  if (id === 'about') {
    return {
      kicker: 'The road to production',
      title: 'About Abhishek',
      html: `${sections.about()}
        ${fold('<span class="fold__title">Principles</span>', sections.principles(), true)}
        ${fold('<span class="fold__title">From idea to production</span>', sections.steps())}
        ${fold('<span class="fold__title">Other portfolio sites</span>', sections.portfolios())}`,
    }
  }
  return {
    kicker: 'Contact garage',
    title: 'Get in touch',
    html: `<p class="lead">The drive ends here. If you are hiring, building or just curious, write to me.</p>${contactActions()}`,
  }
}

/** The whole portfolio as one readable page, used when 3D is unavailable or unwanted. */
export function plainPage({ reason = '' } = {}) {
  const nav = [
    ['education', 'Education'],
    ['technology', 'Technology'],
    ['projects', 'Projects'],
    ['achievements', 'Achievements'],
    ['experience', 'Experience'],
    ['about', 'About'],
    ['contact', 'Contact'],
  ]
  const project = p => `
    <article class="card">
      <p class="entry__meta">${p.place ? `<span class="tag tag--win">${esc(p.place)}</span> ` : ''}${esc(p.kind)}</p>
      <h3>${esc(p.name)}</h3>
      ${projectBody(p)}
    </article>`
  return `
  <div class="plain">
    <header class="plain__top">
      <a class="brand" href="./?view=plain" aria-label="AK City, plain view">AK CITY</a>
      <nav aria-label="Sections"><ul>${nav.map(([id, label]) => `<li><a href="#${id}">${label}</a></li>`).join('')}</ul></nav>
      <a class="btn btn--small" href="./?view=3d" data-enter-3d>Enter the 3D city</a>
    </header>
    <main id="main" class="plain__main">
      ${reason ? `<p class="notice" role="status">${esc(reason)}</p>` : ''}
      <section class="hero" aria-labelledby="plain-name">
        <img class="hero__photo" src="./abhishek.webp" width="207" height="526" alt="Abhishek Kumar standing in a dark pinstripe suit" />
        <div>
          <p class="kicker">AK City · ${esc(data.person.city)}</p>
          <h1 id="plain-name">${esc(data.person.name)}</h1>
          <ul class="roles">${data.person.roles.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
          <p class="lead">${esc(data.person.bio)}</p>
          ${statsRow(data.heroStats)}
          <p class="actions">
            <a class="btn" href="mailto:${esc(data.person.email)}">Email Abhishek</a>
            <a class="btn btn--ghost" href="${esc(data.person.links.cv)}" download="Abhishek_Kumar_CV.pdf">Download CV (PDF)</a>
          </p>
        </div>
      </section>

      <section id="education" aria-labelledby="h-education">
        <p class="kicker">District 01</p><h2 id="h-education">Education</h2>
        <div class="grid grid--2">${data.education.map(e => `<div class="card">${entry(e)}</div>`).join('')}</div>
        <h3 class="sub">University projects</h3>
        <div class="grid grid--2">${data.universityProjects.map(project).join('')}</div>
      </section>

      <section id="technology" aria-labelledby="h-technology">
        <p class="kicker">District 02</p><h2 id="h-technology">Technology</h2>
        <h3 class="sub">Tools</h3><div class="grid grid--3">${data.tools.map(g => `<div class="card"><h3 class="group">${esc(g.title)}</h3>${chips(g.items)}</div>`).join('')}</div>
        <h3 class="sub">Skills</h3><div class="grid grid--2">${data.skills.map(g => `<div class="card"><h3 class="group">${esc(g.title)}</h3>${chips(g.items)}</div>`).join('')}</div>
        <h3 class="sub">Full stack</h3><div class="card">${sections.stack()}</div>
      </section>

      <section id="projects" aria-labelledby="h-projects">
        <p class="kicker">District 03</p><h2 id="h-projects">Projects</h2>
        ${statsRow(data.workStats)}
        <h3 class="sub">Agent systems</h3><div class="grid grid--2">${data.agentSystems.map(project).join('')}</div>
        <h3 class="sub">Hackathon builds</h3><div class="grid grid--3">${data.hackathonBuilds.map(project).join('')}</div>
        <h3 class="sub">More systems</h3><div class="card">${systemsList()}</div>
      </section>

      <section id="achievements" aria-labelledby="h-achievements">
        <p class="kicker">District 04</p><h2 id="h-achievements">Achievements</h2>
        <h3 class="sub">Hackathons</h3><div class="grid grid--2">${data.hackathons.map(h => `<div class="card${h.place ? ' card--win' : ''}">${entry(h)}</div>`).join('')}</div>
        <h3 class="sub">Certifications</h3><div class="card">${certList()}</div>
      </section>

      <section id="experience" aria-labelledby="h-experience">
        <p class="kicker">District 05</p><h2 id="h-experience">Experience</h2>
        <div class="grid grid--2">${data.experience.map(e => `<div class="card">${entry(e)}</div>`).join('')}</div>
        <h3 class="sub">Leadership</h3>
        <div class="grid grid--3">${data.leadership.map(e => `<div class="card">${entry(e)}</div>`).join('')}</div>
      </section>

      <section id="about" aria-labelledby="h-about">
        <p class="kicker">District 06</p><h2 id="h-about">About</h2>
        <div class="prose">${sections.about()}</div>
        <h3 class="sub">Principles</h3><div class="card">${sections.principles()}</div>
        <h3 class="sub">From idea to production</h3><div class="card">${sections.steps()}</div>
        <h3 class="sub">Other portfolio sites</h3><div class="card">${sections.portfolios()}</div>
      </section>

      <section id="contact" aria-labelledby="h-contact">
        <p class="kicker">District 07</p><h2 id="h-contact">Contact</h2>
        <div class="card card--contact">${contactActions()}</div>
      </section>
    </main>
    <footer class="plain__foot">
      <p>${esc(data.person.name)} · ${esc(data.person.city)}</p>
      <p><a class="link" href="./?view=3d" data-enter-3d>Enter the 3D city</a></p>
    </footer>
  </div>`
}
