// Run only in a disposable Compose container (see docs/launch.md).
import assert from "node:assert/strict";

const restoring = process.argv[2] === "restore";
assert.ok(restoring || process.argv[2] === "seed");
const auth = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts";
const bill =
  "http://127.0.0.1:8080/v1/projects/demo-whohad/databases/(default)/documents/bills/restore-test";
const login = await fetch(
  `${auth}:${restoring ? "signInWithPassword" : "signUp"}?key=demo-whohad`,
  {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "restore@example.com",
      password: "synthetic-only",
      returnSecureToken: true,
    }),
  },
);
assert.equal(login.status, 200);
const { localId, idToken } = await login.json();
const fields = {
  ownerId: { stringValue: localId },
  draft: {
    mapValue: {
      fields: { title: { stringValue: "Test lunch" }, receipt: { stringValue: "12.50" } },
    },
  },
};
const result = await fetch(bill, {
  method: restoring ? "GET" : "PATCH",
  headers: { Authorization: `Bearer ${idToken}`, "Content-Type": "application/json" },
  body: restoring ? undefined : JSON.stringify({ fields }),
});
assert.equal(result.status, 200);
assert.deepEqual((await result.json()).fields, fields);
assert.equal((await fetch(bill)).status, 403);
console.log(
  restoring ? "Restored account and private fixture; guest denied." : "Seeded private fixture.",
);
