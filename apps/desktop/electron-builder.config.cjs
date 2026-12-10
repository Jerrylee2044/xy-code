'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const notarize = process.env.XY_CODE_DESKTOP_NOTARIZE === 'true';

const azureTrustedSigning = process.env.XY_CODE_DESKTOP_AZURE_TRUSTED_SIGNING === 'true';

const canary = process.env.XY_CODE_DESKTOP_CANARY === 'true';
const preview = process.env.XY_CODE_DESKTOP_PREVIEW === 'true';
if (canary && preview) throw new Error('Canary and Preview builds are mutually exclusive');
const iconChannel = preview ? 'preview' : canary ? 'canary' : null;

const artifactName = preview
  ? 'XYCodePreview-${version}-${os}-${arch}.${ext}'
  : canary
  ? 'XYCodeCanary-${version}-${os}-${arch}.${ext}'
  : 'XYCode-${version}-${os}-${arch}.${ext}';

async function embedTahoeIconCatalog(context) {
  if (context.electronPlatformName !== 'darwin') return;
  if (iconChannel) return;
  const iconPkg = path.join(__dirname, 'build', 'AppIcon.icon');
  if (!fs.existsSync(iconPkg)) return;
  const actool = execFileSync('xcrun', ['-f', 'actool'], { encoding: 'utf8' }).trim();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'icon-car-'));
  execFileSync(
    actool,
    [
      iconPkg,
      '--compile', tmp,
      '--output-format', 'human-readable-text',
      '--notices', '--warnings', '--errors',
      '--output-partial-info-plist', path.join(tmp, 'partial.plist'),
      '--app-icon', 'AppIcon',
      '--include-all-app-icons',
      '--enable-on-demand-resources', 'NO',
      '--development-region', 'en',
      '--target-device', 'mac',
      '--minimum-deployment-target', '26.0',
      '--platform', 'macosx',
    ],
    { stdio: 'inherit' },
  );

  const appDir = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`);
  fs.copyFileSync(path.join(tmp, 'Assets.car'), path.join(appDir, 'Contents', 'Resources', 'Assets.car'));
  const plist = path.join(appDir, 'Contents', 'Info.plist');
  try {
    execFileSync('/usr/libexec/PlistBuddy', ['-c', 'Add :CFBundleIconName string AppIcon', plist]);
  } catch {
    execFileSync('/usr/libexec/PlistBuddy', ['-c', 'Set :CFBundleIconName AppIcon', plist]);
  }
  console.log('[afterPack] embedded Assets.car (CFBundleIconName=AppIcon; .icns kept as pre-Tahoe fallback)');
}

function patchCanaryUpdateConfig(context) {
  if (!canary) return;
  Object.defineProperty(context.packager.appInfo, 'updaterCacheDirName', {
    value: 'xy-code-canary-updater', configurable: true,
  });
  const appDir = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`);
  const yml = context.electronPlatformName === 'darwin'
    ? path.join(appDir, 'Contents', 'Resources', 'app-update.yml')
    : path.join(context.appOutDir, 'resources', 'app-update.yml');
  const src = fs.readFileSync(yml, 'utf8');
  const lineRe = /^updaterCacheDirName: .+$/m;
  const next = lineRe.test(src)
    ? src.replace(lineRe, 'updaterCacheDirName: xy-code-canary-updater')
    : `${src}updaterCacheDirName: xy-code-canary-updater\n`;
  fs.writeFileSync(yml, next);
  console.log('[afterPack] canary updaterCacheDirName=xy-code-canary-updater written into app-update.yml');
}

const LINUX_METAINFO_TEMPLATE = 'com.xycode.code.desktop.metainfo.xml';
const LINUX_METAINFO_NAME = canary ? 'com.xycode.code.desktop.canary.metainfo.xml' : LINUX_METAINFO_TEMPLATE;

function injectLinuxMetainfo(context) {
  if (context.electronPlatformName !== 'linux') return;
  const template = fs.readFileSync(path.join(__dirname, 'build', 'linux', LINUX_METAINFO_TEMPLATE), 'utf8');
  const xml = (canary
    ? template.replaceAll('com.xycode.code.desktop', 'com.xycode.code.desktop.canary')
      .replaceAll('XY Code', 'XY Code Canary')
      .replaceAll('xy-code', 'xy-code-canary')
    : template)
    .replaceAll('@APP_VERSION@', context.packager.appInfo.version)
    .replaceAll('@RELEASE_DATE@', new Date().toISOString().slice(0, 10));
  const appDirTarget = path.join(context.appOutDir, 'usr', 'share', 'metainfo');
  fs.mkdirSync(appDirTarget, { recursive: true });
  fs.writeFileSync(path.join(appDirTarget, LINUX_METAINFO_NAME), xml);
  const debTarget = path.join(context.outDir, 'linux-metainfo');
  fs.mkdirSync(debTarget, { recursive: true });
  fs.writeFileSync(path.join(debTarget, LINUX_METAINFO_NAME), xml);
}

