import { createRoot } from 'react-dom/client';
import React from 'react';
import { VaultInjectedApp } from './VaultInjectedApp';
// @ts-ignore
import styles from '../popup/index.css?inline'; // Import styles as string

console.log('Freelancer Vault Content Script Loaded');

const MOUNT_POINT_ID = 'freelancer-vault-root';

function inject() {
    if (document.getElementById(MOUNT_POINT_ID)) return;

    const host = document.createElement('div');
    host.id = MOUNT_POINT_ID;
    document.body.appendChild(host);

    const shadow = host.attachShadow({ mode: 'open' });

    // Inject Styles
    const styleSheet = document.createElement('style');
    styleSheet.textContent = styles;
    shadow.appendChild(styleSheet);

    // Mount React
    const rootElement = document.createElement('div');
    rootElement.id = 'app-root';
    shadow.appendChild(rootElement);

    const root = createRoot(rootElement);
    root.render(
        <React.StrictMode>
        <VaultInjectedApp />
        </React.StrictMode>
    );
}

// Inject immediately (run_at: document_end handled by manifest)
inject();

// Also listen for navigation changes (SPA)
let lastUrl = location.href;
new MutationObserver(() => {
    const url = location.href;
    if (url !== lastUrl) {
        lastUrl = url;
        inject();
    }
}).observe(document, { subtree: true, childList: true });
