const fs = require('node:fs');
const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

// Windows reports OneDrive Cloud Files reparse points as symlinks in Dirent,
// although they are ordinary files. Metro then calls readlink() and fails.
// Recheck only entries Windows reports as links so real symlinks still work.
if (process.platform === 'win32') {
  const direntPrototype = fs.Dirent.prototype;
  const originalIsSymbolicLink = direntPrototype.isSymbolicLink;

  direntPrototype.isSymbolicLink = function isActualSymbolicLink() {
    if (!originalIsSymbolicLink.call(this)) return false;

    const parentPath = this.parentPath || this.path;
    if (!parentPath) return true;

    try {
      return fs.lstatSync(path.join(parentPath, this.name)).isSymbolicLink();
    } catch {
      // Keep the original classification if the entry disappears during crawl.
      return originalIsSymbolicLink.call(this);
    }
  };
}

const config = getDefaultConfig(__dirname);
const currentBlockList = config.resolver.blockList;
const blockList = Array.isArray(currentBlockList)
  ? currentBlockList
  : currentBlockList
    ? [currentBlockList]
    : [];
const backendPath = path.join(__dirname, 'backend');
const escapedBackendPath = backendPath.replace(/[|\\{}()[\]^$+*?.]/g, '\\$&');
blockList.push(new RegExp(`^${escapedBackendPath}(?:[\\\\/].*)?$`));
config.resolver.blockList = blockList;

module.exports = config;
