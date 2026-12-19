/**
 * Module dependencies
 */

var assert = require('assert');
var path = require('path');
var fs = require('fs');
var tmp = require('tmp');
var View = require('root-require')('lib/hooks/http/view');

tmp.setGracefulCleanup();


describe('HTTP hook :: view lookup', function() {

  var viewsDir;

  beforeEach(function() {
    viewsDir = tmp.dirSync({gracefulCleanup: true, unsafeCleanup: true}).name;
  });

  it('should return the actual capitalization of a view file on disk', function() {
    fs.mkdirSync(path.join(viewsDir, 'Account'));
    fs.writeFileSync(path.join(viewsDir, 'Account', 'ProfilePage.ejs'), '<!-- profile page -->');

    var view = new View('account/profilepage', {
      defaultEngine: 'ejs',
      root: viewsDir,
      engines: {'.ejs': function() {}}
    });

    assert.equal(view.path, path.join(viewsDir, 'Account', 'ProfilePage.ejs'));
  });

  it('should return the actual capitalization when falling back to an index view', function() {
    fs.mkdirSync(path.join(viewsDir, 'Account'));
    fs.writeFileSync(path.join(viewsDir, 'Account', 'Index.ejs'), '<!-- index -->');

    var view = new View('account', {
      defaultEngine: 'ejs',
      root: viewsDir,
      engines: {'.ejs': function() {}}
    });

    assert.equal(view.path, path.join(viewsDir, 'Account', 'Index.ejs'));
  });

  it('should not return a path when the requested view does not exist', function() {
    var view = new View('account/missing', {
      defaultEngine: 'ejs',
      root: viewsDir,
      engines: {'.ejs': function() {}}
    });

    assert.strictEqual(view.path, undefined);
  });

});
