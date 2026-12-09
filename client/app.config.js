// Reads app.json, and when APP_VARIANT=development (the "development" build
// profile in eas.json) turns it into "Timelines Dev": its own bundle id and
// app group, so the test app sits next to the TestFlight app on the iPhone
// instead of replacing it. Production builds and over-the-air updates don't
// set APP_VARIANT, so they get app.json unchanged.
const IS_DEV = process.env.APP_VARIANT === 'development';

module.exports = ({ config }) => {
  if (!IS_DEV) return config;
  const bundleIdentifier = `${config.ios.bundleIdentifier}.dev`;
  return {
    ...config,
    name: 'Timelines Dev',
    ios: { ...config.ios, bundleIdentifier },
    plugins: config.plugins.map((p) =>
      Array.isArray(p) && p[0] === 'expo-widgets'
        ? [p[0], { ...p[1], groupIdentifier: `group.${bundleIdentifier}` }]
        : p
    ),
  };
};
