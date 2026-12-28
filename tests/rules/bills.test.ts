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
