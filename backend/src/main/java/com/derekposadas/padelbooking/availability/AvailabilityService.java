package com.derekposadas.padelbooking.availability;

import com.derekposadas.padelbooking.availability.AvailabilityDtos.CourtAvailabilityResponse;
import com.derekposadas.padelbooking.availability.AvailabilityDtos.DayAvailabilityResponse;
import com.derekposadas.padelbooking.availability.AvailabilityDtos.SlotResponse;
import com.derekposadas.padelbooking.booking.Booking;
import com.derekposadas.padelbooking.booking.BookingRepository;
import com.derekposadas.padelbooking.booking.BookingStatus;
import com.derekposadas.padelbooking.club.ClubSchedule;
import com.derekposadas.padelbooking.config.BookingProperties;
import com.derekposadas.padelbooking.court.Court;
import com.derekposadas.padelbooking.court.CourtDtos.CourtResponse;
import com.derekposadas.padelbooking.court.CourtRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class AvailabilityService {

    private final CourtRepository courtRepository;
    private final BookingRepository bookingRepository;
    private final ClubSchedule schedule;
    private final BookingProperties bookingProperties;

    public AvailabilityService(CourtRepository courtRepository, BookingRepository bookingRepository,
                               ClubSchedule schedule, BookingProperties bookingProperties) {
        this.courtRepository = courtRepository;
        this.bookingRepository = bookingRepository;
        this.schedule = schedule;
        this.bookingProperties = bookingProperties;
    }

    @Transactional(readOnly = true)
    public DayAvailabilityResponse forDate(LocalDate date) {
        Set<SlotKey> booked = new HashSet<>();
        for (Booking booking : bookingRepository.findByDateAndStatus(date, BookingStatus.CONFIRMED)) {
            booked.add(new SlotKey(booking.getCourt().getId(), booking.getStartTime()));
        }

        boolean dateBookable = isWithinBookingWindow(date);
        List<CourtAvailabilityResponse> courts = courtRepository.findByActiveTrueOrderByNameAsc().stream()
                .map(court -> new CourtAvailabilityResponse(CourtResponse.from(court),
                        slotsFor(court, date, booked, dateBookable)))
                .toList();
        return new DayAvailabilityResponse(date, dateBookable, courts);
    }

    private List<SlotResponse> slotsFor(Court court, LocalDate date, Set<SlotKey> booked, boolean dateBookable) {
        return schedule.slotStarts().stream().map(start -> {
            boolean isBooked = booked.contains(new SlotKey(court.getId(), start));
            boolean available = dateBookable && !isBooked && !schedule.hasStarted(date, start);
            return new SlotResponse(start, schedule.endOf(start), schedule.priceFor(court, date, start),
                    schedule.isPeak(date, start), isBooked, available);
        }).toList();
    }

    private boolean isWithinBookingWindow(LocalDate date) {
        LocalDate today = schedule.today();
        return !date.isBefore(today) && !date.isAfter(today.plusDays(bookingProperties.maxDaysAhead()));
    }

    private record SlotKey(Long courtId, LocalTime start) {
    }
}
