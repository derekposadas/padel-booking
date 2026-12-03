package com.derekposadas.padelbooking.court;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "courts")
public class Court {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 60, unique = true)
    private String name;

    @Column(length = 500)
    private String description;

    @Column(nullable = false)
    private boolean indoor;

    @Column(nullable = false, precision = 8, scale = 2)
    private BigDecimal price;

    @Column(name = "peak_price", nullable = false, precision = 8, scale = 2)
    private BigDecimal peakPrice;

    @Column(nullable = false)
    private boolean active;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected Court() {
        // Requerido por JPA
    }

    public Court(String name, String description, boolean indoor, BigDecimal price, BigDecimal peakPrice,
                 boolean active, Instant createdAt) {
        this.name = name;
        this.description = description;
        this.indoor = indoor;
        this.price = price;
        this.peakPrice = peakPrice;
        this.active = active;
        this.createdAt = createdAt;
    }

    public void update(String name, String description, boolean indoor, BigDecimal price, BigDecimal peakPrice,
                       boolean active) {
        this.name = name;
        this.description = description;
        this.indoor = indoor;
        this.price = price;
        this.peakPrice = peakPrice;
        this.active = active;
    }

    public void deactivate() {
        this.active = false;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }

    public boolean isIndoor() {
        return indoor;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public BigDecimal getPeakPrice() {
        return peakPrice;
    }

    public boolean isActive() {
        return active;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
