// Dynamic wrapper over app.json. It adds OTA code signing when the public certificate is present
// and refuses to build a production binary without it, so an unsigned-update app can never ship.
// The private key never enters the repo (docs/release.md, "OTA code signing").
const { existsSync } = require('node:fs');
const { join } = require('node:path');

const CERTIFICATE = 'code-signing/certificate.pem';

// Deep-link domain: the host of EXPO_PUBLIC_WEB_ORIGIN (src/config/web-origin.ts), so share links
// and the app's universal-link / app-link claims always name the same domain.
const WEB_HOST = new URL(process.env.EXPO_PUBLIC_WEB_ORIGIN || 'https://supporters.in').host;

const withDeepLinkDomain = (base) => ({
  ...base,
  ios: { ...base.ios, associatedDomains: [`applinks:${WEB_HOST}`] },
  android: {
    ...base.android,
    intentFilters: (base.android.intentFilters ?? []).map((filter) => ({
      ...filter,
      data: filter.data.map((d) => (d.scheme === 'https' ? { ...d, host: WEB_HOST } : d)),
    })),
  },
});

module.exports = ({ config: base }) => {
  // Preview builds get their own Android application id and name, so a tester build installs
  // beside a future store build instead of replacing it. APP_VARIANT comes from the profile's env in
  // eas.json, which eas-cli also applies on the machine that starts the build. EAS_BUILD_PROFILE
  // exists only on the EAS builder, so using it here gives the two sides different fingerprints
  // and EAS rejects the build with "Runtime version mismatch".
  const withDomain = withDeepLinkDomain(base);
  const config =
    process.env.APP_VARIANT === 'preview'
      ? {
          ...withDomain,
          name: `${base.name} Preview`,
          android: { ...withDomain.android, package: `${base.android.package}.preview` },
        }
      : withDomain;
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
