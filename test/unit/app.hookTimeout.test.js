var assert = require('assert');
var Sails = require('../../lib').constructor;

describe('hook timeout diagnostic', function () {
  function neverCompletes() {
    return {
      initialize: function (cb) {
        // Intentionally never call the callback.
      }
    };
  }

  it('reports the effective timeout and its per-hook setting', function (done) {
    new Sails().lift({
      globals: false,
      log: {level: 'silent'},
      loadHooks: ['slow'],
      hooks: {slow: neverCompletes},
      hookTimeout: 100,
      slow: {_hookTimeout: 20}
    }, function (err) {
      assert(err);
      assert.equal(err.code, 'E_HOOK_TIMEOUT');
      assert(err.message.indexOf('Currently it is 20.') !== -1, err.message);
      assert(err.message.indexOf('sails.config["slow"]._hookTimeout') !== -1, err.message);
      assert(err.message.indexOf('--hookTimeout=') === -1, err.message);
      return done();
    });
  });

  it('uses the actual config key when a hook overrides it', function (done) {
    var hook = function () {
      return neverCompletes();
    };
    hook.configKey = 'customName';

    new Sails().lift({
      globals: false,
      log: {level: 'silent'},
      loadHooks: ['slow'],
      hooks: {slow: hook},
      customName: {_hookTimeout: 25}
    }, function (err) {
      assert(err);
      assert.equal(err.code, 'E_HOOK_TIMEOUT');
      assert(err.message.indexOf('Currently it is 25.') !== -1, err.message);
      assert(err.message.indexOf('sails.config["customName"]._hookTimeout') !== -1, err.message);
      assert(err.message.indexOf('--hookTimeout=') === -1, err.message);
      return done();
    });
  });

  it('keeps the global timeout advice without a per-hook override', function (done) {
    new Sails().lift({
      globals: false,
      log: {level: 'silent'},
      loadHooks: ['slow'],
      hooks: {slow: neverCompletes},
      hookTimeout: 20
    }, function (err) {
      assert(err);
      assert.equal(err.code, 'E_HOOK_TIMEOUT');
      assert(err.message.indexOf('Currently it is 20.') !== -1, err.message);
      assert(err.message.indexOf('sails lift --hookTimeout=40000') !== -1, err.message);
      return done();
    });
  });
});
