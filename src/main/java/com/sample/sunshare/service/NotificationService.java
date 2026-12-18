
package com.sample.sunshare.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.sunshare.dao.NotificationDAO;
import com.sample.sunshare.model.Notification;

@Service
public class NotificationService {

    @Autowired
    private NotificationDAO notificationDAO;

    public List<Notification> getAllNotifications() {
        return notificationDAO.getAllNotifications();
    }

    public Notification getNotificationById(long id) {
        return notificationDAO.getNotificationById(id);
    }

    public List<Notification> getNotificationsByUser(long userId) {
        return notificationDAO.getNotificationsByUser(userId);
    }

    @Transactional
    public String addNotification(Notification notification) {

        if (notification.getUserId() <= 0) {
            throw new IllegalArgumentException("Invalid user ID");
        }

        if (notification.getTitle() == null ||
            notification.getTitle().trim().isEmpty()) {
            throw new IllegalArgumentException("Title is required");
        }

        if (notification.getMessage() == null ||
            notification.getMessage().trim().isEmpty() ||
            notification.getMessage().length() > 500) {
            throw new IllegalArgumentException(
                "Message is required and must be at most 500 characters");
        }

        if (notification.getNotificationType() == null ||
            notification.getNotificationType().trim().isEmpty() ||
            notification.getNotificationType().length() > 50) {
            throw new IllegalArgumentException("Notification type is required");
        }

        int result = notificationDAO.addNotification(notification);

        return result > 0
                ? "Notification created successfully!"
                : "Failed to create notification";
    }

    @Transactional
    public String updateNotificationStatus(long id, String status) {

        if (id <= 0) {
            throw new IllegalArgumentException("Invalid notification ID");
        }

        if (!"READ".equalsIgnoreCase(status) &&
            !"UNREAD".equalsIgnoreCase(status)) {
            throw new IllegalArgumentException("Invalid notification status");
        }

        int isRead = "READ".equalsIgnoreCase(status) ? 1 : 0;

        int result = notificationDAO.updateNotificationStatus(id, isRead);

        return result > 0
                ? "Notification status updated successfully!"
                : "Notification not found";
    }

    @Transactional
    public String deleteNotification(long id) {

        if (id <= 0) {
            throw new IllegalArgumentException("Invalid notification ID");
        }

        int result = notificationDAO.deleteNotification(id);

        return result > 0
                ? "Notification deleted successfully!"
                : "Notification not found";
    }
}
