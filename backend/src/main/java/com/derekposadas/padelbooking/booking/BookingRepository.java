package com.derekposadas.padelbooking.booking;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public interface BookingRepository extends JpaRepository<Booking, Long>, JpaSpecificationExecutor<Booking> {

    /** Carga pista y jugador en la misma consulta (evita el problema N+1 en el listado del admin). */
    @Override
    @EntityGraph(attributePaths = {"court", "user"})
    List<Booking> findAll(Specification<Booking> spec, Sort sort);

    boolean existsByCourtIdAndDateAndStartTimeAndStatus(Long courtId, LocalDate date, LocalTime startTime,
                                                        BookingStatus status);

    boolean existsByUserIdAndDateAndStartTimeAndStatus(Long userId, LocalDate date, LocalTime startTime,
                                                       BookingStatus status);

    List<Booking> findByDateAndStatus(LocalDate date, BookingStatus status);

    @EntityGraph(attributePaths = {"court", "user"})
    List<Booking> findByUserIdOrderByDateAscStartTimeAsc(Long userId);

    /** Reservas confirmadas de un usuario que todavía no han empezado. */
    @Query("""
            select count(b) from Booking b
            where b.user.id = :userId
              and b.status = com.derekposadas.padelbooking.booking.BookingStatus.CONFIRMED
              and (b.date > :today or (b.date = :today and b.startTime > :now))
            """)
    long countUpcomingConfirmed(@Param("userId") Long userId, @Param("today") LocalDate today,
                                @Param("now") LocalTime now);

    @EntityGraph(attributePaths = {"court"})
    List<Booking> findByDateBetween(LocalDate from, LocalDate to);

    /** Número de reservas confirmadas por usuario: filas [userId, total]. */
    @Query("""
            select b.user.id, count(b) from Booking b
            where b.status = com.derekposadas.padelbooking.booking.BookingStatus.CONFIRMED
            group by b.user.id
            """)
    List<Object[]> countConfirmedByUser();
}
