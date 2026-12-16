package com.derekposadas.padelbooking.shop;

import com.derekposadas.padelbooking.common.ApiException;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "products")
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 80, unique = true)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ProductCategory category;

    @Column(length = 500)
    private String description;

    @Column(nullable = false, precision = 8, scale = 2)
    private BigDecimal price;

    @Column(nullable = false)
    private int stock;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ProductModel model;

    @Column(nullable = false, length = 7)
    private String color;

    @Column(length = 20)
    private String variant;

    @Column(length = 40)
    private String brand;

    /** Color secundario del diseño (la web lo usa para dibujar la pala, el paletero…). */
    @Column(length = 7)
    private String accent;

    @Column(nullable = false)
    private boolean active;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected Product() {
        // Requerido por JPA
    }

    /** Comprueba que quedan unidades suficientes (sin tocar el stock). */
    public void ensureAvailable(int quantity) {
        if (quantity > stock) {
            throw ApiException.businessRule(stock == 0
                    ? "«" + name + "» está agotado"
                    : "Solo quedan " + stock + " unidades de «" + name + "»");
        }
    }

    /** Descuenta unidades vendidas; nunca deja el stock en negativo. */
    public void takeStock(int quantity) {
        ensureAvailable(quantity);
        stock -= quantity;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public ProductCategory getCategory() {
        return category;
    }

    public String getDescription() {
        return description;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public int getStock() {
        return stock;
    }

    public ProductModel getModel() {
        return model;
    }

    public String getColor() {
        return color;
    }

    public String getVariant() {
        return variant;
    }

    public String getBrand() {
        return brand;
    }

    public String getAccent() {
        return accent;
    }

    public boolean isActive() {
        return active;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
