/* eslint-disable @typescript-eslint/no-explicit-any */
import PDFDocument from "pdfkit";
import { IOrder } from "../modules/order/order.interface";
import https from "https";
import http from "http";

interface PDFOptions {
  startDate?: string;
  endDate?: string;
}

// Helper to format currency - use BDT text instead of symbol for better PDF compatibility
const formatCurrency = (amount: number): string => {
  const rounded = Math.round(amount);
  // Format number with commas
  const formatted = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `BDT ${formatted}`;
};

// Helper to format date - ensure proper formatting
const formatDate = (date: Date): string => {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const year = date.getFullYear();
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  const displayHours = hours % 12 || 12;
  return `${month}/${day}/${year}, ${String(displayHours).padStart(2, "0")}:${minutes}:${seconds} ${ampm}`;
};

// Helper to format percentage
const formatPercentage = (pct?: number): string => {
  if (typeof pct !== "number") return "0%";
  return `${Math.round(pct)}%`;
};

// Helper to fetch image from URL and return as buffer
const fetchImage = (url: string): Promise<Buffer> => {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith("https") ? https : http;
    protocol.get(url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`Failed to fetch image: ${response.statusCode}`));
        return;
      }
      const chunks: Buffer[] = [];
      response.on("data", (chunk: Buffer) => chunks.push(chunk));
      response.on("end", () => resolve(Buffer.concat(chunks)));
      response.on("error", reject);
    }).on("error", reject);
  });
};

