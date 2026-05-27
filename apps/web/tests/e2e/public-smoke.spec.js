import { expect, test } from "@playwright/test";

test("home page and brand pages surface enterprise catalog content", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", {
      name: /industrial cleaning & hygiene solutions for every industry/i
    })
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: /shop by category/i })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /popular industrial and hygiene products/i })
  ).toBeVisible();

  await page.goto("/brands/godrej-aer");
  await expect(
    page.getByRole("heading", { name: "Godrej aer", exact: true })
  ).toBeVisible();
  await expect(page.getByText(/godrej aer/i).first()).toBeVisible();

  await page.goto("/products/godrej-aer-power-pocket");
  await expect(page.getByRole("heading", { name: /godrej aer power pocket/i })).toBeVisible();
  await expect(page.getByText(/small spaces/i).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /view brand page/i })).toBeVisible();
});

test("contact and support journeys show real Bhavy Traders details", async ({ page }) => {
  await page.goto("/contact");
  await expect(
    page.getByText(/S\.K\. Tile Compound, Sarkhej, Ahmedabad/i).first()
  ).toBeVisible();
  await expect(
    page.getByRole("main").getByText(/bhavytraders2015@gmail\.com/i).first()
  ).toBeVisible();
  await expect(
    page.getByRole("main").getByText(/\+91 84016 67272/i).first()
  ).toBeVisible();

  await page.goto("/support");
  await expect(
    page.getByRole("heading", { name: /real contact channels for support/i })
  ).toBeVisible();
  await expect(page.getByText(/Sales & Quotations/i)).toBeVisible();
  await expect(
    page.getByText(/Monday to Saturday, 9:30 AM to 7:00 PM/i).first()
  ).toBeVisible();
});

test("lead forms validate and submit with a mocked API", async ({ page }) => {
  await page.route("**/public/leads", async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Allow-Methods": "POST, OPTIONS"
        }
      });
      return;
    }

    await route.fulfill({
      status: 201,
      contentType: "application/json",
      headers: {
        "Access-Control-Allow-Origin": "*"
      },
      body: JSON.stringify({
        id: "lead-1",
        status: "NEW",
        assignedToId: "sales-1"
      })
    });
  });

  await page.goto("/request-quotation");

  await page.getByLabel("Contact Person").fill("Procurement Manager");
  await page.getByLabel("Company / Institution").fill("Premium Stay Hotels");
  await page.getByLabel("Email").fill("procurement@premiumstay.in");
  await page.getByLabel("Phone").fill("+919999999999");
  await page.getByLabel("Industry").fill("Hospitality");
  await page.getByLabel("Subject").fill("Monthly housekeeping requirement");
  await page.getByLabel("City / Delivery Zone").fill("Ahmedabad");
  await page.getByLabel("Requirement Details").fill(
    "Need recurring jumbo tissue rolls, garbage bags, hand sanitizer, and Godrej aer refills for two hotels."
  );

  await page.getByRole("button", { name: /submit request/i }).click();

  await expect(
    page.getByText(/your request has been submitted/i)
  ).toBeVisible();
});

test("protected admin routes and missing products fail safely", async ({ page }) => {
  await page.goto("/admin/request-quotes");
  await expect(page).toHaveURL(/\/login\?next=%2Fadmin%2Frequest-quotes/);

  await page.goto("/products/not-a-real-product");
  await expect(
    page.getByText(/404|not found|could not be found/i).first()
  ).toBeVisible();
});

test("login rejects external return destinations after authentication", async ({ page }) => {
  await page.route("**/auth/login", async (route) => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ user: { role: "REGISTERED_CUSTOMER" } })
  }));

  await page.goto("/login?next=https%3A%2F%2Fevil.example%2Fredirect");
  await page.getByLabel("Email").fill("buyer@example.com");
  await page.getByLabel("Password").fill("safe-password");
  await page.getByRole("button", { name: /^login$/i }).click();

  await expect(page).toHaveURL(/\/account$/);
});

