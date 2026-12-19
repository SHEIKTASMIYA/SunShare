
package com.sample.sunshare.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import com.sample.sunshare.model.Notification;
import com.sample.sunshare.security.AuthContextHolder;
import com.sample.sunshare.service.NotificationService;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    @Autowired
    private NotificationService notificationService;

    @GetMapping
    public List<Notification> getAllNotifications() {
        return notificationService.getAllNotifications();
    }

    @GetMapping("/{id}")
    public Notification getNotificationById(@PathVariable long id) {
        return notificationService.getNotificationById(id);
    }

    @GetMapping("/user/{userId}")
    public List<Notification> getNotificationsByUser(@PathVariable long userId) {
        AuthContextHolder.requireSelfOrCoordinator(userId);
        return notificationService.getNotificationsByUser(userId);
    }

    @PostMapping
    public String addNotification(@RequestBody Notification notification) {
        return notificationService.addNotification(notification);
    }

    @PutMapping("/{id}/status")
    public String updateNotificationStatus(
            @PathVariable long id,
            @RequestParam String status) {
        Notification existing = notificationService.getNotificationById(id);
        if (existing != null) {
            AuthContextHolder.requireSelfOrCoordinator(existing.getUserId());
        }
        return notificationService.updateNotificationStatus(id, status);
    }

    @DeleteMapping("/{id}")
    public String deleteNotification(@PathVariable long id) {
        Notification existing = notificationService.getNotificationById(id);
        if (existing != null) {
            AuthContextHolder.requireSelfOrCoordinator(existing.getUserId());
        }
        return notificationService.deleteNotification(id);
    }
}
