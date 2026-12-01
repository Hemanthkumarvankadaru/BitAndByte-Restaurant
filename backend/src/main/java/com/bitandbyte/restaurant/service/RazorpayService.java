package com.bitandbyte.restaurant.service;

import com.bitandbyte.restaurant.config.RazorpayProperties;
import com.bitandbyte.restaurant.exception.ApiException;
import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import com.razorpay.Utils;
import java.math.BigDecimal;
import org.json.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

// Wrapper around Razorpay Java SDK. Handles rupees-to-paise conversion
// and signature verification. If keys are missing, COD still works fine.
@Service
public class RazorpayService {

    private static final Logger log = LoggerFactory.getLogger(RazorpayService.class);
    private static final String CURRENCY = "INR";

    private final RazorpayProperties properties;
    private final RazorpayClient client;

    public RazorpayService(RazorpayProperties properties) {
        this.properties = properties;
        if (properties.isConfigured()) {
            try {
                this.client = new RazorpayClient(properties.keyId(), properties.keySecret());
                log.info("Razorpay client initialised (key {})", mask(properties.keyId()));
            } catch (RazorpayException e) {
                throw new IllegalStateException("Failed to create RazorpayClient", e);
            }
        } else {
            this.client = null;
            log.warn("Razorpay keys are not configured. Online payments will fail. "
                    + "Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in the environment or backend/.env.");
        }
    }

    // Checks if valid Razorpay API keys are present
    public boolean isConfigured() {
        return client != null;
    }

    // Public key ID needed by the frontend checkout popup
    public String keyId() {
        requireConfigured();
        return properties.keyId();
    }

    // Creates an order in Razorpay (converts rupees to paise: 1 INR = 100 paise)
    public String createOrder(BigDecimal amountInRupees, String receipt) {
        requireConfigured();
        long amountInPaise = amountInRupees.movePointRight(2).longValueExact();
        try {
            JSONObject request = new JSONObject();
            request.put("amount", amountInPaise);
            request.put("currency", CURRENCY);
            request.put("receipt", receipt);
            Order order = client.orders.create(request);
            String orderId = order.get("id");
            log.debug("Razorpay order created: {} for {} paise (receipt {})", orderId, amountInPaise, receipt);
            return orderId;
        } catch (RazorpayException e) {
            log.error("Razorpay order creation failed for receipt {}: {}", receipt, e.getMessage());
            throw ApiException.badRequest("RAZORPAY_ORDER_FAILED",
                    "Could not create a payment order. Please try again.");
        }
    }

    // Validates the checkout response signature with HMAC SHA256
    public boolean verifyPaymentSignature(String razorpayOrderId, String razorpayPaymentId,
                                          String razorpaySignature) {
        requireConfigured();
        try {
            JSONObject options = new JSONObject();
            options.put("razorpay_order_id", razorpayOrderId);
            options.put("razorpay_payment_id", razorpayPaymentId);
            options.put("razorpay_signature", razorpaySignature);
            return Utils.verifyPaymentSignature(options, properties.keySecret());
        } catch (RazorpayException e) {
            log.warn("Payment signature verification failed: {}", e.getMessage());
            return false;
        }
    }

    // Validates incoming webhook signature using the webhook secret
    public boolean verifyWebhookSignature(String rawBody, String signature) {
        if (properties.webhookSecret() == null || properties.webhookSecret().isBlank()) {
            log.warn("Webhook secret is not configured. Rejecting webhook.");
            return false;
        }
        try {
            return Utils.verifyWebhookSignature(rawBody, signature, properties.webhookSecret());
        } catch (RazorpayException e) {
            log.warn("Webhook signature verification failed: {}", e.getMessage());
            return false;
        }
    }

    private void requireConfigured() {
        if (client == null) {
            throw ApiException.badRequest("RAZORPAY_NOT_CONFIGURED",
                    "Online payments are not available. Please choose Cash on Delivery.");
        }
    }

    private static String mask(String key) {
        return key.length() > 8 ? key.substring(0, 8) + "..." : "***";
    }
}
