package com.derekposadas.padelbooking.shop;

import com.derekposadas.padelbooking.IntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Tienda del club con el catálogo de las migraciones V6 y V7. El catálogo sale ordenado: primero
 * las palas (de más cara a más barata), luego pelotas, paleteros y accesorios.
 * Ids usados: 4 = "Bote de 3 pelotas" (6,50 €, 60 uds.), 9 = "Adidas Metalbone 3.3" (299,95 €,
 * 4 uds.), 12 = "Nox ML10 Pro Cup" (159,95 €, 10 uds.) y 1 = una pala genérica que ya no se vende.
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
                .andExpect(jsonPath("$", hasSize(10)))
                .andExpect(jsonPath("$[0].name").value("Adidas Metalbone 3.3"))
                .andExpect(jsonPath("$[0].brand").value("Adidas"))
                .andExpect(jsonPath("$[0].category").value("PALA"))
                .andExpect(jsonPath("$[0].model").value("PADDLE"))
                .andExpect(jsonPath("$[0].variant").value("DIAMOND"))
                .andExpect(jsonPath("$[0].accent").value("#e5302d"))
                .andExpect(jsonPath("$[0].price").value(299.95))
                .andExpect(jsonPath("$[5].name").value("Babolat Contact"))
                .andExpect(jsonPath("$[6].category").value("PELOTAS"))
                .andExpect(jsonPath("$[9].category").value("ACCESORIO"));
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
                {"items":[{"productId":12,"quantity":1},{"productId":4,"quantity":2},{"productId":4,"quantity":1}]}
                """)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.total").value(179.45))
                .andExpect(jsonPath("$.items", hasSize(2)))
                .andExpect(jsonPath("$.items[0].productName").value("Nox ML10 Pro Cup"))
                .andExpect(jsonPath("$.items[1].quantity").value(3))
                .andExpect(jsonPath("$.items[1].subtotal").value(19.50));

        getWithToken("/api/shop/products", null)
                .andExpect(jsonPath("$[4].name").value("Nox ML10 Pro Cup"))
                .andExpect(jsonPath("$[4].stock").value(9))
                .andExpect(jsonPath("$[6].stock").value(57));

        getWithToken("/api/shop/orders/me", player)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].total").value(179.45));

        String other = registerPlayer("otro@test.com");
        getWithToken("/api/shop/orders/me", other).andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    @DisplayName("No se puede comprar más de lo que queda en stock, y entonces no se vende nada")
    void cannotBuyMoreThanStock() throws Exception {
        // La Adidas Metalbone 3.3 (id 9) tiene 4 unidades
        postJson("/api/shop/orders", player, """
                {"items":[{"productId":4,"quantity":1},{"productId":9,"quantity":5}]}
                """)
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.detail").value("Solo quedan 4 unidades de «Adidas Metalbone 3.3»"));

        getWithToken("/api/shop/products", null)
                .andExpect(jsonPath("$[0].stock").value(4))
                .andExpect(jsonPath("$[6].stock").value(60));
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
        // Las palas genéricas antiguas ya no se venden
        postJson("/api/shop/orders", player, """
                {"items":[{"productId":1,"quantity":1}]}
                """).andExpect(status().isNotFound());
    }
}
