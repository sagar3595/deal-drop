import FirecrawlApp from "@mendable/firecrawl-js";

const firecrawl = new FirecrawlApp({
  apiKey: process.env.FIRECRAWL_API_KEY,
});

export async function scrapeProduct(url) {
  try {
    // Verify API key exists
    if (!process.env.FIRECRAWL_API_KEY) {
      throw new Error("FIRECRAWL_API_KEY is not set in environment variables");
    }

    console.log("Starting Firecrawl scrape for:", url);

    // CORRECTED: Use the proper v4.10.0 format structure
    const result = await firecrawl.scrape(url, {
      formats: [
        {
          type: "json",
          schema: {
            type: "object",
            properties: {
              productName: { 
                type: "string",
                description: "The name or title of the product"
              },
              currentPrice: { 
                type: "number",
                description: "The current price as a numeric value (without currency symbols)"
              },
              currencyCode: { 
                type: "string",
                description: "The currency code like USD, EUR, GBP, INR, etc."
              },
              productImageUrl: { 
                type: "string",
                description: "The main product image URL"
              },
            },
            required: ["productName", "currentPrice"],
          },
          prompt: "Extract the product name, current price (as a number without currency symbols), currency code, and the main product image URL from this e-commerce page."
        }
      ]
    });

    console.log("Firecrawl raw result:", JSON.stringify(result, null, 2));

    // In v4.10.0, JSON extracted data is in result.json
    const extractedData = result.json;

    console.log("Extracted data:", extractedData);

    if (!extractedData) {
      throw new Error("No data returned from Firecrawl");
    }

    // Validate required fields
    if (!extractedData.productName || !extractedData.currentPrice) {
      console.error("Missing required fields. Got:", extractedData);
      throw new Error("Could not extract required product information (name and price)");
    }

    // Ensure currentPrice is a number
    const currentPrice = typeof extractedData.currentPrice === 'string' 
      ? parseFloat(extractedData.currentPrice.replace(/[^0-9.-]/g, ''))
      : extractedData.currentPrice;

    return {
      productName: extractedData.productName,
      currentPrice: currentPrice,
      currencyCode: extractedData.currencyCode || "USD",
      productImageUrl: extractedData.productImageUrl || null,
    };
  } catch (error) {
    console.error("Firecrawl scrape error:", error);
    
    // Provide more helpful error messages
    if (error.message?.includes("API key")) {
      throw new Error("Firecrawl API key is missing or invalid. Please check your environment variables.");
    }
    
    if (error.message?.includes("401") || error.message?.includes("authentication")) {
      throw new Error("Firecrawl authentication failed. Please verify your API key.");
    }

    if (error.message?.includes("rate limit")) {
      throw new Error("Firecrawl rate limit exceeded. Please try again later.");
    }
    
    throw new Error(`Failed to scrape product: ${error.message}`);
  }
}