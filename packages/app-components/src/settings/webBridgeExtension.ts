export const WEBBRIDGE_EXTENSION_LINKS = {
  chrome: {
    label: 'Chrome',
    url: 'https://chromewebstore.google.com/detail/xycode-webbridge/fldmhceldgbpfpkbgopacenieobmligc',
  },
  edge: {
    label: 'Edge',
    url: 'https://microsoftedge.microsoft.com/addons/detail/xycode-webbridge/bnlffdbcfnanfbknnlaflhlhkocccckg',
  },
} as const;

export type WebBridgeBrowser = keyof typeof WEBBRIDGE_EXTENSION_LINKS;
