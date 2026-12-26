import type { MetadataDB } from '@shko.online/componentframework-mock';

type LookupValue = ComponentFramework.LookupValue;

/**
 * The options that a model-driven app uses. The types of the component framework don't have the filters.
 */
export type LookupOptions = ComponentFramework.UtilityApi.LookupOptions & {
    filters?: { entityLogicalName: string; filterXml: string }[];
};

const parseXml = (xml: string) => {
    const xmlDocument = new DOMParser().parseFromString(xml, 'text/xml');
    if (xmlDocument.getElementsByTagName('parsererror').length > 0) {
        throw new Error(`This is not valid XML: ${xml}`);
    }
    return xmlDocument;
};

const childrenOf = (element: Element, ...tagNames: string[]) =>
    Array.from(element.children).filter(({ tagName }) => tagNames.includes(tagName));

const toKey = (id: unknown) => `${id}`.replace(/[{}]/g, '').toLowerCase();

/** The view that the lookup opens with, when the story has it in the table `savedquery` */
const findView = (db: MetadataDB, entityType: string, viewId?: string): Element | undefined => {
    if (!viewId || !db.getTableMetadata('savedquery')) return undefined;
    const { rows, entityMetadata } = db.GetAllRows('savedquery');
    const idAttribute = entityMetadata?.PrimaryIdAttribute || 'savedqueryid';
    const fetchXml = rows.find((row) => toKey(row[idAttribute]) === toKey(viewId))?.fetchxml;
    const entity = fetchXml && parseXml(fetchXml).getElementsByTagName('entity')[0];
    return entity?.getAttribute('name') === entityType ? entity : undefined;
};

/**
 * Finds the records of a table for the lookup, with the filters of the control and the text of the search.
 * @throws when the mock doesn't support a filter
 */
export const findRecords = (
    db: MetadataDB,
    entityType: string,
    { defaultViewId, filters = [] }: LookupOptions,
    search?: string,
): LookupValue[] => {
    const metadata = db.getTableMetadata(entityType);
    if (!metadata) {
        throw new Error(`The table '${entityType}' is not initialized`);
    }
    const idAttribute = metadata.PrimaryIdAttribute;
    const nameAttribute = metadata.PrimaryNameAttribute || 'name';

    const fetchXml = parseXml('<fetch><entity /></fetch>');
    const entity = fetchXml.documentElement.children[0];
    const append = (parent: Element, tagName: string, attributes: { [name: string]: string }) => {
        const element = parent.appendChild(fetchXml.createElement(tagName));
        Object.keys(attributes).forEach((name) => element.setAttribute(name, attributes[name]));
        return element;
    };
    entity.setAttribute('name', entityType);
    [idAttribute, nameAttribute].forEach((name) => append(entity, 'attribute', { name }));

    // All the filters are in one, because a query has the filter of the view, the control and the search
    const filter = append(entity, 'filter', { type: 'and' });
    const view = findView(db, entityType, defaultViewId);
    if (view) {
        childrenOf(view, 'filter').forEach((child) => filter.append(fetchXml.importNode(child, true)));
        childrenOf(view, 'order').forEach((child) => entity.append(fetchXml.importNode(child, true)));
    }
    filters
        .filter(({ entityLogicalName }) => entityLogicalName === entityType)
        .forEach(({ filterXml }) => filter.append(fetchXml.importNode(parseXml(filterXml).documentElement, true)));
    if (search) {
        append(filter, 'condition', { attribute: nameAttribute, operator: 'like', value: `%${search}%` });
    }
    if (filter.children.length === 0) filter.remove();

    return db
        .SelectUsingFetchXml(fetchXml)
        .map((row) => ({ entityType, id: row[idAttribute], name: row[nameAttribute] }));
};
