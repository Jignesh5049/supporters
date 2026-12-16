// Dynamic wrapper over app.json. It adds OTA code signing when the public certificate is present
// and refuses to build a production binary without it, so an unsigned-update app can never ship.
// The private key never enters the repo (docs/release.md, "OTA code signing").
const { existsSync } = require('node:fs');
const { join } = require('node:path');

const CERTIFICATE = 'code-signing/certificate.pem';

module.exports = ({ config: base }) => {
  // Preview builds get their own Android application id and name, so a tester build installs
  // beside a future store build instead of replacing it.
  const config =
    process.env.EAS_BUILD_PROFILE === 'preview'
      ? {
          ...base,
          name: `${base.name} Preview`,
          android: { ...base.android, package: `${base.android.package}.preview` },
        }
      : base;
  const hasCertificate = existsSync(join(__dirname, CERTIFICATE));
  if (!hasCertificate) {
    if (['production', 'apk-release'].includes(process.env.EAS_BUILD_PROFILE)) {
      throw new Error(
        `Missing ${CERTIFICATE}: a production build must embed the OTA code-signing certificate. See docs/release.md.`,
      );
    }
    return config;
  }
  return {
    ...config,
    updates: {
      ...config.updates,
      codeSigningCertificate: `./${CERTIFICATE}`,
      codeSigningMetadata: { keyid: 'main', alg: 'rsa-v1_5-sha256' },
    },
  };
};
