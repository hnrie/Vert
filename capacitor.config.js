const target = process.env.VERT_APP_URL?.trim();
const config = {
  appId: 'com.vert.app',
  appName: 'Vert',
  webDir: 'www'
};

if (target) {
  const url = URL.canParse(target) ? new URL(target) : undefined;
  if (!url || !['http:', 'https:'].includes(url.protocol)) {
    throw new Error('VERT_APP_URL must be an absolute HTTP or HTTPS URL.');
  }
  config.server = {
    url: url.href,
    cleartext: url.protocol === 'http:',
    androidScheme: 'https'
  };
}

module.exports = config;
