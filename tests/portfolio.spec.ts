import { test, expect } from '@playwright/test';
import { PortfolioPage } from './pages/PortfolioPage';

test.beforeEach(async ({ page }) => { await new PortfolioPage(page).open(); });

test('profile and content render from editable data', async ({ page }) => {
  const portfolio = new PortfolioPage(page);
  await portfolio.expectProfile();
  await expect(page.locator('.hero-c-sub')).toContainText('5.6 years');
  await expect(page.locator('.hero-stats')).toContainText('115+');
  await expect(page.locator('#experienceTimeline')).not.toBeEmpty();
  await expect(page.locator('#skillGroups')).not.toBeEmpty();
});

test('experience journey: Banking/Enterprise default, Telecom switch, show more, Next to Contact', async ({ page }) => {
  const exp = page.locator('#experience');
  const stops = exp.locator('[data-exp-stop]');
  await expect(stops).toHaveCount(2);
  await expect(stops.nth(0)).toContainText('Telecom');
  await expect(stops.nth(1)).toContainText('Banking/Enterprise');
  await expect(stops.nth(1)).toContainText('🏢');
  await expect(stops.nth(0)).toContainText('1.5 yrs');
  await expect(stops.nth(1)).toContainText('3+ yrs');
  // Banking/Enterprise (current role) selected by default with top points + impact pills.
  await expect(stops.nth(1)).toHaveAttribute('aria-pressed', 'true');
  const detail = exp.locator('#experienceDetailCard');
  await expect(detail).toContainText('Automation Test Engineer · Accenture');
  await expect(detail).toContainText('Banking/Enterprise · Jan 2023 – Present');
  await expect(detail.locator('.exp-impact-pills')).toContainText('115+ test cases');
  await expect(detail.locator('.exp-tools')).toContainText('Playwright');
  await expect(detail.locator('.exp-tools')).toContainText('TypeScript');
  await expect(detail.locator('.exp-points > li')).toHaveCount(5);
  await expect(detail.locator('#experienceMore')).toBeHidden();
  // Show more reveals remaining highlights + impact achievements (no data loss).
  await detail.locator('.exp-more-btn').click();
  await expect(detail.locator('.exp-more-btn')).toHaveAttribute('aria-expanded', 'true');
  await expect(detail.locator('#experienceMore')).toBeVisible();
  await expect(detail).toContainText('Control-M');
  await expect(detail).toContainText('Impact highlights');
  await expect(detail).toContainText('Muse');
  // Switch to Telecom by keyboard-friendly button.
  await stops.nth(0).click();
  await expect(stops.nth(0)).toHaveAttribute('aria-pressed', 'true');
  await expect(detail).toContainText('Telecom Services · Aug 2021 – Dec 2022');
  await expect(detail.locator('.exp-impact-pills')).toContainText('100+ UFT cases');
  await detail.locator('.exp-more-btn').click();
  await expect(detail).toContainText('Agile ceremonies');
  await expect(detail).toContainText('3+ automated cases per sprint');
  // Next stop goes to Contact.
  const next = exp.locator('.exp-stop--next');
  await expect(next).toContainText('Your team?');
  await expect(next).toContainText('🚀');
  await expect(next.locator('.exp-next-ani')).toHaveCount(0);
  await expect(next).toHaveAttribute('href', '#contact');
  await next.click();
  await expect(page).toHaveURL(/#contact$/);
});

test('all navigation destinations exist', async ({ page }) => {
  for (const href of await page.locator('#primaryNav a[href^="#"]').evaluateAll(links => links.map(link => link.getAttribute('href')))) {
    expect(href).toBeTruthy();
    await expect(page.locator(href!)).toHaveCount(1);
  }
});

test('live projects link to both GitHub labs', async ({ page }) => {
  const cards = page.locator('#projects .live-project');
  await expect(cards).toHaveCount(2);
  await expect(cards.nth(0)).toContainText('Playwright Automation Lab');
  await expect(cards.nth(0).locator('a[href*="Ani-Playwright-Automation-Lab"]').first()).toBeVisible();
  await expect(cards.nth(0)).toContainText('7 tests × 2 browsers');
  await expect(cards.nth(0)).toContainText('login.spec.ts');
  await expect(cards.nth(1)).toContainText('API Automation Lab');
  await expect(cards.nth(1).locator('a[href*="Ani-API-Automation-Lab"]').first()).toBeVisible();
  await expect(cards.nth(1)).toContainText('10 API tests');
  await expect(page.locator('#projects')).not.toContainText('Allure');
});

test('recruiter links and resume asset are usable', async ({ page, request }) => {
  const resume = page.locator('#resume');
  await expect(resume).toHaveAttribute('download', /\.pdf$/);
  const resumeHref = await resume.getAttribute('href');
  expect(resumeHref).toBeTruthy();
  const response = await request.get(new URL(resumeHref!, page.url()).toString());
  expect(response.ok()).toBeTruthy();
  expect(response.headers()['content-type']).toContain('pdf');
  await expect(page.locator('#email')).toHaveAttribute('href', /^mailto:/);
  await expect(page.locator('#linkedin')).toHaveAttribute('href', /^https:\/\//);
});

test('contact combines status and connect in one centered block', async ({ page }) => {
  const contact = page.locator('#contact');
  const combined = contact.locator('.contact-combined');
  await expect(combined).toHaveCount(1);
  await expect(contact.locator('.contactbox')).toHaveCount(0);
  await expect(contact).not.toContainText('STATUS');
  await expect(contact).not.toContainText('CONNECT');
  await expect(contact.locator('.section-head .kicker')).toHaveText('06 / CONTACT');
  await expect(contact.locator('.section-head h2')).toHaveText("Let's build reliable software.");
  await expect(combined.locator('.kicker')).toHaveCount(0);
  await expect(combined.locator('h2')).toHaveCount(0);
  await expect(combined.locator('#availability')).toHaveText('OPEN TO QA AUTOMATION OPPORTUNITIES');
  await expect(combined.locator('.contact-copy')).toHaveText(
    'Open to QA Automation / SDET opportunities and interesting engineering problems.');

  const links = combined.locator('.contactlinks a');
  await expect(links).toHaveCount(4);
  await expect(links).toHaveText(['LinkedIn', 'GitHub', 'Email', 'Resume ↓']);
  await expect(page.locator('#linkedin')).toHaveAttribute('href', 'https://www.linkedin.com/in/aniruddhalokare/');
  await expect(page.locator('#github')).toHaveAttribute('href', 'https://github.com/AniruddhaLokare');
  await expect(page.locator('#email')).toHaveAttribute('href', 'mailto:lokareanirudha@gmail.com');
  await expect(page.locator('#resume')).toHaveAttribute('href', /Aniruddha_Lokare_Resume\.pdf$/);

  const align = await combined.evaluate(el => getComputedStyle(el).textAlign);
  expect(align).toBe('center');
  const linksStyle = await combined.locator('.contactlinks').evaluate(el => {
    const s = getComputedStyle(el);
    return { justifyContent: s.justifyContent, flexWrap: s.flexWrap };
  });
  expect(linksStyle).toEqual({ justifyContent: 'center', flexWrap: 'wrap' });
});

test('QA crew compact row guides to sections, dock intact', async ({ page }) => {
  const avatars = page.locator('#characters .crew-avatar');
  await expect(avatars).toHaveCount(4);
  await expect(page.locator('#characters')).toContainText('Ani · Astra · Hunter · Pixel');
  await expect(page.locator('#characters .section-head h2')).toHaveText('Meet the crew.');
  await expect(avatars.nth(0)).toHaveAttribute('href', '#about');
  await expect(avatars.nth(1)).toHaveAttribute('href', '#skills');
  await expect(avatars.nth(2)).toHaveAttribute('href', '#experience');
  await expect(avatars.nth(3)).toHaveAttribute('href', '#projects');
  await expect(page.locator('#aniLead')).toHaveCount(1);
  await expect(page.locator('#qaCrewDock .crewBot')).toHaveCount(3);
  // Robot crew look (option B) + Ani lead special
  await expect(page.locator('#characters .crew-robot')).toHaveCount(4);
  await expect(page.locator('#characters .crew-emoji')).toHaveCount(0);
  await expect(page.locator('#qaCrewDock .crew-robot')).toHaveCount(3);
  await expect(page.locator('#aniLead .crew-robot')).toHaveCount(1);
  await expect(page.locator('#characters')).toContainText('👑');
  await expect(page.locator('#characters')).toContainText('LEAD QA');
  await expect(page.locator('#aniLead')).toContainText('LEAD QA');
  await expect(page.locator('.crew-wave')).toHaveCount(0); // waving hand removed
  await expect(page.locator('.hidden-bug')).toHaveCount(0); // bug-hunt game removed
  // Clicking floating Hunter navigates to Experience (no bug hunt)
  await page.locator('#qaCrewDock .crewBot.hunter').click();
  await expect(page).toHaveURL(/#experience$/);
  await expect(page.locator('.hidden-bug')).toHaveCount(0);
});

test('code-style stack replaces skills marquee', async ({ page }) => {
  await expect(page.locator('.marquee')).toHaveCount(0);
  const stack = page.locator('.stack-code');
  await expect(stack).toContainText('const stack');
  await expect(stack).toContainText("'Playwright'");
  await expect(stack).toContainText("'Azure Test Plans'");
});

test('skills use four vertical blocks in one row', async ({ page }) => {
  const skills = page.locator('#skills');
  await expect(skills.locator('.kicker')).toHaveText('05 / SKILLS');
  const cards = skills.locator('.skill-card');
  await expect(cards).toHaveCount(4);
  await expect(cards.locator('h3')).toHaveText(['Automation', 'Languages', 'CI/CD', 'Tools']);
  await expect(cards.nth(0)).toContainText('Playwright (TS/JS)');
  await expect(cards.nth(0)).toContainText('BDD / Cucumber');
  await expect(cards.nth(1)).toContainText('TypeScript');
  await expect(cards.nth(1)).toContainText('SQL');
  await expect(cards.nth(2)).toContainText('GitHub Actions');
  await expect(cards.nth(3)).toContainText('Azure Test Plans');
  await expect(cards.nth(3)).toContainText('Allure Reports');
  await expect(skills.locator('.dashcard')).toHaveCount(0);

  const columns = await skills.locator('.skill-grid').evaluate(el =>
    getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length);
  const viewportWidth = await page.evaluate(() => window.innerWidth);
  expect(columns).toBe(viewportWidth <= 700 ? 2 : 4);
  // Skills as bullet points, left-aligned; block headings stay centered
  await expect(cards.nth(0).locator('.skill-list li')).toHaveCount(6);
  await expect(cards.nth(0).locator('.skill-list li').first()).toHaveText('Playwright (TS/JS)');
  const headingAlign = await cards.nth(0).locator('h3').evaluate(el => getComputedStyle(el).textAlign);
  expect(headingAlign).toBe('center');
  const itemAlign = await cards.nth(0).locator('.skill-list li').first().evaluate(el => getComputedStyle(el).textAlign);
  expect(itemAlign).toBe('left');
  const bullet = await cards.nth(0).locator('.skill-list li').first().evaluate(el => getComputedStyle(el, '::before').content);
  expect(bullet).toContain('•');
  // Compact blocks: narrower container, smaller type, tighter spacing
  const gridWidth = await skills.locator('.skill-grid').evaluate(el => el.getBoundingClientRect().width);
  expect(gridWidth).toBeLessThanOrEqual(viewportWidth <= 700 ? 520 : 860);
  const itemStyle = await cards.nth(0).locator('.skill-list li').first().evaluate(el => {
    const s = getComputedStyle(el);
    return { fontSize: parseFloat(s.fontSize), lineHeight: parseFloat(s.lineHeight) };
  });
  expect(itemStyle.fontSize).toBeLessThanOrEqual(12.5);
  expect(itemStyle.lineHeight).toBeLessThanOrEqual(21);
});

test('removed simulation sections stay removed', async ({ page }) => {
  await expect(page.locator('#realTestingLab')).toHaveCount(0);
  await expect(page.locator('#framework')).toHaveCount(0);
  await expect(page.locator('#caseStudies')).toHaveCount(0);
});

test('no horizontal overflow on the viewport', async ({ page }) => {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(2);
});

test('mobile navigation opens and closes', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Only applies to mobile layout');
  const toggle = page.locator('#mobileNavToggle');
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await page.locator('#primaryNav a[href="#skills"]').click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('api lab real run triggers and shows real counts', async ({ page }) => {
  await page.route('**/api/trigger-api', route => route.fulfill({
    status: 202, contentType: 'application/json',
    body: JSON.stringify({ success: true }),
  }));
  await page.route('**/api/api-results', route => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({
      available: true, status: 'completed', conclusion: 'success',
      runNumber: 42, passed: 10, failed: 0, skipped: 0, total: 10,
      createdAt: new Date().toISOString(), htmlUrl: 'https://github.com/example/run/42',
    }),
  }));
  const card = page.locator('#projects .live-project').nth(1);
  await card.locator('[data-real-run-btn]').click();
  await expect(page.locator('.pass-hint')).toContainText('runtest');
  await page.locator('#passphraseInput').fill('runtest');
  await page.locator('#passphraseSubmit').click();
  await expect(card.locator('[data-real-status]')).toContainText('10/10 passed', { timeout: 10000 });
});

test('playwright lab real run triggers and shows real counts', async ({ page }) => {
  await page.route('**/api/trigger-playwright', route => route.fulfill({
    status: 202, contentType: 'application/json',
    body: JSON.stringify({ success: true }),
  }));
  await page.route('**/api/playwright-results', route => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({
      available: true, status: 'completed', conclusion: 'success',
      runNumber: 99, passed: 14, failed: 0, skipped: 0, total: 14,
      createdAt: new Date().toISOString(), htmlUrl: 'https://github.com/example/run/99',
    }),
  }));
  const card = page.locator('#projects .live-project').first();
  await card.locator('[data-real-run-btn]').click();
  await page.locator('#passphraseInput').fill('test-passphrase');
  await page.locator('#passphraseSubmit').click();
  await expect(card.locator('[data-real-status]')).toContainText('14/14 passed', { timeout: 10000 });
});

