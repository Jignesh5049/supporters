module.exports = function (api) {
  // Part of the Babel cache key, so a release bundle never reuses a development transform.
  const isProduction = api.env('production');
  return {
    // NativeWind compiles className props; babel-preset-expo adds the worklets plugin for Reanimated.
    presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }], 'nativewind/babel'],
    // Mobile spec, Security: no console.log in release builds. warn and error stay for Sentry.
    plugins: isProduction ? [['transform-remove-console', { exclude: ['error', 'warn'] }]] : [],
  };
};
