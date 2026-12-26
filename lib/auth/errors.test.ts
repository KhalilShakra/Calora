import assert from "node:assert/strict";
import test from "node:test";
import { authErrorKey } from "./errorKey.ts";

test("rate limit is not shown as an invalid email", () => {
  assert.equal(authErrorKey("email rate limit exceeded"), "auth.errRate");
});

test("confirmation send failure is not shown as an invalid email", () => {
  assert.equal(authErrorKey("Error sending confirmation email"), "auth.errSend");
});

test("a real invalid email still asks for a valid address", () => {
  assert.equal(authErrorKey("Unable to validate email address: invalid format"), "auth.errEmail");
});

test("an existing account keeps the sign-in hint", () => {
  assert.equal(
    authErrorKey("A user with this email address has already been registered"),
    "auth.errExists",
  );
});
