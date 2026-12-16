package com.derekposadas.padelbooking.shop;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ShopOrderRepository extends JpaRepository<ShopOrder, Long> {

    @EntityGraph(attributePaths = {"items", "items.product"})
    List<ShopOrder> findByUserIdOrderByCreatedAtDescIdDesc(Long userId);
}
