import { CartClient } from "@/components/cart-client";
import { repeatOrderProducts } from "@/lib/experience-data";

function CartPage() {
  return <CartClient recommendedProducts={repeatOrderProducts} />;
}

export {
  CartPage as default
};
