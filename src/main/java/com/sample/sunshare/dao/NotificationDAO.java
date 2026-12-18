package com.sample.sunshare.dao;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.sample.sunshare.model.Notification;

@Repository
public class NotificationDAO {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    public List<Notification> getAllNotifications() {
        String sql = "SELECT notification_id, user_id, title, message, "
                + "notification_type, is_read, created_at "
                + "FROM notifications ORDER BY created_at DESC";

        return jdbcTemplate.query(sql,
                new BeanPropertyRowMapper<>(Notification.class));
    }

    public Notification getNotificationById(long id) {
        String sql = "SELECT notification_id, user_id, title, message, "
                + "notification_type, is_read, created_at "
                + "FROM notifications WHERE notification_id = ?";

        List<Notification> list = jdbcTemplate.query(sql,
                new BeanPropertyRowMapper<>(Notification.class), id);

        return list.isEmpty() ? null : list.get(0);
    }

    public List<Notification> getNotificationsByUser(long userId) {
        String sql = "SELECT notification_id, user_id, title, message, "
                + "notification_type, is_read, created_at "
                + "FROM notifications WHERE user_id = ? "
                + "ORDER BY created_at DESC";

        return jdbcTemplate.query(sql,
                new BeanPropertyRowMapper<>(Notification.class), userId);
    }

    public int addNotification(Notification notification) {
        String sql = "INSERT INTO notifications "
                + "(user_id, title, message, notification_type, is_read) "
                + "VALUES (?, ?, ?, ?, 0)";

        return jdbcTemplate.update(sql,
                notification.getUserId(),
                notification.getTitle(),
                notification.getMessage(),
                notification.getNotificationType());
    }

    public int updateNotificationStatus(long id, int isRead) {
        String sql = "UPDATE notifications SET is_read = ? "
                + "WHERE notification_id = ?";

        return jdbcTemplate.update(sql, isRead, id);
    }

    public int deleteNotification(long id) {
        String sql = "DELETE FROM notifications WHERE notification_id = ?";
        return jdbcTemplate.update(sql, id);
    }
}