import { expect, onTestFinished, test } from "vitest";

const auth = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts";
const bills = "http://127.0.0.1:8080/v1/projects/demo-whohad/databases/(default)/documents/bills";

async function account(action: "signUp" | "delete", body: object) {
  const response = await fetch(`${auth}:${action}?key=demo-whohad`, {
    method: "POST",
    redirect: "error",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  expect(response.status).toBe(200);
  return response.json();
}

async function signUp(anonymous = false) {
  const credentials = anonymous
    ? {}
    : { email: `${crypto.randomUUID()}@example.com`, password: crypto.randomUUID() };
  const { localId, idToken } = await account("signUp", { ...credentials, returnSecureToken: true });
  onTestFinished(async () => {
    await account("delete", { idToken });
  });
  return { uid: localId, token: idToken };
}

test("a link permits one claim per serving until revoked or expired", async () => {
  const owner = await signUp();
  const other = await signUp();
  const base = bills.replace(/bills$/, "invitations");
  const url = `${base}/${crypto.randomUUID()}`;
  const string = (stringValue: string) => ({ stringValue });
  const fields = {
    ownerId: string(owner.uid),
    people: { arrayValue: { values: [string("Alex"), string("Sam")] } },
    servings: { mapValue: { fields: { s1: string("Rice"), s2: string("Tea") } } },
    claims: { mapValue: { fields: {} } },
    revoked: { booleanValue: false },
    createdAt: { timestampValue: new Date().toISOString() },
  };
  async function send(path: string, data?: object, token?: string) {
    const response = await fetch(path, {
      method: data ? "PATCH" : "GET",
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: data && JSON.stringify({ fields: data }),
    });
    return response.status;
  }
  expect(await send(url, fields)).toBe(403);
  expect(await send(url, fields, other.token)).toBe(403);
  expect(await send(url, fields, owner.token)).toBe(200);
  expect(await send(url)).toBe(200);
  expect(await send(base)).toBe(403);
  expect(
    await send(`${url}?updateMask.fieldPaths=ownerId`, { ownerId: string(other.uid) }, other.token),
  ).toBe(403);
  expect(
    await send(`${url}?updateMask.fieldPaths=people`, {
      people: { arrayValue: { values: [string("Other")] } },
    }),
  ).toBe(403);
  const claim = (key: string, name: string) =>
    send(`${url}?updateMask.fieldPaths=lastClaim&updateMask.fieldPaths=claims.${key}`, {
      lastClaim: string(key),
      claims: { mapValue: { fields: { [key]: string(name) } } },
    });
  expect(await claim("s3", "Alex")).toBe(403);
  expect(await claim("s1", "Unknown")).toBe(403);
  expect((await Promise.all([claim("s1", "Alex"), claim("s1", "Sam")])).sort()).toEqual([200, 403]);
  expect(
    await send(url, {
      ...fields,
      lastClaim: string("s2"),
      claims: { mapValue: { fields: { s2: string("Sam") } } },
    }),
  ).toBe(403);
  const revoke = (token?: string) =>
    send(`${url}?updateMask.fieldPaths=revoked`, { revoked: { booleanValue: true } }, token);
  expect(await revoke(other.token)).toBe(403);
  expect(await revoke(owner.token)).toBe(200);
  expect(await send(url)).toBe(403);
  expect(await claim("s2", "Sam")).toBe(403);
  expect(await send(url, undefined, owner.token)).toBe(200);
  const expired = `${base}/${crypto.randomUUID()}`;
  expect(
    await send(
      expired,
      { ...fields, createdAt: { timestampValue: "2020-01-01T00:00:00Z" } },
      "owner",
    ),
  ).toBe(200);
  expect(await send(expired)).toBe(403);
  expect(
    await send(`${expired}?updateMask.fieldPaths=lastClaim&updateMask.fieldPaths=claims.s1`, {
      lastClaim: string("s1"),
      claims: { mapValue: { fields: { s1: string("Sam") } } },
    }),
  ).toBe(403);
});

test("only a signed-in bill owner can save, read, update and delete a private bill", async () => {
  const owner = await signUp();
  const other = await signUp();
  const guest = await signUp(true);
  const url = `${bills}/${crypto.randomUUID()}`;

  async function request(method: string, token?: string, ownerId?: string) {
    const response = await fetch(url, {
      method,
      redirect: "error",
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: ownerId && JSON.stringify({ fields: { ownerId: { stringValue: ownerId } } }),
    });
    return response.status;
  }

  expect(await request("PATCH", undefined, owner.uid)).toBe(403);
  expect(await request("PATCH", guest.token, guest.uid)).toBe(403);
  expect(await request("PATCH", other.token, owner.uid)).toBe(403);
  expect(await request("PATCH", owner.token, owner.uid)).toBe(200);
  expect(await request("GET", owner.token)).toBe(200);
  expect(await request("PATCH", owner.token, other.uid)).toBe(403);
  for (const token of [undefined, guest.token, other.token]) {
    expect(await request("GET", token)).toBe(403);
    expect(await request("PATCH", token, owner.uid)).toBe(403);
    expect(await request("PATCH", token, other.uid)).toBe(403);
    expect(await request("DELETE", token)).toBe(403);
  }
  expect(await request("PATCH", owner.token, owner.uid)).toBe(200);
  expect(await request("DELETE", owner.token)).toBe(200);
});