module.exports = {
  appId: preview ? 'com.xycode.code.desktop.preview' : canary ? 'com.xycode.code.desktop.canary' : 'com.xycode.code.desktop',
  productName: preview ? 'XY Code Preview' : canary ? 'XY Code Canary' : 'XY Code',
  copyright: 'Copyright © XY Code',

  afterPack: async (context) => {
    await embedTahoeIconCatalog(context);
    patchCanaryUpdateConfig(context);
    injectLinuxMetainfo(context);
  },

  protocols: preview
    ? []
    : canary
      ? [{ name: 'XY Code Canary', role: 'Viewer', schemes: ['xy-code-canary'] }]
      : [{ name: 'XY Code', role: 'Viewer', schemes: ['xy-code'] }],

  directories: {
    output: 'dist-app',
  },

  npmRebuild: false,
  asar: true,
  electronFuses: {
    grantFileProtocolExtraPrivileges: false,
    resetAdHocDarwinSignature: true,
  },
  asarUnpack: [
    'node_modules/node-pty/**',
  ],

  files: ['out/**', 'package.json'],

  publish: preview
    ? null
    : [
        {
          provider: 'github',
          owner: 'Jerrylee2044',
          repo: 'xy-code',
          releaseType: canary ? 'prerelease' : 'release',
        },
      ],

  extraResources: [
    { from: 'desktop-dist', to: 'desktop-dist' },
    { from: path.resolve(path.dirname(require.resolve('fabric')), '../LICENSE'), to: 'third-party-notices/fabric-LICENSE.txt' },
    { from: 'native/screenshot-window-list/dist', to: 'screenshot-window-list', filter: ['screenshot-window-list', '*.exe', '*.node'] },
    { from: 'native/clamshell-tool/dist', to: 'clamshell-tool', filter: ['clamshell-tool'] },
    { from: 'build/lproj/', to: '.' },
    { from: 'build/', to: 'build/', filter: ['tray*'] },
  ],

  mac: {
    category: 'public.app-category.developer-tools',
    minimumSystemVersion: '13.0.0',
    hardenedRuntime: true,
    gatekeeperAssess: false,
    entitlements: 'build/entitlements.mac.plist',
    entitlementsInherit: 'build/entitlements.mac.plist',
    ...(iconChannel ? { icon: `build/icon-${iconChannel}.icns` } : {}),
    extraResources: iconChannel
      ? [
          { from: `build/icon-${iconChannel}.png`, to: 'build/icon.png' },
          { from: `build/icon-${iconChannel}-dark.png`, to: 'build/icon-dark.png' },
        ]
      : [
          { from: 'build/', to: 'build/', filter: ['icon.png', 'icon-dark.png'] },
        ],
    target: ['dmg', 'zip'],
    artifactName,
    notarize,
    extendInfo: {
      NSDesktopFolderUsageDescription:
        'XY Code only accesses files in your Desktop folder when you open a project located there.',
      NSDocumentsFolderUsageDescription:
        'XY Code only accesses files in your Documents folder when you open a project located there.',
      NSDownloadsFolderUsageDescription:
        'XY Code only accesses files in your Downloads folder when you open a project located there.',
      NSCameraUsageDescription:
        'XY Code only accesses your camera when you allow a website in the built-in browser to use it.',
      NSMicrophoneUsageDescription:
        'XY Code only accesses your microphone when you allow a website in the built-in browser to use it.',
      NSLocationUsageDescription:
        'XY Code only accesses your location when you allow a website in the built-in browser to use it.',
      NSLocalNetworkUsageDescription:
        'XY Code only accesses your local network when agents use Bash or the terminal to connect to devices such as a NAS, server, or development board, or when the built-in browser opens webpages on your local network.',
    },
  },

  win: {
    target: ['nsis'],
    artifactName,
    ...(iconChannel ? { icon: `build/icon-${iconChannel}.ico` } : {}),
    extraResources: [
      { from: iconChannel ? `build/icon-${iconChannel}.ico` : 'build/icon.ico', to: 'build/icon.ico' },
      { from: 'resources-stage/windows-bash', to: 'windows-bash' },
    ],
    ...(azureTrustedSigning
      ? {
          azureSignOptions: {
            endpoint: process.env.AZURE_TRUSTED_SIGNING_ENDPOINT,
            codeSigningAccountName: process.env.AZURE_TRUSTED_SIGNING_ACCOUNT_NAME,
            certificateProfileName: process.env.AZURE_TRUSTED_SIGNING_CERTIFICATE_PROFILE_NAME,
            publisherName: 'NOVASCENT PRIVATE LIMITED',
          },
        }
      : {}),
  },

  nsis: {
    include: preview ? 'build/installer.nsh' : canary ? 'build/installer-canary.nsh' : 'build/installer-stable.nsh',
    oneClick: false,
    perMachine: false,
    allowToChangeInstallationDirectory: true,
  },

  extraMetadata: { desktopName: canary ? 'xy-code-canary.desktop' : 'xy-code.desktop' },

  linux: {
    syncDesktopName: true,
    category: 'Development',
    target: ['AppImage', 'deb', 'rpm'],
    artifactName,
    maintainer: 'XY Code',
    executableName: canary ? 'xy-code-canary' : 'xy-code',
    ...(canary ? { icon: 'build/icon-canary.png' } : {}),
    description: 'XY Code Desktop - Everything you love about XY Code, now on desktop',
  },

  deb: {
    ...(canary ? { packageName: 'xy-code-canary' } : {}),
    fpm: [
      `${path.join(__dirname, 'dist-app', 'linux-metainfo', LINUX_METAINFO_NAME)}=/usr/share/metainfo/${LINUX_METAINFO_NAME}`,
    ],
  },

  rpm: {
    ...(canary ? { packageName: 'xy-code-canary' } : {}),
    fpm: [
      `${path.join(__dirname, 'dist-app', 'linux-metainfo', LINUX_METAINFO_NAME)}=/usr/share/metainfo/${LINUX_METAINFO_NAME}`,
    ],
  },
};
