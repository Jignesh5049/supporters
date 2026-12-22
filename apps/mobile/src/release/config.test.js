/* eslint-env node, jest */
// Plain JS on purpose, like ../security/config.test.js: it reads checked-in release config with
// Node's fs. It fails the build if someone loosens a release setting, ships a debug build, or
// commits a secret.
const { readFileSync, readdirSync, existsSync } = require('node:fs');
const { join } = require('node:path');

const root = join(__dirname, '..', '..');
const repo = join(root, '..', '..');
const readJson = (file) => JSON.parse(readFileSync(join(root, file), 'utf8'));
const app = readJson('app.json').expo;
const eas = readJson('eas.json');
const workflow = (name) => readFileSync(join(repo, '.github', 'workflows', name), 'utf8');

describe('EAS build profiles', () => {
  it('builds production Android as an App Bundle and never as a dev client', () => {
    expect(eas.build.production.android.buildType).toBe('app-bundle');
    expect(eas.build.production.developmentClient).toBeUndefined();
    expect(eas.build.production.distribution).toBeUndefined(); // store, not internal
  });

  it('builds preview Android as an APK for internal testers', () => {
    expect(eas.build.preview.android.buildType).toBe('apk');
    expect(eas.build.preview.distribution).toBe('internal');
    expect(eas.build.preview.developmentClient).toBeUndefined();
  });

  it('builds a signed APK separately from store submission', () => {
    expect(eas.build['apk-release']).toMatchObject({
      extends: 'production',
      autoIncrement: false,
      android: { buildType: 'apk' },
    });
    expect(eas.submit['apk-release']).toBeUndefined();
  });

  it('gives every profile its own update channel, named like the profile', () => {
    for (const [name, profile] of Object.entries(eas.build)) {
      expect(profile.channel).toBe(name);
    }
  });

  it('uses the fingerprint runtime version policy so OTA reaches only compatible binaries', () => {
    expect(app.runtimeVersion).toEqual({ policy: 'fingerprint' });
    expect(app.plugins).toContain('expo-updates');
    expect(app.updates.url).toBe(`https://u.expo.dev/${app.extra.eas.projectId}`);
  });
});

describe('store submission profile', () => {
  it('has a production submit profile for both stores', () => {
    expect(eas.submit.production.android.track).toBe('internal');
    expect(eas.submit.production.ios).toBeDefined();
  });

  it('holds only placeholders, never real credentials or key files', () => {
    const text = JSON.stringify(eas.submit);
    expect(text).not.toMatch(/serviceAccountKeyPath|ascApiKey|appleId|appleTeamId|BEGIN .*KEY/);
    expect(eas.submit.production.ios.ascAppId).toMatch(/^REPLACE_WITH_|^\d+$/);
  });
});

describe('preview build identity', () => {
  const dynamicConfig = require('../../app.config.js');

  it('installs beside a store build with its own application id', () => {
    const before = process.env.APP_VARIANT;
    process.env.APP_VARIANT = eas.build.preview.env.APP_VARIANT;
    try {
      const config = dynamicConfig({ config: app });
      expect(config.android.package).toBe(`${app.android.package}.preview`);
      expect(config.name).toBe(`${app.name} Preview`);
    } finally {
      if (before === undefined) delete process.env.APP_VARIANT;
      else process.env.APP_VARIANT = before;
    }
  });

  it.each(Object.keys(eas.build))(
    'gives %s the same config on the EAS builder as on the machine that starts the build',
    (profile) => {
      const before = process.env.EAS_BUILD_PROFILE;
      try {
        delete process.env.EAS_BUILD_PROFILE;
        const starter = dynamicConfig({ config: app });
        process.env.EAS_BUILD_PROFILE = profile;
        expect(dynamicConfig({ config: app })).toEqual(starter);
      } finally {
        if (before === undefined) delete process.env.EAS_BUILD_PROFILE;
        else process.env.EAS_BUILD_PROFILE = before;
      }
    },
  );

  it('leaves the store application id alone for production', () => {
    expect(dynamicConfig({ config: app }).android.package).toBe(app.android.package);
  });
});

describe('OTA update signing', () => {
  const dynamicConfig = require('../../app.config.js');
  const certificate = join(root, 'code-signing', 'certificate.pem');

  it.each(['production', 'apk-release'])(
    'requires the signing certificate for %s (fails closed)',
    (profile) => {
      const before = process.env.EAS_BUILD_PROFILE;
      process.env.EAS_BUILD_PROFILE = profile;
      try {
        const build = () => dynamicConfig({ config: app });
        if (existsSync(certificate)) {
          expect(build().updates.codeSigningCertificate).toBe('./code-signing/certificate.pem');
          expect(build().updates.codeSigningMetadata).toEqual({
            keyid: 'main',
            alg: 'rsa-v1_5-sha256',
          });
        } else {
          expect(build).toThrow(/code-signing\/certificate\.pem/);
        }
      } finally {
        if (before === undefined) delete process.env.EAS_BUILD_PROFILE;
        else process.env.EAS_BUILD_PROFILE = before;
      }
    },
  );

  it('keeps private keys out of the committed code-signing folder', () => {
    const dir = join(root, 'code-signing');
    const files = existsSync(dir) ? readdirSync(dir) : [];
    expect(files.filter((name) => name !== 'certificate.pem' && name !== 'README.md')).toEqual([]);
    if (existsSync(certificate)) {
      expect(readFileSync(certificate, 'utf8')).not.toMatch(/PRIVATE KEY/);
    }
  });
});

