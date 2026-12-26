
# Lookup Objects Mock

Mocking PCF [`lookupObjects`](https://learn.microsoft.com/en-us/power-apps/developer/component-framework/reference/utility/lookupobjects) to simplify writing stories for your components.


## Screenshots

![LookupScreenshot](https://github.com/Shko-Online/LookupObjects-Mock/assets/107688754/1e47b1e4-021c-430f-aa29-6a992748f396)

## Usage
First you should install `@shko.online/lookupobjects-mock` in your project:

```cmd
npm i -D @shko.online/lookupobjects-mock
```

Call `mockLookupObjects` in your story before `ExecuteInit`:

```typescript
import { mockLookupObjects } from '@shko.online/lookupobjects-mock';

const removeLookup = mockLookupObjects(mockGenerator);
mockGenerator.ExecuteInit();
// when the story changes
removeLookup();
```

The lookup works on any page, not only in Storybook. It is added to the body of the page, or to the `container` of the options: `mockLookupObjects(mockGenerator, { container })`.

## What the lookup shows

The records come from the in-memory database of [`@shko.online/componentframework-mock`](https://github.com/Shko-Online/ComponentFramework-Mock), so initialize the tables and their records in the story.

- `filters` of the control are used, with the FetchXML conditions that the mock supports. The lookup says so when it can't use one.
- `defaultViewId` is used when the story has that view in the table `savedquery`, with its `fetchxml`. Like in a model-driven app, `viewIds` alone don't filter the records.
- "Add" without a selection, "Cancel" and the close button answer with an empty list.

React is inside of the package, so it doesn't meet the React of your control.

For dialogs and popups use [`@shko.online/dialogs-mock`](https://github.com/Shko-Online/Dialogs-Mock).

## Development

```cmd
npm install
npm run storybook
npm run build
npm test
```

The tests use Chromium: install it with `npx playwright-core install chromium`, or set `CHROMIUM_PATH`.

## License

[MIT](https://github.com/Shko-Online/LookupObjects-Mock/blob/main/LICENSE)

