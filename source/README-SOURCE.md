# Soltan Shahr source 1.0.5

Complete source as built for APK 1.0.5 (Life Album), including the first-street intro background.
Binary assets (images/audio/fonts) are stored as `.b64` text files because the GitHub connector cannot push binaries. Restore them first:

    node scripts/decode-assets.mjs
    npm ci
    npm test
