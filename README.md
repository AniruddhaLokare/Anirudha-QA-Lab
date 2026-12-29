# Aniruddha Lokare — QA Automation Lab

Portfolio of **Aniruddha Lokare**, QA Automation Engineer (5.6 years, Accenture — banking & telecom).
Playwright + TypeScript frameworks, API automation and CI/CD.

**Live site:** <!-- TODO: add deployed URL --> _(add Vercel URL here after deploy)_

## Highlights

- **Live projects:** [Playwright Automation Lab](https://github.com/AniruddhaLokare/Ani-Playwright-Automation-Lab) and [API Automation Lab](https://github.com/AniruddhaLokare/Ani-API-Automation-Lab), with live GitHub Actions CI status shown on the page.
- **Experience & impact:** banking (2023–present) and telecom (2021–22), 115+ automated tests, ~30% lower framework maintenance.
- **Case studies:** Playwright POM framework and CI/CD test pipeline.
- **QA crew:** Ani, Astra, Hunter and Pixel — the quality team behind the lab.
- **Self-tested:** this site has its own Playwright + TypeScript test suite, run in GitHub Actions on every push.

## Tech

Static HTML/CSS/JavaScript (no build step), content driven from `content/data.js`, deployed on Vercel.
Tests: Playwright (`tests/portfolio.spec.ts`), CI: `.github/workflows/playwright.yml`.

## Run locally

```bash
npm install
npx playwright install chromium
npm start        # preview the site
npm test         # run the Playwright suite
```

## Edit content

Name, stats, skills, experience and case studies live in `content/data.js`.
Layout is in `index.html`, styling in `assets/css/styles.css`, behaviour in `assets/js/`.
Replace `Aniruddha_Lokare_Resume.pdf` to update the resume download.

## Contact

- LinkedIn: https://www.linkedin.com/in/aniruddhalokare/
- GitHub: https://github.com/AniruddhaLokare
- Email: lokareanirudha@gmail.com
