import { CheckoutClient } from "@/components/checkout-client";
import { checkoutSteps, shippingOptions } from "@/lib/experience-data";

function CheckoutPage() {
  return (
    <CheckoutClient
      checkoutSteps={checkoutSteps}
      shippingOptions={shippingOptions}
    />
  );
}

export {
  CheckoutPage as default
};
