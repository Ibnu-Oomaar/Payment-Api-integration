const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  createSifaloBasicAuthHeader,
  getSifaloFailureMessage,
  getSifaloGateway,
  parseSifaloResponse,
  sanitizeSifaloResponse,
} = require("../dist/src/helpers/sifalopay.js");

test("builds the documented Basic authentication header", () => {
  assert.equal(
    createSifaloBasicAuthHeader("test-user", "test-api-key"),
    `Basic ${Buffer.from("test-user:test-api-key", "utf8").toString("base64")}`
  );
});

test("maps the selected wallets to documented SifaloPay gateways", () => {
  assert.equal(getSifaloGateway("zaad"), "waafi");
  assert.equal(getSifaloGateway("waafi"), "waafi");
  assert.equal(getSifaloGateway("premier_wallet"), "pbwallet");
  assert.equal(getSifaloGateway("edahab"), "edahab");
});

test("parses only JSON object responses from SifaloPay", () => {
  assert.deepEqual(parseSifaloResponse('{"code":601}'), { code: 601 });
  assert.equal(parseSifaloResponse("<html>error</html>"), null);
  assert.equal(parseSifaloResponse("null"), null);
});

test("sanitizes credentials and account-like values from provider text", () => {
  assert.equal(
    sanitizeSifaloResponse(
      "Authorization: Basic dGVzdA==, api_key=test-secret, account 252621111111",
      ["test-secret"]
    ),
    "Authorization: Basic [REDACTED], api_key=[REDACTED], account [REDACTED]"
  );
});

test("explains SifaloPay credential and required-field rejections", () => {
  assert.match(getSifaloFailureMessage("0", null), /API username or key/);
  assert.match(getSifaloFailureMessage("404", null), /required field/);
});

test("uses a provider failure message when one is available", () => {
  assert.equal(getSifaloFailureMessage("600", "Declined"), "Declined");
  assert.match(getSifaloFailureMessage("600", null), /did not accept the payment/);
});
