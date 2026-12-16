package com.derekposadas.padelbooking.shop;

import com.derekposadas.padelbooking.IntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Tienda del club con el catálogo de la migración V6: el producto 1 es la "Pala Control Pro"
 * (119,90 €, 12 unidades) y el 4, el "Bote de 3 pelotas" (6,50 €, 60 unidades).
 */
class ShopIntegrationTest extends IntegrationTest {

    private String player;

    @BeforeEach
    void setUp() throws Exception {
        player = registerPlayer("comprador@test.com");
    }

    @Test
    @DisplayName("El catálogo es público e incluye el modelo 3D de cada producto")
    void catalogIsPublic() throws Exception {
        getWithToken("/api/shop/products", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(7)))
                .andExpect(jsonPath("$[0].name").value("Pala Control Pro"))
                .andExpect(jsonPath("$[0].category").value("PALA"))
                .andExpect(jsonPath("$[0].model").value("PADDLE"))
                .andExpect(jsonPath("$[0].variant").value("ROUND"))
                .andExpect(jsonPath("$[0].price").value(119.90))
                .andExpect(jsonPath("$[0].stock").value(12));
    }

    @Test
    @DisplayName("Comprar necesita sesión iniciada")
    void buyingRequiresLogin() throws Exception {
        postJson("/api/shop/orders", null, """
                {"items":[{"productId":1,"quantity":1}]}
                """).andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Una compra guarda el precio, calcula el total y descuenta el stock")
    void buyDiscountsStock() throws Exception {
        // Dos líneas del mismo producto se juntan en una
        postJson("/api/shop/orders", player, """
                {"items":[{"productId":1,"quantity":1},{"productId":4,"quantity":2},{"productId":4,"quantity":1}]}
                """)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.total").value(139.40))
                .andExpect(jsonPath("$.items", hasSize(2)))
                .andExpect(jsonPath("$.items[0].productName").value("Pala Control Pro"))
                .andExpect(jsonPath("$.items[1].quantity").value(3))
                .andExpect(jsonPath("$.items[1].subtotal").value(19.50));

        getWithToken("/api/shop/products", null)
                .andExpect(jsonPath("$[0].stock").value(11))
                .andExpect(jsonPath("$[3].stock").value(57));

        getWithToken("/api/shop/orders/me", player)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].total").value(139.40));

        String other = registerPlayer("otro@test.com");
        getWithToken("/api/shop/orders/me", other).andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    @DisplayName("No se puede comprar más de lo que queda en stock, y entonces no se vende nada")
    void cannotBuyMoreThanStock() throws Exception {
        // La Pala Potencia X (id 3) tiene 5 unidades
        postJson("/api/shop/orders", player, """
                {"items":[{"productId":4,"quantity":1},{"productId":3,"quantity":6}]}
                """)
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.detail").value("Solo quedan 5 unidades de «Pala Potencia X»"));

        getWithToken("/api/shop/products", null)
                .andExpect(jsonPath("$[2].stock").value(5))
                .andExpect(jsonPath("$[3].stock").value(60));
    }

    @Test
    @DisplayName("Valida el carrito: vacío, cantidades y productos que no existen")
    void validatesCart() throws Exception {
        postJson("/api/shop/orders", player, """
                {"items":[]}
                """).andExpect(status().isBadRequest());
        postJson("/api/shop/orders", player, """
                {"items":[{"productId":1,"quantity":0}]}
                """).andExpect(status().isBadRequest());
        postJson("/api/shop/orders", player, """
                {"items":[{"productId":4,"quantity":6},{"productId":4,"quantity":6}]}
                """).andExpect(status().isUnprocessableContent());
        postJson("/api/shop/orders", player, """
                {"items":[{"productId":999,"quantity":1}]}
                """).andExpect(status().isNotFound());
    }
}
