/**
 * Module dependencies
 */

var util = require('util');
var path = require('path');
var glob = require('glob');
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
 * @param  {String} viewPath
 * @return {String|undefined}
 */
var lookupPath = function(viewPath) {
  // Glob treats backslashes as escape characters, so normalize path separators
  // to forward slashes first.  (Glob understands those on Windows as well.)
  var normalizedViewPath = viewPath.split(path.sep).join('/');

  var matches = glob.sync(normalizedViewPath, {
    nocase: true
  });

  if (matches.length === 0) {
    return;
  }

  // If more than one file matched (i.e. there are files which differ only in
  // capitalization), prefer the one matching the requested path exactly.
  var exactMatchIndex = matches.indexOf(normalizedViewPath);

  return path.normalize(matches[exactMatchIndex === -1 ? 0 : exactMatchIndex]);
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

