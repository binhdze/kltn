const fs = require('node:fs/promises');
const path = require('node:path');
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

module.exports = function withLocalApi(config) {
  if (process.env.APP_ENV === 'production') {
    const apiUrl = process.env.EXPO_PUBLIC_API_URL;
    if (!apiUrl || new URL(apiUrl).protocol !== 'https:' || process.env.VINTRAVEL_ALLOW_LOCAL_HTTP === '1') {
      throw new Error('Set EXPO_PUBLIC_API_URL to the HTTPS backend before building VinTravel for production.');
    }
    return config;
  }
  if (process.env.VINTRAVEL_ALLOW_LOCAL_HTTP !== '1') return config;
  const api = new URL(process.env.EXPO_PUBLIC_API_URL);
  const host = api.hostname;
  const octets = host.split('.').map(Number);
  const privateAddress = octets.length === 4
    && octets.every((octet) => Number.isInteger(octet) && octet >= 0 && octet <= 255)
    && (
    octets[0] === 10 ||
    (octets[0] === 192 && octets[1] === 168) ||
    (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31)
  );
  if (api.protocol !== 'http:' || !privateAddress) {
    throw new Error('VinTravel demo requires an HTTP API on a private IPv4 address.');
  }
  config = withAndroidManifest(config, (mod) => {
    mod.modResults.manifest.application[0].$['android:networkSecurityConfig'] = '@xml/vintravel_local_api';
    return mod;
  });
  return withDangerousMod(config, ['android', async (mod) => {
    const folder = path.join(mod.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res', 'xml');
    await fs.mkdir(folder, { recursive: true });
    await fs.writeFile(path.join(folder, 'vintravel_local_api.xml'), `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <base-config cleartextTrafficPermitted="false" />
    <domain-config cleartextTrafficPermitted="true">
        <domain includeSubdomains="false">${host}</domain>
    </domain-config>
</network-security-config>
`);
    return mod;
  }]);
};
