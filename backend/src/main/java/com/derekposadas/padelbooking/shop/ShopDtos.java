package com.derekposadas.padelbooking.shop;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class ShopDtos {

    private ShopDtos() {
    }

    public record ProductResponse(Long id, String name, String brand, ProductCategory category, String description,
                                  BigDecimal price, int stock, ProductModel model, String color, String accent,
                                  String variant) {

        public static ProductResponse from(Product product) {
            return new ProductResponse(product.getId(), product.getName(), product.getBrand(), product.getCategory(),
                    product.getDescription(), product.getPrice(), product.getStock(), product.getModel(),
                    product.getColor(), product.getAccent(), product.getVariant());
        }
    }

    public record OrderLineRequest(
            @NotNull(message = "Falta el producto")
            Long productId,

            @NotNull(message = "Falta la cantidad")
            @Min(value = 1, message = "La cantidad mínima es 1")
            @Max(value = 10, message = "Como máximo 10 unidades de cada producto")
            Integer quantity
    ) {
    }

    public record CreateOrderRequest(
            @NotEmpty(message = "El carrito está vacío")
            @Size(max = 20, message = "Demasiados productos en un mismo pedido")
            List<@Valid OrderLineRequest> items
    ) {
    }

    public record OrderLineResponse(Long productId, String productName, int quantity, BigDecimal unitPrice,
                                    BigDecimal subtotal) {

        static OrderLineResponse from(ShopOrderItem item) {
            return new OrderLineResponse(item.getProduct().getId(), item.getProduct().getName(), item.getQuantity(),
                    item.getUnitPrice(), item.getSubtotal());
        }
    }

    public record OrderResponse(Long id, BigDecimal total, Instant createdAt, List<OrderLineResponse> items) {

        public static OrderResponse from(ShopOrder order) {
            return new OrderResponse(order.getId(), order.getTotal(), order.getCreatedAt(),
                    order.getItems().stream().map(OrderLineResponse::from).toList());
        }
    }
}