test('floating crew glow follows section and hide toggle works', async ({ page }) => {
  await page.locator('#experience').scrollIntoViewIfNeeded();
  await expect(page.locator('#qaCrewDock .crewBot.hunter')).toHaveClass(/crew-active/);
  await page.locator('#qaCrewDock .crewBot.pixel').hover();
  await expect(page.locator('#qaCrewDock .crewBot.pixel')).toHaveCSS('opacity', '1');
  await page.locator('#crewToggle').click();
  await expect(page.locator('#qaCrewDock')).toBeHidden();
  await expect(page.locator('#aniLead')).toBeHidden();
  await expect(page.locator('#crewToggle .eye-off')).toBeVisible();
  await expect(page.locator('#crewToggle .eye-on')).toBeHidden();
  await page.locator('#crewToggle').click();
  await expect(page.locator('#qaCrewDock')).toBeVisible();
});

test('crew roams freely across the page and stays there', async ({ page }) => {
  await expect(page.locator('#qaCrewDock .crewBot.crew-free')).toHaveCount(3);
  await expect(page.locator('#aniLead.crew-free')).toHaveCount(1);
  // Initial scatter moves members away from their dock/lead spots.
  await expect.poll(async () => page.evaluate(() => {
    const els = [...document.querySelectorAll('#qaCrewDock .crewBot, #aniLead')];
    return els.filter(el => {
      const t = getComputedStyle(el).transform;
      return t && t !== 'none';
    }).length;
  }), { timeout: 15000 }).toBeGreaterThanOrEqual(2);
  // Eye toggle still hides the whole roaming crew.
  await page.locator('#crewToggle').click();
  await expect(page.locator('#aniLead')).toBeHidden();
  await expect(page.locator('#qaCrewDock .crewBot.hunter')).toBeHidden();
});