export const generateOrdersPDF = async (
  orders: IOrder[],
  options: PDFOptions = {}
): Promise<Buffer> => {
  // Pre-fetch all images in parallel before generating PDF
  const imageCache = new Map<string, Buffer>();
  const imageUrls: string[] = [];
  
  // Collect all unique image URLs
  for (const order of orders) {
    for (const item of order.items || []) {
      if (item.images && Array.isArray(item.images) && item.images.length > 0) {
        const imageUrl = item.images[0];
        if (imageUrl && typeof imageUrl === "string" && 
            (imageUrl.startsWith("http://") || imageUrl.startsWith("https://")) &&
            !imageCache.has(imageUrl)) {
          imageUrls.push(imageUrl);
        }
      }
    }
  }

  // Fetch all images in parallel
  await Promise.all(
    imageUrls.map(async (url) => {
      try {
        const buffer = await fetchImage(url);
        imageCache.set(url, buffer);
      } catch (error) {
        // Silently fail - will use placeholder
        console.error(`Failed to fetch image ${url}:`, error);
      }
    })
  );

  return new Promise((resolve, reject) => {
    try {
      // Use custom size with wider width (A4 width is 595, using 800 for more space)
      const doc = new PDFDocument({ 
        margin: 50, 
        size: [750, 842] // Width: 750pt (A4 width is 595pt), Height: 842pt (A4 height)
      });
      const buffers: Buffer[] = [];

      doc.on("data", buffers.push.bind(buffers));
      doc.on("end", () => {
        const pdfBuffer = Buffer.concat(buffers);
        resolve(pdfBuffer);
      });
      doc.on("error", reject);

        // Header
        doc.fontSize(20).font("Helvetica-Bold").text("All Orders", 50, 50);
      
        // Date range info if provided
        if (options.startDate || options.endDate) {
          doc.fontSize(10).font("Helvetica").fillColor("gray");
          let dateRangeText = "Date Range: ";
          if (options.startDate && options.endDate) {
            dateRangeText += `${options.startDate} to ${options.endDate}`;
          } else if (options.startDate) {
            dateRangeText += `From ${options.startDate}`;
          } else if (options.endDate) {
            dateRangeText += `Until ${options.endDate}`;
          }
          doc.text(dateRangeText, 50, 80);
          doc.fillColor("black");
        }

        let yPosition = options.startDate || options.endDate ? 110 : 90;

        // Generate each order - use for...of to support async/await
        for (const [index, order] of orders.entries()) {
          // Check if we need a new page
          if (yPosition > 700) {
            doc.addPage();
            yPosition = 50;
          }

          // Order Header
          const orderNumber = index + 1;
          doc.fontSize(14).font("Helvetica-Bold").fillColor("black");
          doc.text(`Order ${orderNumber} ${order.order_slug}`, 50, yPosition);
          
          // Status, Delivery, Items tags
          let tagX = 50;
          const tagY = yPosition + 20;
          const tagHeight = 15;
          const tagPadding = 5;
          const tagSpacing = 8;
          
          // Status tag
          doc.fontSize(8).font("Helvetica-Bold");
          const statusText = order.status || "N/A";
          const statusWidth = doc.widthOfString(statusText) + tagPadding * 2;
          doc.rect(tagX, tagY, statusWidth, tagHeight).fill("#4A90E2");
          doc.fillColor("white").text(statusText, tagX + tagPadding, tagY + 3);
          tagX += statusWidth + tagSpacing;
          doc.fillColor("black");

          // Coupon tag if used
          if (order.couponCode) {
            const couponText = `Coupon used: ${order.couponCode}`;
            const couponWidth = doc.widthOfString(couponText) + tagPadding * 2;
            doc.rect(tagX, tagY, couponWidth, tagHeight).fill("#E0E0E0");
            doc.fillColor("black").text(couponText, tagX + tagPadding, tagY + 3);
            tagX += couponWidth + tagSpacing;
          }

          // Delivery tag
          const deliveryText = `${order.delivery?.method || "N/A"} • ${order.delivery?.division || "N/A"}`;
          const deliveryWidth = doc.widthOfString(deliveryText) + tagPadding * 2;
          doc.rect(tagX, tagY, deliveryWidth, tagHeight).fill("#E0E0E0");
          doc.fillColor("black").text(deliveryText, tagX + tagPadding, tagY + 3);
          tagX += deliveryWidth + tagSpacing;

          // Items count tag
          const itemsText = `Items: ${order.items?.length || 0}`;
          const itemsWidth = doc.widthOfString(itemsText) + tagPadding * 2;
          doc.rect(tagX, tagY, itemsWidth, tagHeight).fill("#E0E0E0");
          doc.fillColor("black").text(itemsText, tagX + tagPadding, tagY + 3);

          // Timestamp (right aligned, on separate line below tags)
          const timestamp = formatDate(new Date(order.createdAt || new Date()));
          const timestampWidth = doc.widthOfString(timestamp);
          const pageWidth = doc.page.width - doc.page.margins.right;
          doc.fontSize(10).font("Helvetica").text(timestamp, pageWidth - timestampWidth, tagY + tagHeight + 5);

          yPosition = tagY + tagHeight + 25;

          // Customer, Totals, Delivery sections (3 columns)
          const col1X = 50;
          const col2X = 200;
          const col3X = 400;
          const sectionStartY = yPosition;

          // Customer Information
          doc.fontSize(10).font("Helvetica-Bold").text("Customer", col1X, sectionStartY);
          doc.fontSize(9).font("Helvetica");
          doc.text(order.customer.fullName || "N/A", col1X, sectionStartY + 15);
          doc.text(order.customer.email || "N/A", col1X, sectionStartY + 30);
          doc.text(order.customer.phone || "N/A", col1X, sectionStartY + 45);

          // Totals Summary - always use raw totals to avoid encoding issues
          doc.fontSize(10).font("Helvetica-Bold").text("Totals", col2X, sectionStartY);
          doc.fontSize(9).font("Helvetica");
          const totals = order.totals || {};
          let totalsY = sectionStartY + 15;
          
          // Always use raw numeric values and format with our function
          const subtotal = totals.subtotal || 0;
          const itemDiscount = totals.itemDiscountTotal || 0;
          const couponDiscount = totals.couponDiscount || 0;
          const shipping = totals.shippingTotal || 0;
          const grandTotal = totals.grandTotal || 0;
          const afterDiscount = subtotal - itemDiscount;
          const afterCoupon = afterDiscount - couponDiscount;

          doc.text(`Regular: ${formatCurrency(subtotal)}`, col2X, totalsY);
          totalsY += 12;
          doc.text(`Product discount: - ${formatCurrency(itemDiscount)}`, col2X, totalsY);
          totalsY += 12;
          doc.text(`After discount: ${formatCurrency(afterDiscount)}`, col2X, totalsY);
          totalsY += 12;
          doc.text(`Coupon: - ${formatCurrency(couponDiscount)}`, col2X, totalsY);
          totalsY += 12;
          doc.text(`After coupon: ${formatCurrency(afterCoupon)}`, col2X, totalsY);
          totalsY += 12;
          doc.text(`Shipping: ${formatCurrency(shipping)}`, col2X, totalsY);
          totalsY += 12;
          doc.font("Helvetica-Bold").text(`Grand total: ${formatCurrency(grandTotal)}`, col2X, totalsY);
          doc.font("Helvetica");

          // Delivery Information
          doc.fontSize(10).font("Helvetica-Bold").text("Delivery", col3X, sectionStartY);
          doc.fontSize(9).font("Helvetica");
          doc.text(`Method: ${order.delivery.method}`, col3X, sectionStartY + 15);
          doc.text(`Division: ${order.delivery.division || "N/A"}`, col3X, sectionStartY + 30);
          doc.text(`District: ${order.customer?.district || "N/A"}`, col3X, sectionStartY + 45);
          doc.text(`Thana: ${order.customer?.thana || "N/A"}`, col3X, sectionStartY + 60);
          doc.text(`Charge: ${formatCurrency(order.delivery.charge || 0)}`, col3X, sectionStartY + 75);

          yPosition = sectionStartY + 95;

          // Items Section - add padding top
          yPosition += 25; // Add padding before ITEMS heading
          doc.fontSize(10).font("Helvetica-Bold").text("ITEMS", 50, yPosition);
          yPosition += 20;

          // Process items sequentially to handle async image loading
          for (const item of order.items) {
            // Check if we need a new page
            if (yPosition > 650) {
              doc.addPage();
              yPosition = 50;
            }

            // Item card background
            const itemCardY = yPosition;
            const cardWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
            doc.rect(50, itemCardY, cardWidth, 130).stroke("#E0E0E0"); // Increased height for better spacing

            // Product image - use pre-fetched image from cache
            const imageX = 60;
            const imageY = itemCardY + 10;
            const imageSize = 60;
            
            let imageLoaded = false;
            if (item.images && Array.isArray(item.images) && item.images.length > 0) {
              const imageUrl = item.images[0];
              if (imageUrl && typeof imageUrl === "string") {
                const imageBuffer = imageCache.get(imageUrl);
                if (imageBuffer) {
                  // Use cached image buffer
                  doc.image(imageBuffer, imageX, imageY, { width: imageSize, height: imageSize, fit: [imageSize, imageSize] });
                  imageLoaded = true;
                }
              }
            }
            
            if (!imageLoaded) {
              // Use placeholder if no image or image failed to load
              doc.rect(imageX, imageY, imageSize, imageSize).fill("#F0F0F0").stroke("#CCCCCC");
              doc.fontSize(8).fillColor("gray").text("Image", imageX + 15, imageY + 25);
              doc.fillColor("black");
            }

            // Product details (left column) - with fixed width
            const detailX = 130;
            const detailWidth = 170; // Slightly wider to reduce wrapping
            let detailY = itemCardY + 10;
            const detailCommonOptions = { width: detailWidth, lineGap: 2 };

            const advanceDetailY = (text: string, options = detailCommonOptions) => {
              const height = doc.heightOfString(text, options);
              doc.text(text, detailX, detailY, options);
              detailY += height + 4;
            };

            doc.fontSize(10).font("Helvetica-Bold");
            advanceDetailY(item.productName || "N/A");

            doc.fontSize(8).font("Helvetica").fillColor("gray");
            advanceDetailY(`SKU: ${item.sku || "N/A"}`);
            advanceDetailY(`Slug: ${item.productSlug || "N/A"}`);

            // Attributes (Color, Storage, etc.)
            if (item.attributes && item.attributes.length > 0) {
              const attrText = item.attributes
                .map((attr: any) => `${attr.attributeName || ""}: ${attr.attributeLabel || ""}`)
                .filter((text: string) => text.trim() !== ":")
                .join(", ");
              if (attrText) {
                advanceDetailY(attrText);
              }
            }
            doc.fillColor("black");

            // Pricing details (middle column) - with fixed width to prevent overlap
            const pricingX = 285; // Adjusted position with more space from product details
            const pricingWidth = 125; // Fixed width for this column
            let pricingY = itemCardY + 10;

            doc.fontSize(8).font("Helvetica");
            doc.text(`Qty: ${item.quantity}`, pricingX, pricingY, { width: pricingWidth });
            pricingY += 17; // Increased spacing
            doc.text(`Product price: ${formatCurrency(item.unitPriceOriginal || 0)}`, pricingX, pricingY, { width: pricingWidth });
            pricingY += 17; // Increased spacing
            doc.text(`Discount: ${formatPercentage(item.unitDiscountPct)}`, pricingX, pricingY, { width: pricingWidth });
            pricingY += 17; // Increased spacing
            doc.text(`After discount unit: ${formatCurrency(item.unitPriceFinal || 0)}`, pricingX, pricingY, { width: pricingWidth });
            pricingY += 17; // Increased spacing
            doc.text(`Qty x unit = total: ${item.quantity} × ${formatCurrency(item.unitPriceFinal || 0)} = ${formatCurrency(item.lineTotal || 0)}`, pricingX, pricingY, { width: pricingWidth });

            // Regular/Discount breakdown (right column) - use two-column layout with more space
            const breakdownX = 420; // More space from pricing column (285 + 125 = 410, so 420 gives 10pt gap)
            const breakdownLabelWidth = 75;
            const breakdownValueWidth = 65;
            let breakdownY = itemCardY + 10;

            // Regular
            doc.text("Regular:", breakdownX, breakdownY, { width: breakdownLabelWidth });
            doc.text(formatCurrency(item.lineSubtotal || 0), breakdownX + breakdownLabelWidth, breakdownY, { 
              width: breakdownValueWidth,
              align: "right"
            });
            breakdownY += 17; // Match pricing section spacing

            // Product discount
            doc.text("Product discount:", breakdownX, breakdownY, { width: breakdownLabelWidth });
            doc.text(`- ${formatCurrency(item.lineDiscount || 0)}`, breakdownX + breakdownLabelWidth, breakdownY, { 
              width: breakdownValueWidth,
              align: "right"
            });
            breakdownY += 17; // Match pricing section spacing

            // After discount (bold)
            doc.font("Helvetica-Bold");
            doc.text("After discount:", breakdownX, breakdownY, { width: breakdownLabelWidth });
            doc.text(formatCurrency(item.lineTotal || 0), breakdownX + breakdownLabelWidth, breakdownY, { 
              width: breakdownValueWidth,
              align: "right"
            });
            doc.font("Helvetica");

            yPosition += 140; // Increased to match card height
          }

          // Separator line between orders
          yPosition += 10;
          const separatorEndX = doc.page.width - doc.page.margins.right;
          doc.moveTo(50, yPosition).lineTo(separatorEndX, yPosition).stroke("#E0E0E0");
          yPosition += 20;
        }

        // Footer - Add page numbers
        try {
          const pageRange = doc.bufferedPageRange();
          if (pageRange && pageRange.count > 0) {
            const startPage = pageRange.start || 0;
            const pageCount = pageRange.count;
            
            for (let i = 0; i < pageCount; i++) {
              const pageIndex = startPage + i;
              if (pageIndex >= 0) {
                doc.switchToPage(pageIndex);
                doc.fontSize(8).fillColor("gray").text(
                  `Page ${i + 1} of ${pageCount}`,
                  50,
                  doc.page.height - 30,
                  { align: "center" }
                );
              }
            }
          }
        } catch (footerError) {
          // Silently fail if footer can't be added - PDF will still be generated
          console.error("Error adding footer:", footerError);
        }

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