describe('iOS privacy manifest', () => {
  const manifest = app.ios.privacyManifests;

  it('declares no tracking', () => {
    expect(manifest.NSPrivacyTracking).toBe(false);
    expect(manifest.NSPrivacyTrackingDomains).toEqual([]);
  });

  it('gives an approved reason for every required-reason API category', () => {
    expect(manifest.NSPrivacyAccessedAPITypes.length).toBeGreaterThan(0);
    for (const entry of manifest.NSPrivacyAccessedAPITypes) {
      expect(entry.NSPrivacyAccessedAPIType).toMatch(/^NSPrivacyAccessedAPICategory\w+$/);
      expect(entry.NSPrivacyAccessedAPITypeReasons.length).toBeGreaterThan(0);
    }
  });

  it('never marks collected data as used for tracking', () => {
    for (const data of manifest.NSPrivacyCollectedDataTypes) {
      expect(data.NSPrivacyCollectedDataTypeTracking).toBe(false);
    }
  });
});

describe('release stripping', () => {
  it('removes console.log in production bundles but keeps warn and error', () => {
    const babel = readFileSync(join(root, 'babel.config.js'), 'utf8');
    expect(babel).toMatch(/transform-remove-console/);
    expect(babel).toMatch(/exclude: \['error', 'warn'\]/);
  });
});

describe('release workflows', () => {
  const release = workflow('mobile-release.yml');
  const preview = workflow('mobile-preview.yml');

  it('runs the release on mobile-v* tags only, behind the protected production environment', () => {
    expect(release).toMatch(/tags: \['mobile-v\*'\]/);
    expect(release).toMatch(/environment: production/);
    expect(release).toMatch(/needs: checks/);
    expect(release).toMatch(/--profile production/);
    expect(release).not.toMatch(/--profile (development|preview)/);
  });

  it('keeps the debug APK workflow off tags so a tag never ships a debug build', () => {
    expect(workflow('build-apk.yml')).not.toMatch(/tags:/);
  });

  it('attaches only the signed APK to an unpublished draft on manual dispatch', () => {
    const apk = workflow('build-apk.yml');
    expect(apk).toContain('workflow_dispatch:');
    expect(apk).toContain("inputs.release_tag == ''");
    expect(apk).toContain('needs: build-release-apk');
    expect(apk).toContain('--verify-tag --draft');
    expect(apk).toContain('application-debuggable');
    expect(apk).not.toMatch(/--auto-submit|--clobber|--draft=false/);
  });

  it.each([
    ['mobile-release.yml', release],
    ['mobile-preview.yml', preview],
  ])(
    '%s pins actions to SHAs, reads only contents and uses an environment token',
    (_name, text) => {
      const uses = [...text.matchAll(/uses:\s*(\S+)/g)].map((m) => m[1]);
      expect(uses.length).toBeGreaterThan(0);
      for (const ref of uses) expect(ref).toMatch(/@[0-9a-f]{40}$/);
      expect(text).toMatch(/^permissions:\n {2}contents: read$/m);
      expect(text).not.toMatch(/: write/);
      expect(text).toMatch(/token: \$\{\{ secrets\.EXPO_TOKEN \}\}/);
      expect(text).toMatch(/environment: (production|preview)/);
    },
  );

  it('starts preview builds on dev pushes to mobile paths or by hand, and never submits', () => {
    expect(preview).toMatch(/workflow_dispatch:/);
    expect(preview).toContain('branches: [dev]');
    expect(preview).toContain('- apps/mobile/**');
    expect(preview).toMatch(/cancel-in-progress: true/);
    expect(preview).toMatch(/--profile preview .*--no-wait/);
    expect(preview).not.toMatch(/--auto-submit|eas submit|tags:/);
  });

  it('waits for the EAS result, so a failed preview build turns the run red', () => {
    expect(preview).toMatch(/eas build:view/);
    expect(preview).toMatch(/ERRORED[\s\S]*exit 1/);
  });

  it('skips the preview build, without failing, when the Expo token is absent', () => {
    expect(preview).toMatch(/present=false/);
    expect(preview).toMatch(/GITHUB_STEP_SUMMARY/);
    expect(preview).toContain("if: steps.token.outputs.present == 'true'");
  });

  it('never publishes a build to a GitHub release or an artifact from the EAS preview flow', () => {
    expect(preview).not.toMatch(/upload-artifact|action-gh-release|gh release/);
  });
});
