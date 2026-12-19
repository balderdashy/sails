/**
 * Module dependencies
 */

var fs = require('fs');
var util = require('util');
var path = require('path');
var ExpressView = require('express/lib/view');
var expressUtils = require('express/lib/utils');



/**
 * `lookupPath()`
 *
 * Helper function to find the actual path on disk for the specified view path.
 * Returns `undefined` if no matching file exists.
 *
 * Matching is case-insensitive, so the returned path reflects the actual
 * capitalization of the file (and its parent directories) on disk.  This is
 * important on case-sensitive filesystems, where returning the requested path
 * as-is would fail to open a view whose filename differs only in case.
 *
 * The path is walked one directory at a time (instead of using a glob)
 * because glob's case-insensitive matching cannot handle absolute Windows
 * paths such as `C:\...`.
 *
 * @param  {String} viewPath
 * @return {String|undefined}
 */
var lookupPath = function(viewPath) {
  var resolvedViewPath = path.resolve(viewPath);
  var rootPath = path.parse(resolvedViewPath).root;
  var segments = resolvedViewPath.slice(rootPath.length).split(path.sep).filter(Boolean);

  var currentPath = rootPath;
  for (var i = 0; i < segments.length; i++) {
    var entries;
    try {
      entries = fs.readdirSync(currentPath);
    } catch (err) {
      // A missing (or unreadable) directory just means there is no match.
      if (['ENOENT', 'ENOTDIR', 'EACCES', 'EPERM'].indexOf(err.code) !== -1) {
        return;
      }
      throw err;
    }

    // Prefer an entry matching the requested segment exactly, but fall back
    // to the first case-insensitive match.
    var segment = segments[i];
    var match = entries.indexOf(segment) !== -1 ? segment : null;
    if (!match) {
      for (var j = 0; j < entries.length; j++) {
        if (entries[j].toLowerCase() === segment.toLowerCase()) {
          match = entries[j];
          break;
        }
      }
    }

    if (!match) {
      return;
    }
    currentPath = path.join(currentPath, match);
  }

  return currentPath;
};


/**
 * @constructs {SailsView}
 */
function SailsView (name, options) {
  ExpressView.call(this, name, options);
}
util.inherits(SailsView, ExpressView);

SailsView.prototype.lookup = function(viewPath) {
  var viewExt = this.ext;
  var rootPath = this.root;

  // <path>.<engine>
  if (!expressUtils.isAbsolute(viewPath)) {
    viewPath = path.join(rootPath, viewPath);
  }
  var resolvedPath = lookupPath(viewPath);
  if (resolvedPath) {
    return resolvedPath;
  }

  // <path>/index.<engine>
  viewPath = path.join(path.dirname(viewPath), path.basename(viewPath, viewExt), 'index' + viewExt);
  return lookupPath(viewPath);
};


module.exports = SailsView;

