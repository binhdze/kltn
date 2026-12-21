package com.vintravel.modules.catalog;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class HotelRoomController {
    private final RoomCalendarService calendar;

    @GetMapping("/services/hotel-offers")
    public List<RoomCalendarService.Offer> offers(@RequestParam List<String> ids,
            @RequestParam @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) java.time.LocalDate from,
            @RequestParam @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) java.time.LocalDate to,
            @RequestParam(defaultValue = "1") int quantity, @RequestParam(defaultValue = "1") int guests) {
        return calendar.offers(ids, from, to, quantity, guests);
    }

    @GetMapping("/partner/rooms/{roomId}/calendar")
    public List<RoomCalendarService.Night> partnerCalendar(@PathVariable long roomId,
            @RequestParam @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) java.time.LocalDate from,
            @RequestParam @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) java.time.LocalDate to) {
        return calendar.partnerCalendar(roomId, from, to);
    }

    @PutMapping("/partner/rooms/{roomId}/calendar")
    public List<RoomCalendarService.Night> updateCalendar(@PathVariable long roomId,
            @RequestBody RoomCalendarService.Update body) {
        return calendar.update(roomId, body);
    }

    private final HotelRoomService service;
    private final ServiceRepository serviceRepo;

    @GetMapping("/services/{publicId}/rooms")
    public List<HotelRoom> publicRooms(@PathVariable String publicId) {
        return service.listByServicePublic(publicId);
    }

    @GetMapping("/partner/services/{serviceId}/rooms")
    public List<HotelRoom> partnerList(@PathVariable String serviceId) {
        return service.listByPartnerService(serviceId);
    }

    @PostMapping("/partner/services/{serviceId}/rooms")
    public HotelRoom partnerCreate(@PathVariable String serviceId, @RequestBody HotelRoom room) {
        return service.create(serviceId, room);
    }

    @PutMapping("/partner/rooms/{roomId}")
    public HotelRoom partnerUpdate(@PathVariable Long roomId, @RequestBody HotelRoom body) {
        return service.update(roomId, body);
    }

    @DeleteMapping("/partner/rooms/{roomId}")
    public Map<String, Boolean> partnerDelete(@PathVariable Long roomId) {
        service.delete(roomId);
        return Map.of("success", true);
    }
}
