import { describe, it, expect } from "@jest/globals";
import { request, app, registerUser, createVehicle, createPublishedRide, verifyLicence } from "./helpers.js";

const del = (token) => request(app).delete("/api/users/me").set("Authorization", `Bearer ${token}`);

describe("Delete account", () => {
  it("anonymises the account, signs it out and frees the number and email", async () => {
    const { token, user } = await registerUser();
    await verifyLicence(user.id);
    const res = await del(token);
    expect(res.status).toBe(200);

    // The old session no longer works.
    expect((await request(app).get("/api/users/me").set("Authorization", `Bearer ${token}`)).status).toBe(401);

    // The same number and email can sign up again.
    const again = await registerUser({ phone: user.phone, email: user.email });
    expect(again.user.id).not.toBe(user.id);
  });

  it("is refused while the driver has a published trip", async () => {
    const driver = await registerUser();
    await verifyLicence(driver.user.id);
    const vehicle = await createVehicle(driver.token);
    await createPublishedRide(driver.token, vehicle.id);
    const res = await del(driver.token);
    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/published trips/);
  });

  it("needs a login", async () => {
    expect((await request(app).delete("/api/users/me")).status).toBe(401);
  });
});
