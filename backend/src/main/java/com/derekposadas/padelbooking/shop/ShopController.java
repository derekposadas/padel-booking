package com.derekposadas.padelbooking.shop;

import com.derekposadas.padelbooking.security.AuthUser;
import com.derekposadas.padelbooking.shop.ShopDtos.CreateOrderRequest;
import com.derekposadas.padelbooking.shop.ShopDtos.OrderResponse;
import com.derekposadas.padelbooking.shop.ShopDtos.ProductResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/shop")
@Tag(name = "Tienda")
public class ShopController {

    private final ShopService shopService;

    public ShopController(ShopService shopService) {
        this.shopService = shopService;
    }

    @GetMapping("/products")
    @Operation(summary = "Catálogo de la tienda", description = "Público: palas y accesorios a la venta, con su stock")
    public List<ProductResponse> products() {
        return shopService.catalog();
    }

    @PostMapping("/orders")
    @ResponseStatus(HttpStatus.CREATED)
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Comprar", description = "Descuenta el stock; el pedido se paga y se recoge en recepción")
    public OrderResponse buy(@AuthenticationPrincipal AuthUser user, @Valid @RequestBody CreateOrderRequest request) {
        return shopService.buy(user, request);
    }

    @GetMapping("/orders/me")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Mis compras")
    public List<OrderResponse> mine(@AuthenticationPrincipal AuthUser user) {
        return shopService.findMine(user);
    }
}
