package com.derekposadas.padelbooking.shop;

import com.derekposadas.padelbooking.common.ApiException;
import com.derekposadas.padelbooking.security.AuthUser;
import com.derekposadas.padelbooking.shop.ShopDtos.CreateOrderRequest;
import com.derekposadas.padelbooking.shop.ShopDtos.OrderLineRequest;
import com.derekposadas.padelbooking.shop.ShopDtos.OrderResponse;
import com.derekposadas.padelbooking.shop.ShopDtos.ProductResponse;
import com.derekposadas.padelbooking.user.User;
import com.derekposadas.padelbooking.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@Transactional
public class ShopService {

    /** Máximo de unidades de un mismo producto por pedido (también si llega en varias líneas). */
    static final int MAX_UNITS_PER_PRODUCT = 10;

    private final ProductRepository productRepository;
    private final ShopOrderRepository orderRepository;
    private final UserRepository userRepository;
    private final Clock clock;

    public ShopService(ProductRepository productRepository, ShopOrderRepository orderRepository,
                       UserRepository userRepository, Clock clock) {
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.clock = clock;
    }

    /** Primero las palas (de más cara a más barata), luego pelotas, paleteros y accesorios. */
    private static final Comparator<Product> CATALOG_ORDER = Comparator
            .comparing((Product p) -> p.getCategory().ordinal())
            .thenComparing(Product::getPrice, Comparator.reverseOrder())
            .thenComparing(Product::getId);

    @Transactional(readOnly = true)
    public List<ProductResponse> catalog() {
        return productRepository.findByActiveTrueOrderByIdAsc().stream()
                .sorted(CATALOG_ORDER)
                .map(ProductResponse::from)
                .toList();
    }

    public OrderResponse buy(AuthUser authUser, CreateOrderRequest request) {
        User user = userRepository.findById(authUser.id())
                .orElseThrow(() -> ApiException.unauthorized("El usuario del token ya no existe"));

        // Las líneas repetidas del mismo producto se juntan (manteniendo el orden del carrito)
        Map<Long, Integer> quantities = new LinkedHashMap<>();
        for (OrderLineRequest line : request.items()) {
            quantities.merge(line.productId(), line.quantity(), Integer::sum);
        }
        quantities.forEach((id, quantity) -> {
            if (quantity > MAX_UNITS_PER_PRODUCT) {
                throw ApiException.businessRule("Como máximo " + MAX_UNITS_PER_PRODUCT + " unidades de cada producto");
            }
        });

        Map<Long, Product> products = productRepository.findAllByIdForUpdate(quantities.keySet()).stream()
                .collect(Collectors.toMap(Product::getId, Function.identity()));

        // Primero se comprueba todo el carrito y solo después se toca el stock: si falta algo,
        // no se vende nada
        quantities.forEach((id, quantity) -> {
            Product product = products.get(id);
            if (product == null || !product.isActive()) {
                throw ApiException.notFound("No existe el producto " + id);
            }
            product.ensureAvailable(quantity);
        });

        ShopOrder order = new ShopOrder(user, clock.instant());
        quantities.forEach((id, quantity) -> {
            Product product = products.get(id);
            product.takeStock(quantity);
            order.add(product, quantity);
        });
        return OrderResponse.from(orderRepository.saveAndFlush(order));
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> findMine(AuthUser authUser) {
        return orderRepository.findByUserIdOrderByCreatedAtDescIdDesc(authUser.id()).stream()
                .map(OrderResponse::from)
                .toList();
    }
}
