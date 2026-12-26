import type { MetadataDB } from '@shko.online/componentframework-mock';
import type { LookupOptions } from './findRecords';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { findRecords } from './findRecords';
import SingleEntityFilter from './SingleEntityFilter';
import MultiEntityFilter from './MultiEntityFilter';
import Header from './Header';
import Footer from './Footer';

import RecordIcon from './RecordIcon';
import SelectedRecord from './SelectedRecord';
import SearchLookup from './SearchLookup';

interface ILookupComponentProps {
    unmount: () => void;
    resolve: (value: ComponentFramework.LookupValue[] | PromiseLike<ComponentFramework.LookupValue[]>) => void;
    lookupOptions: LookupOptions;
    db: MetadataDB;
}

function LookupComponent({ unmount, resolve, lookupOptions, db }: ILookupComponentProps) {
    const { allowMultiSelect, entityTypes } = lookupOptions;
    const [results, setResults] = useState<ComponentFramework.LookupValue[]>(null);
    const [selected, setSelected] = useState<ComponentFramework.LookupValue[]>(null);
    const [entityFilter, setEntityFilter] = useState<string>();
    const [error, setError] = useState<string>();
    const selectedIds = useMemo(() => selected?.map((i) => i.id) || [], [selected]);
    const inpuRef = useRef<HTMLInputElement>();
    const close = useCallback(
        (value: ComponentFramework.LookupValue[]) => {
            unmount();
            resolve(value);
        },
        [resolve, unmount],
    );
    const onCloseClick = useCallback(() => close([]), [close]);
    // A model-driven app answers with an empty list when nothing is selected
    const onAddClick = useCallback(() => close(selected || []), [close, selected]);

    const searchRecords = useCallback(
        (search?: string, entity = entityFilter) => {
            try {
                const records = entityTypes
                    .filter((entityType) => !entity || entityType === entity)
                    .flatMap((entityType) => findRecords(db, entityType, lookupOptions, search));
                setError(undefined);
                setResults(records.filter(({ id }) => !selectedIds.includes(id)));
            } catch (e) {
                setError((e as Error).message);
                setResults(null);
            }
        },
        [db, entityFilter, entityTypes, lookupOptions, selectedIds],
    );

    const onEntityFilter = useCallback(
        (entity?: string) => {
            setEntityFilter(entity);
            searchRecords(inpuRef.current?.value, entity || '');
        },
        [searchRecords],
    );

    const OnSearchClick = useCallback(() => searchRecords(inpuRef.current?.value), [searchRecords]);

    useEffect(() => inpuRef.current?.focus(), []);

    const onSelect = useCallback(
        (lookup: ComponentFramework.LookupValue) => {
            if (allowMultiSelect) {
                setSelected((prev) => {
                    return prev ? [...prev, lookup] : [lookup];
                });
                setResults((prev) => {
                    return prev.filter((i) => i.id !== lookup.id);
                });
            } else {
                setSelected([lookup]);
                setResults(null);
            }
        },
        [allowMultiSelect],
    );

    const onUnSelect = useCallback(
        (lookup: ComponentFramework.LookupValue) => {
            setSelected((prev) => {
                const state = prev.filter((item) => item.id !== lookup.id);
                return state.length === 0 ? null : state;
            });
            if (allowMultiSelect) setResults((prev) => [...prev, lookup]);
            if (inpuRef?.current?.value) inpuRef.current.value = '';
        },
        [allowMultiSelect],
    );

    const lookForRecords = useMemo(() => {
        if (lookupOptions.entityTypes.length > 1) {
            return 'Look for records';
        }
        const metadata = db.getTableMetadata(lookupOptions.entityTypes[0]);
        return 'Look for ' + (metadata?.DisplayCollectionName || metadata?.DisplayName || metadata?.LogicalName);
    }, [db, lookupOptions.entityTypes]);

    const entityTypesFilter = useMemo(() => {
        const metadata = db.getTableMetadata(lookupOptions.entityTypes[0]);
        return lookupOptions.entityTypes.length === 1 ? (
            <SingleEntityFilter entity={metadata?.DisplayName || metadata?.LogicalName} />
        ) : (
            <MultiEntityFilter
                db={db}
                entityFilter={entityFilter}
                entityTypes={lookupOptions.entityTypes}
                onEntityFilter={onEntityFilter}
                results={results}
            />
        );
    }, [db, entityFilter, lookupOptions.entityTypes, onEntityFilter, results]);

    return (
        <div className="so.fixed so.top-0 so.bottom-0 so.right-0 so.left-0 so.z-50 so.w-full so.bg-opacity-30 so.bg-black so.flex so.justify-end">
            <div
                aria-label="Lookup Records"
                aria-modal="true"
                className="so.flex so.flex-col so.h-full so.box-border so.bg-white so.border-solid so.border-2 so.border-transparent so.overflow-auto so.flex-nowrap so.w-[400px] so.content-start so.outline-none so.text-neutral-800 so.font-sans so.font-normal so.antialiased so.visible"
                role="dialog"
            >
                <section className="so.flex so.flex-col so.flex-1">
                    <Header onCloseClick={onCloseClick} />
                    <div
                        className="so.flex so.overflow-visible so.mb-6 so.mx-2 so.mt-4 so.justify-between so.h-full so.flex-col"
                        role="presentation"
                    >
                        <div className="so.flex so.w-full" role="presentation">
                            <div className="so.max-w-full so.flex-1 so.flex" role="presentation">
                                <div
                                    className="so.flex so.flex-col so.w-full so.border so.border-zinc-100 so.border-solid"
                                    role="presentation"
                                >
                                    <div className="so.flex so.w-full" role="presentation">
                                        <div className="so.rounded so.w-full so.bg-gray-100" role="presentation">
                                            <div aria-atomic="true" role="status"></div>
                                            {selected === null && (
                                                <SearchLookup
                                                    inputRef={inpuRef}
                                                    lookForRecords={lookForRecords}
                                                    onSearchClick={OnSearchClick}
                                                    searchRecords={searchRecords}
                                                />
                                            )}
                                            {selected != null && (
                                                <SelectedRecord
                                                    allowMultiSelect={allowMultiSelect}
                                                    inputRef={inpuRef}
                                                    onSearchClick={OnSearchClick}
                                                    onUnSelect={onUnSelect}
                                                    searchRecords={searchRecords}
                                                    selected={selected}
                                                />
                                            )}
                                        </div>
                                    </div>
                                    <div className="so.w-full so.flex so.flex-1 so.flex-col" role="presentation">
                                        {error && (
                                            <span className="so.p-2 so.text-sm so.text-red-700" role="alert">
                                                The mock can&apos;t search: {error}
                                            </span>
                                        )}
                                        {results === null && !error && (
                                            <span className="so.p-2 so.text-sm so.leading-8 so.cursor-default so.text-neutral-800">
                                                Type to search or press Enter to browse
                                            </span>
                                        )}
                                        {results?.length === 0 && (
                                            <span className="so.p-2 so.text-sm so.leading-8 so.cursor-default so.text-neutral-800">
                                                No records found. Create a new record.
                                            </span>
                                        )}
                                        {results?.length > 0 && entityTypesFilter}
                                        {results?.length > 0 && (
                                            <ul className="so.flex-1 so.flex-col so.scroll-auto">
                                                {results.map((r) => (
                                                    <li className="so.flex" key={r.id}>
                                                        <button
                                                            className="so.flex so.flex-1  so.gap-x-1 so.min-h-12 so.items-center so.overflow-hidden so.rounded hover:so.bg-gray-200"
                                                            key={r.id}
                                                            onClick={() => onSelect(r)}
                                                            type="button"
                                                        >
                                                            <div className="so.justify-start so.flex so.text-sm so.items-center so.px-1">
                                                                <RecordIcon className="so.h-6 so.w-6" />
                                                            </div>
                                                            <div className="so.flex-1 so.truncate so.text-start">
                                                                {r.name}
                                                            </div>
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <Footer onAddClick={onAddClick} onCloseClick={onCloseClick} />
                </section>
            </div>
        </div>
    );
}

export default LookupComponent;