test('crew team bond: standup row has no overlaps, celebration and sleep work', async ({ page }) => {
  // Standup gathers everyone in a row without overlapping.
  await page.evaluate(() => (window as any).qaCrewStandup());
  await page.waitForTimeout(2000);
  const boxes = await page.evaluate(() => {
    const els = [...document.querySelectorAll('#aniLead, #qaCrewDock .crewBot')];
    return els.map(el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  });
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], b = boxes[j];
      const overlap = a.x < b.x + b.w - 2 && a.x + a.w - 2 > b.x && a.y < b.y + b.h - 2 && a.y + a.h - 2 > b.y;
      expect(overlap).toBe(false);
    }
  }
  // Celebration on real tests passing.
  await page.evaluate(() => document.dispatchEvent(new CustomEvent('qa:real-run-complete', { detail: { passed: true, runNumber: 99, counts: '14/14 passed' } })));
  await expect(page.locator('.crew-confetti span').first()).toBeAttached();
  await expect(page.locator('#aniLead.crew-celebrate')).toHaveCount(1);
  // Sleep mode, then wake on mouse move.
  await page.waitForTimeout(5200);
  await page.evaluate(() => (window as any).qaCrewSleepNow());
  await expect(page.locator('body.crew-sleeping')).toHaveCount(1);
  await page.mouse.move(200, 200);
  await expect(page.locator('body.crew-sleeping')).toHaveCount(0);
});

