import { describe, expect, it } from "vitest";
import { SignJWT } from "jose";
import { signWebAdminToken, verifyWebAdminToken } from "@/lib/auth-token";

const TEST_SECRET = new TextEncoder().encode("test-secret-that-is-at-least-32-characters-long");
const OTHER_SECRET = new TextEncoder().encode("different-secret-at-least-32-characters-long");

describe("web auth token", () => {
  it("signs and verifies a valid shuttle-web token", async () => {
    const token = await signWebAdminToken(
      { id: "admin-1", username: "fasi", role: "superadmin" },
      TEST_SECRET
    );
    const verified = await verifyWebAdminToken(token, TEST_SECRET);
    expect(verified).toEqual({ id: "admin-1", username: "fasi", role: "superadmin" });
  });

  it("rejects a mobile bearer token (aud: shuttle-mobile)", async () => {
    const mobileToken = await new SignJWT({ username: "fasi", role: "admin" })
      .setProtectedHeader({ alg: "HS256" })
      .setAudience("shuttle-mobile")
      .setSubject("admin-1")
      .setIssuedAt()
      .setExpirationTime("1h")
      .sign(TEST_SECRET);

    expect(await verifyWebAdminToken(mobileToken, TEST_SECRET)).toBeNull();
  });

  it("rejects legacy tokens with no audience claim", async () => {
    const legacyToken = await new SignJWT({ username: "fasi", role: "admin" })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("admin-1")
      .setIssuedAt()
      .setExpirationTime("1h")
      .sign(TEST_SECRET);

    expect(await verifyWebAdminToken(legacyToken, TEST_SECRET)).toBeNull();
  });

  it("rejects tokens signed with a different secret or invalid role", async () => {
    const wrongSecretToken = await signWebAdminToken(
      { id: "admin-1", username: "fasi", role: "admin" },
      OTHER_SECRET
    );
    expect(await verifyWebAdminToken(wrongSecretToken, TEST_SECRET)).toBeNull();

    const badRoleToken = await new SignJWT({ username: "fasi", role: "guest" })
      .setProtectedHeader({ alg: "HS256" })
      .setAudience("shuttle-web")
      .setSubject("admin-1")
      .setIssuedAt()
      .setExpirationTime("1h")
      .sign(TEST_SECRET);
    expect(await verifyWebAdminToken(badRoleToken, TEST_SECRET)).toBeNull();
  });
});
