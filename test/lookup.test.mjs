import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { after, before, beforeEach, describe, it } from 'node:test';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

/** The answers are the ones of a model-driven app, measured on 26 December 2026 (Dataverse 9.2) */
describe('lookupobjects-mock', () => {
    let server, browser, page;
    const errors = [];

    before(async () => {
        server = await createServer({ configFile: false, root: 'test', logLevel: 'error', server: { port: 0 } });
        await server.listen();
        browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
    });
    after(async () => {
        await browser?.close();
        await server?.close();
    });
    beforeEach(async () => {
        await page?.close();
        errors.length = 0;
        page = await browser.newPage();
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(server.resolvedUrls.local[0]);
        await page.waitForFunction(() => window.start);
        await page.evaluate(() => (window.lookup = window.start()));
    });

    const open = (options) => page.evaluate((value) => window.lookup.open(value), options);
    const answer = () => page.evaluate(() => window.answer);
    const click = (name) => page.getByRole('dialog').getByRole('button', { name, exact: true }).click();
    const search = async (text = '') => {
        await page.getByRole('searchbox').fill(text);
        await page.getByRole('searchbox').press('Enter');
    };
    const results = () => page.locator('li:has(> button.so\\.min-h-12)').allTextContents();

    it('works on any page, and leaves the page as it was', async () => {
        const look = () =>
            page.evaluate(() => [getComputedStyle(document.body).margin, document.body.innerHTML.length]);
        const heading = () =>
            page
                .locator('h1')
                .first()
                .evaluate((h1) => getComputedStyle(h1).fontSize);
        const before = await look();
        await open({ entityTypes: ['account'] });
        await page.getByRole('dialog', { name: 'Lookup Records' }).waitFor();
        assert.equal(await page.evaluate(() => document.activeElement.getAttribute('role')), 'searchbox');
        assert.equal(await heading(), '40px');
        await click('Cancel');
        assert.deepEqual(await answer(), []);
        assert.deepEqual(await look(), before);
        assert.deepEqual(errors, []);
    });

    it('answers with the selected record', async () => {
        await open({ entityTypes: ['account'] });
        await search();
        assert.deepEqual(await results(), ['Adventure Works', "O'Neil & Sons", 'Contoso']);
        await click('Contoso');
        await click('Add');
        assert.deepEqual(await answer(), [{ entityType: 'account', id: 'a3', name: 'Contoso' }]);
    });

    it('answers with an empty list when nothing is selected', async () => {
        for (const button of ['Add', 'Cancel', 'Close']) {
            await open({ entityTypes: ['account'] });
            await click(button);
            assert.deepEqual(await answer(), []);
        }
    });

    it('selects more than one record', async () => {
        await open({ entityTypes: ['account'], allowMultiSelect: true });
        await search();
        await click('Contoso');
        await click('Adventure Works');
        assert.deepEqual(await results(), ["O'Neil & Sons"]);
        await click('Remove Contoso');
        await click('Add');
        assert.deepEqual(await answer(), [{ entityType: 'account', id: 'a1', name: 'Adventure Works' }]);
    });

    it('finds a name with an apostrophe', async () => {
        await open({ entityTypes: ['account'] });
        await search("o'neil");
        assert.deepEqual(await results(), ["O'Neil & Sons"]);
        assert.deepEqual(errors, []);
    });

    it('uses the filters of the control', async () => {
        const filterXml =
            '<filter type="or"><condition attribute="city" operator="eq" value="Durrës"/>' +
            '<condition attribute="name" operator="eq" value="Contoso"/></filter>';
        await open({ entityTypes: ['account'], filters: [{ entityLogicalName: 'account', filterXml }] });
        await search();
        assert.deepEqual(await results(), ["O'Neil & Sons", 'Contoso']);
        await search('con');
        assert.deepEqual(await results(), ['Contoso']);
        await click('Cancel');

        await open({ entityTypes: ['account'], filters: [{ entityLogicalName: 'contact', filterXml }] });
        await search();
        assert.equal((await results()).length, 3);
    });

    it('uses the default view, and only that one', async () => {
        await open({ entityTypes: ['account'], defaultViewId: '{v1}' });
        await search();
        assert.deepEqual(await results(), ['Contoso', 'Adventure Works']);
        await click('Cancel');
        for (const options of [{ viewIds: ['V1'] }, { defaultViewId: 'missing' }]) {
            await open({ entityTypes: ['account'], ...options });
            await search();
            assert.equal((await results()).length, 3);
            await click('Cancel');
        }
    });

    it('keeps the table that is chosen in the next search', async () => {
        await open({ entityTypes: ['account', 'contact'], defaultEntityType: 'contact' });
        await search('works');
        assert.deepEqual(await results(), ['Adventure Works', 'Ana Works']);
        await click('Contact');
        assert.deepEqual(await results(), ['Ana Works']);
        await search();
        assert.deepEqual(await results(), ['Ana Works']);
        await click('All');
        assert.equal((await results()).length, 4);
    });

    it('says why it can not search', async () => {
        const filterXml = '<filter><condition attribute="missing" operator="eq" value="1"/></filter>';
        await open({ entityTypes: ['account'], filters: [{ entityLogicalName: 'account', filterXml }] });
        await search();
        assert.match(await page.getByRole('alert').textContent(), /missing/);
        await click('Cancel');
        await open({ entityTypes: ['lead'] });
        await search();
        assert.match(await page.getByRole('alert').textContent(), /'lead' is not initialized/);
        assert.deepEqual(errors, []);
    });

    it('uses the container, and is removed with the story', async () => {
        await page.evaluate(() => {
            const section = document.body.appendChild(document.createElement('section'));
            window.lookup = window.start(section);
        });
        await open({ entityTypes: ['account'] });
        await page.locator('section').getByRole('dialog').waitFor();
        await page.evaluate(() => window.lookup.remove());
        assert.equal(await page.locator('section > *').count(), 0);
        assert.equal(await answer(), 'waiting');
    });

    it('loads in Node with import and with require, without its own React next to it', async () => {
        const { default: mock, mockLookupObjects } = await import('@shko.online/lookupobjects-mock');
        const require = createRequire(import.meta.url);
        assert.equal(mock, mockLookupObjects);
        assert.equal(typeof require('@shko.online/lookupobjects-mock').default, 'function');
        assert.throws(() => mock({}), /on a page/);
        assert.equal(require('../package.json').dependencies, undefined);
    });
});