test('scroll animations reveal sections and count stats up', async ({ page }) => {
  await expect(page.locator('html.scroll-anim')).toHaveCount(1);
  await page.locator('#skills').scrollIntoViewIfNeeded();
  await expect(page.locator('#skills')).toHaveClass(/inview/);
  await expect(page.locator('.hero-stats b').first()).toHaveText('115+');
});

test('experience heading sits outside the card like other sections', async ({ page }) => {
  await expect(page.locator('#experience .ps-head h2')).toHaveText('Experience & Impact');
  await expect(page.locator('#experience .exp-card .ps-head')).toHaveCount(0);
  await expect(page.locator('#experience .exp-card #experienceJourney')).toHaveCount(1);
});

test('heading underline grows in and scroll progress bar tracks scroll', async ({ page }) => {
  await expect(page.locator('.scroll-progress')).toHaveCount(1);
  const scaleX = () => page.locator('.scroll-progress span').evaluate(el => {
    const m = getComputedStyle(el).transform.match(/matrix\(([^,]+)/);
    return m ? parseFloat(m[1]) : 0;
  });
  expect(await scaleX()).toBeLessThan(0.05);
  await page.locator('#skills').scrollIntoViewIfNeeded();
  await expect(page.locator('#skills')).toHaveClass(/inview/);
  // Underline (::after) reaches full width after the grow transition.
  await expect.poll(() => page.locator('#skills h2').evaluate(el => {
    const m = getComputedStyle(el, '::after').transform.match(/matrix\(([^,]+)/);
    return m ? parseFloat(m[1]) : 1;
  }), { timeout: 3000 }).toBeGreaterThan(0.95);
  expect(await scaleX()).toBeGreaterThan(0.3);
});
