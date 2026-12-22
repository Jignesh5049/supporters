# OTA code signing

Only the PUBLIC certificate, `certificate.pem`, is committed here, after the client generates the
key pair (docs/release.md, "OTA code signing"). The private key, `private-key.pem`, must never be
committed: it is git-ignored and belongs in the client password manager and in the `production`
GitHub environment, used only to publish updates.

Until `certificate.pem` exists, production builds fail on purpose (see app.config.js).
