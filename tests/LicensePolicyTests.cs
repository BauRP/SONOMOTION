namespace SonomotionDesktop
{
    public static class LicensePolicyTests
    {
        public static void Verify()
        {
            const string product = "EXAMPLE12345";
            if (!LicensePolicy.CanRun(true, false) || LicensePolicy.CanRun(false, false)
                || LicensePolicy.CanRun(true, true) || LicensePolicy.CanRun(false, true))
                throw new System.Exception("Base license error");
            if (!LicensePolicy.OwnsProduct(true, product + "/0010", product)
                || !LicensePolicy.OwnsProduct(true, "example12345/0010", product)
                || LicensePolicy.OwnsProduct(false, product + "/0010", product))
                throw new System.Exception("License state error");
            foreach (var invalid in new[] { null, "", product, product + "/", product + "/ ",
                                          product + "/0010/other", product + "1/0010", "OTHER/0010" })
            {
                if (LicensePolicy.OwnsProduct(true, invalid, product))
                    throw new System.Exception("Invalid product granted");
            }
        }
    }
}
