/**
 * Test dependencies
 */

var assert = require('assert');
var execFile = require('child_process').execFile;
var path = require('path');
var fs = require('fs-extra');
var tmp = require('tmp');


describe('Running sails run', function() {
  var sailsBin = path.resolve('./bin/sails.js');
  var tmpDir;
  var appDir;

  // Create a tiny app (and some files outside of it), without changing the current working directory.
  before(function() {
    tmpDir = tmp.dirSync({gracefulCleanup: true, unsafeCleanup: true});
    appDir = path.join(tmpDir.name, 'app');

    // Write a script which outputs the specified label, as well as its `foo` input.
    function writeScript(relPath, label) {
      fs.outputFileSync(path.join(appDir, relPath),
        'module.exports = {\n'+
        '  friendlyName: \'Test script\',\n'+
        '  habitat: \'machine\',\n'+
        '  inputs: { foo: { type: \'string\' } },\n'+
        '  fn: function (inputs, exits) { console.log(\'ran '+label+'\', inputs.foo||\'\'); return exits.success(); }\n'+
        '};\n'
      );
    }
    writeScript('scripts/flat.js', 'flat');
    writeScript('scripts/a/b.js', 'a/b');
    writeScript('scripts/a/b/c.js', 'a/b/c');
    writeScript('scripts/v1.0/d.js', 'v1.0/d');
    writeScript('scripts/both/ways.js', 'both/ways');
    writeScript('node_modules/sails-run-installed/index.js', 'installed');
    writeScript('node_modules/sails-run-installed/lib/index.js', 'installed/lib');
    writeScript('node_modules/@org/sails-run-scoped/index.js', 'scoped');
    writeScript('outside.js', 'outside');
    writeScript('../outside.js', 'outside');
    fs.outputFileSync(path.join(appDir, 'package.json'), JSON.stringify({
      name: 'test-app',
      scripts: {
        'npm-script': 'echo ran npm-script',
        'nested/npm-script': 'echo ran nested/npm-script',
        'both/ways': 'echo ran both/ways'
      }
    }));
  });

  function testRun(args, expectedOutput) {
    it('`sails run '+args.join(' ')+'` should output "'+expectedOutput+'"', function(done) {
      execFile('node', [sailsBin, 'run'].concat(args), {cwd: appDir}, function(err, stdout, stderr) {
        if (err) { return done(new Error(err.message + '\n' + stderr)); }
        try { assert.equal(stdout.trim(), expectedOutput); } catch (e) { return done(e); }
        return done();
      });
    });
  }

  function testFailure(scriptName, expectedMessage) {
    it('`sails run '+scriptName+'` should fail', function(done) {
      execFile('node', [sailsBin, 'run', scriptName], {cwd: appDir}, function(err, stdout, stderr) {
        try {
          assert(err, 'Expected a non-zero exit code');
          assert.equal(stdout, '');
          assert(stderr.indexOf(expectedMessage) !== -1, 'Unexpected output: '+stderr);
        } catch (e) { return done(e); }
        return done();
      });
    });
  }

  describe('with a script in the top level of `scripts/`', function() {
    testRun(['flat'], 'ran flat');
    testRun(['flat.js'], 'ran flat');
    testRun(['scripts/flat.js'], 'ran flat');
    testRun(['flat', '--foo=bar'], 'ran flat bar');
  });

  describe('with a script in a subdirectory of `scripts/`', function() {
    testRun(['a/b'], 'ran a/b');
    testRun(['a/b.js'], 'ran a/b');
    testRun(['scripts/a/b.js'], 'ran a/b');
    testRun(['a/b/c'], 'ran a/b/c');
    testRun(['v1.0/d.js'], 'ran v1.0/d');
    testRun(['a/b', '--foo=bar'], 'ran a/b bar');
    testFailure('a/nonexistent', 'No matching script is defined at `scripts/a/nonexistent.js`.');
  });

  describe('with a script from package.json or node_modules', function() {
    testRun(['npm-script'], 'ran npm-script');
    testRun(['nested/npm-script'], 'ran nested/npm-script');
    testRun(['installed'], 'ran installed');
    testRun(['@org/scoped'], 'ran scoped');
    testFailure('installed/lib', 'Unknown script');
    testFailure('both/ways', 'too ambiguous');
  });

  describe('with a path outside of `scripts/`', function() {
    testFailure('../outside', 'Cannot run `../outside`.');
    testFailure('scripts/../outside.js', 'Cannot run `../outside.js`.');
    testFailure('a/../../outside', 'Cannot run `a/../../outside`.');
    testFailure('@org/../../../outside', 'Cannot run `@org/../../../outside`.');
    testFailure('/outside', 'Cannot run `/outside`.');
    testFailure('scripts//outside', 'Cannot run `/outside`.');
  });

});
