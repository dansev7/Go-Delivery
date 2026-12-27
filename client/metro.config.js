const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

// inlineRem 16 keeps the sizes the screens were designed with (the default is 14)
module.exports = withNativeWind(getDefaultConfig(__dirname), { input: './global.css', inlineRem: 16, disableTypeScriptGeneration: true });
