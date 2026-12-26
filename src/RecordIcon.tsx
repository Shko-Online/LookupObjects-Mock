import React from 'react';

/** The icon of a record. The page around the lookup doesn't have one that is sure to exist. */
function RecordIcon({ className }: { className: string }) {
    return (
        <svg aria-hidden="true" className={className} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <rect fill="#0369a1" height="20" rx="4" width="20" x="2" y="2" />
            <path d="M7 8h10M7 12h10M7 16h6" stroke="#fff" strokeLinecap="round" strokeWidth="1.8" />
        </svg>
    );
}

export default RecordIcon;
