var assert = require('assert');
var buildRequest = require('../../lib/router/req');

describe('virtual req.param()', function() {
  it('uses the first defined value from the route, body and query', function() {
    var req = buildRequest({url: '/?name=query', body: {name: 'body'}});
    req.params.name = 'route';
    assert.strictEqual(req.param('name'), 'route');
    req.params.name = undefined;
    assert.strictEqual(req.param('name'), 'body');
    req.body.name = undefined;
    assert.strictEqual(req.param('name'), 'query');
    assert.strictEqual(req.param('missing', 'default'), 'default');
  });

  it('keeps falsy values from higher-priority sources', function() {
    [0, false, '', null].forEach(function(value) {
      var req = buildRequest({url: '/?name=query', body: {name: value}});
      assert.strictEqual(req.param('name'), value);
      req.body.name = 'body';
      req.params.name = value;
      assert.strictEqual(req.param('name'), value);
    });
  });

  it('does not use the length of an empty route parameter array', function() {
    var req = buildRequest({url: '/?length=long'});
    assert.strictEqual(req.param('length'), 'long');
  });
});
