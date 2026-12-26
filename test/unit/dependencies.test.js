/**
 * Module dependencies
 */

var assert = require('assert');
var fs = require('fs');
var path = require('path');
var glob = require('glob');


describe('package.json dependencies', function (){

  it('should include every package that is required from `lib/` and `bin/`', function (){
    var pathToSails = path.resolve(__dirname, '../..');
    var dependencies = require('../../package.json').dependencies;

    var undeclared = [];
    glob.sync('{lib,bin}/**/*.js', { cwd: pathToSails }).forEach(function (relPath){
      fs.readFileSync(path.join(pathToSails, relPath), 'utf8').split('\n').forEach(function (line, i){

        // Skip comments.
        if (line.match(/^\s*(\/\/|\/?\*)/)) { return; }

        // Look for `require('foo')`, `require('foo/bar')`, and `require('@foo/bar')`, ignoring relative paths.
        var matches = line.match(/\brequire\((['"])(@[^\/'"]+\/)?[^.\/'"][^\/'"]*/);
        if (!matches) { return; }
        var packageName = matches[0].replace(/^require\(['"]/, '');

        // Skip Node core modules.  (`require.resolve()` returns their names as-is.)
        try {
          if (require.resolve(packageName) === packageName) { return; }
        } catch (unusedErr) { /* Not installed, so definitely not a core module. */ }

        if (!dependencies[packageName]) {
          undeclared.push(packageName + ' (' + relPath + ':' + (i+1) + ')');
        }
      });
    });

    assert.deepEqual(undeclared, []);
  });

});