test("registration collects billing and separate shipping address details", async ({ page }) => {
  await page.goto("/register");

  await expect(page.getByRole("heading", { name: /account details/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /billing address/i })).toBeVisible();
  await page.getByLabel(/shipping address is the same/i).uncheck();
  await expect(page.getByRole("heading", { name: /shipping address/i })).toBeVisible();
  await expect(page.getByLabel("Confirm Password")).toBeVisible();
});

test("checkout selects saved address snapshots and exposes COD only", async ({ page }) => {
  const address = {
    id: "address-1",
    label: "Office",
    contactName: "Procurement Manager",
    phone: "9999999999",
    addressLine1: "SG Highway",
    city: "Ahmedabad",
    state: "Gujarat",
    postalCode: "380051",
    country: "India",
    isDefaultBilling: true,
    isDefaultShipping: true
  };
  let placedOrder;

  await page.route("**/account/me", async (route) => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      id: "customer-1",
      fullName: "Procurement Manager",
      companyName: "Hospital Group",
      email: "buyer@example.com",
      phone: "9999999999",
      addresses: [address]
    })
  }));
  await page.route("**/cart", async (route) => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(route.request().method() === "DELETE" ? [] : [{
      id: "cart-1",
      productId: "product-1",
      productSlug: "dettol-hand-sanitizer-5l",
      productName: "Dettol Hand Sanitizer",
      variantLabel: "5 Ltr",
      quantity: 1,
      unitPrice: 100,
      gstRate: 18
    }])
  }));
  await page.route("**/orders", async (route) => {
    placedOrder = route.request().postDataJSON();
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({
        order: { id: "order-1", orderNumber: "ORD-2026-00421" },
        invoice: { id: "invoice-1", invoiceNumber: "INV-2026-00421" }
      })
    });
  });

  await page.goto("/checkout");
  await expect(page.getByText("Cash on Delivery", { exact: true })).toBeVisible();
  await expect(page.getByText(/Razorpay|Stripe/)).toHaveCount(0);
  await page.getByLabel(/use billing address for shipping/i).check();
  await page.getByRole("button", { name: /place order/i }).click();

  await expect(page).toHaveURL(/\/order-success/);
  await expect(page.getByText(/ORD-2026-00421/)).toBeVisible();
  await expect(page.getByText(/INV-2026-00421/)).toBeVisible();
  expect(placedOrder.billingAddressId).toBe(address.id);
  expect(placedOrder.shippingAddressId).toBe(address.id);
  expect(placedOrder.paymentMethod).toBe("COD");
});

test("logged-in checkout adds a saved address without leaving the order", async ({ page }) => {
  const user = {
    id: "customer-1",
    fullName: "Procurement Manager",
    companyName: "Hospital Group",
    email: "buyer@example.com",
    phone: "9999999999",
    addresses: []
  };

  await page.route("**/account/me", async (route) => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(user)
  }));
  await page.route("**/cart", async (route) => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify([])
  }));
  await page.route("**/account/addresses", async (route) => {
    const address = { id: "address-new", ...route.request().postDataJSON() };
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify(address)
    });
  });

  await page.goto("/checkout");
  await page.getByRole("button", { name: /add new address/i }).click();
  await page.locator('input[name="newAddress_addressLine1"]').fill("Warehouse Road");
  await page.locator('input[name="newAddress_city"]').fill("Ahmedabad");
  await page.locator('input[name="newAddress_state"]').fill("Gujarat");
  await page.locator('input[name="newAddress_postalCode"]').fill("380001");
  await page.getByRole("button", { name: /save and use address/i }).click();

  await expect(page.getByRole("option", { name: /Office - Ahmedabad, 380001/ })).toHaveCount(2);
  await expect(page.getByRole("button", { name: /place order/i })).toBeEnabled();
});
