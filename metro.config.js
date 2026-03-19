const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Exclude node_modules_old from watching — it's a 500MB leftover that bloats Watchman
config.watchFolders = [__dirname];
config.resolver.blockList = [
  /node_modules_old\/.*/,
];

config.resolver.alias = {
  '@/components': path.resolve(__dirname, 'src/components'),
  '@/theme': path.resolve(__dirname, 'src/theme'),
  '@/store': path.resolve(__dirname, 'src/store'),
  '@/hooks': path.resolve(__dirname, 'src/hooks'),
  '@/services': path.resolve(__dirname, 'src/services'),
  '@/types': path.resolve(__dirname, 'src/types'),
  '@/mocks': path.resolve(__dirname, 'src/mocks'),
  '@/utils': path.resolve(__dirname, 'src/utils'),
};

module.exports = config;
