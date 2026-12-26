import {
    AttributeType,
    ComponentFrameworkMockGenerator,
    ShkoOnline,
    StringPropertyMock,
} from '@shko.online/componentframework-mock';
import mockLookupObjects from '../lib/index.js';

const table = (LogicalName: string, DisplayName: string, PrimaryNameAttribute: string, ...columns: string[]) =>
    ({
        LogicalName,
        DisplayName,
        EntitySetName: `${LogicalName}s`,
        PrimaryIdAttribute: `${LogicalName}id`,
        PrimaryNameAttribute,
        Attributes: [`${LogicalName}id`, PrimaryNameAttribute, ...columns].map((name, index) => ({
            LogicalName: name,
            AttributeType: index === 0 ? AttributeType.Uniqueidentifier : AttributeType.String,
        })),
    }) as unknown as ShkoOnline.EntityMetadata;

class Control {
    init() {}
    updateView() {}
    getOutputs() {
        return {};
    }
    destroy() {}
}

/** Opens a lookup in the page of a test, and keeps its answer in `window.answer` */
const start = (container?: HTMLElement) => {
    const generator = new ComponentFrameworkMockGenerator(
        Control as never,
        { value: StringPropertyMock },
        document.createElement('div'),
    );
    const db = generator.metadata;
    db.initMetadata([
        table('account', 'Account', 'name', 'city'),
        table('contact', 'Contact', 'fullname'),
        table('savedquery', 'View', 'name', 'fetchxml'),
    ]);
    const init = (set: string, value: object[]) => db.initItems({ '@odata.context': `#${set}`, value } as never);
    init('accounts', [
        { accountid: 'a1', name: 'Adventure Works', city: 'Tirana' },
        { accountid: 'a2', name: "O'Neil & Sons", city: 'Durrës' },
        { accountid: 'a3', name: 'Contoso', city: 'Tirana' },
    ]);
    init('contacts', [{ contactid: 'c1', fullname: 'Ana Works' }]);
    init('savedquerys', [
        {
            savedqueryid: 'V1',
            name: 'Accounts in Tirana',
            fetchxml:
                '<fetch><entity name="account"><attribute name="name"/><order attribute="name" descending="true"/>' +
                '<filter type="and"><condition attribute="city" operator="eq" value="Tirana"/></filter></entity></fetch>',
        },
    ]);
    const remove = mockLookupObjects(generator as never, { container });
    const open = (options: object) => {
        const state = window as unknown as { answer: unknown };
        state.answer = 'waiting';
        generator.context.utils.lookupObjects(options as never).then((answer) => (state.answer = answer));
    };
    return { open, remove };
};
Object.assign(window, { start });
