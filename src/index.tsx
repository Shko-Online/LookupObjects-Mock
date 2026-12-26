import type { MockGenerator, ShkoOnline } from '@shko.online/componentframework-mock';
import React from 'react';
import ReactDOM from 'react-dom';
import LookupComponent from './LookupComponent';
import styles from './LookupCss.css?inline';

export interface LookupObjectsOptions {
    /**
     * Where the lookup is added. The default is the body of the page.
     */
    container?: HTMLElement;
}

/**
 * Shows the lookup that a control opens with `lookupObjects`, with the records of the in-memory database.
 * Use it before `ExecuteInit`.
 * @returns A function that removes an open lookup from the page, for when the story changes
 */
export const mockLookupObjects = <
    TInputs extends ShkoOnline.PropertyTypes<TInputs>,
    TOutputs extends ShkoOnline.KnownTypes<TOutputs>,
>(
    mockGenerator: MockGenerator<TInputs, TOutputs>,
    options: LookupObjectsOptions = {},
): (() => void) => {
    if (typeof document === 'undefined') {
        throw new Error(
            'mockLookupObjects shows a lookup on a page. Tests without a page have the answer of the mock.',
        );
    }
    const openLookups = new Set<() => void>();

    mockGenerator.context.utils.lookupObjects.callsFake(
        (lookupOptions) =>
            new Promise((resolve) => {
                const root = document.createElement('div');
                const style = document.createElement('style');
                const content = document.createElement('div');
                style.textContent = styles;
                root.className = 'so-lookup';
                root.append(style, content);
                (options.container ?? document.body).append(root);

                const unmount = () => {
                    ReactDOM.unmountComponentAtNode(content);
                    root.remove();
                    openLookups.delete(unmount);
                };
                openLookups.add(unmount);
                ReactDOM.render(
                    <LookupComponent
                        db={mockGenerator.metadata}
                        lookupOptions={lookupOptions}
                        resolve={resolve}
                        unmount={unmount}
                    />,
                    content,
                );
            }),
    );

    return () => openLookups.forEach((unmount) => unmount());
};

export default mockLookupObjects;
