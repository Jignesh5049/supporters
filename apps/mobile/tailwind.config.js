const uiNative = require('@supporters/ui-native/tailwind-preset');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.tsx', './app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}', uiNative.content],
  presets: [uiNative],
};
