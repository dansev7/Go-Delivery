const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// packages/mobile/ sits outside this folder and has no packages of its own:
// watch it, and let its imports find the packages installed here.
config.watchFolders = [path.resolve(__dirname, '../../packages/mobile')];
config.resolver.nodeModulesPaths = [path.resolve(__dirname, 'node_modules')];

module.exports = config;
