using System;

namespace SonomotionDesktop
{
    internal static class LicensePolicy
    {
        internal static bool CanRun(bool active, bool trial)
        {
            return active && !trial;
        }

        internal static bool OwnsProduct(bool active, string sku, string product)
        {
            if (!active || String.IsNullOrEmpty(sku) || String.IsNullOrEmpty(product)) return false;
            int suffix = product.Length + 1;
            return sku.Length > suffix && sku.StartsWith(product + "/", StringComparison.OrdinalIgnoreCase)
                && sku.IndexOf('/', suffix) < 0 && !String.IsNullOrWhiteSpace(sku.Substring(suffix));
        }
    }
}
