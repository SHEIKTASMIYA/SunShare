package com.sample.sunshare.dao;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import com.sample.sunshare.model.User;

@Repository
public class UserDAO {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    // Retrieve all users (excludes password_hash)
    public List<User> getAllUsers() {

        String sql = "SELECT user_id, full_name, email, "
                + "phone_number, role, account_status FROM users";

        return jdbcTemplate.query(sql, (rs, rowNum) -> {

            User user = new User();

            user.setUserId(rs.getLong("user_id"));
            user.setFullName(rs.getString("full_name"));
            user.setEmail(rs.getString("email"));
            user.setPhoneNumber(rs.getString("phone_number"));
            user.setRole(rs.getString("role"));
            user.setAccountStatus(rs.getString("account_status"));

            return user;
        });
    }

    // Retrieve user by ID (excludes password_hash)
    public User getUserById(long id) {

        String sql = "SELECT user_id, full_name, email, "
                + "phone_number, role, account_status "
                + "FROM users WHERE user_id = ?";

        List<User> users = jdbcTemplate.query(sql, (rs, rowNum) -> {

            User user = new User();

            user.setUserId(rs.getLong("user_id"));
            user.setFullName(rs.getString("full_name"));
            user.setEmail(rs.getString("email"));
            user.setPhoneNumber(rs.getString("phone_number"));
            user.setRole(rs.getString("role"));
            user.setAccountStatus(rs.getString("account_status"));

            return user;

        }, id);

        return users.isEmpty() ? null : users.get(0);
    }

    // Retrieve user by email WITH password_hash (for authentication only)
    public User findByEmailWithPassword(String email) {

        String sql = "SELECT user_id, full_name, email, password_hash, "
                + "phone_number, role, account_status "
                + "FROM users WHERE LOWER(email) = LOWER(?)";

        List<User> users = jdbcTemplate.query(sql, (rs, rowNum) -> {
            User user = new User();
            user.setUserId(rs.getLong("user_id"));
            user.setFullName(rs.getString("full_name"));
            user.setEmail(rs.getString("email"));
            user.setPasswordHash(rs.getString("password_hash"));
            user.setPhoneNumber(rs.getString("phone_number"));
            user.setRole(rs.getString("role"));
            user.setAccountStatus(rs.getString("account_status"));
            return user;
        }, email);

        return users.isEmpty() ? null : users.get(0);
    }

    // Retrieve user by ID WITH password_hash (for password verification only)
    public User findByIdWithPassword(long id) {

        String sql = "SELECT user_id, full_name, email, password_hash, "
                + "phone_number, role, account_status "
                + "FROM users WHERE user_id = ?";

        List<User> users = jdbcTemplate.query(sql, (rs, rowNum) -> {
            User user = new User();
            user.setUserId(rs.getLong("user_id"));
            user.setFullName(rs.getString("full_name"));
            user.setEmail(rs.getString("email"));
            user.setPasswordHash(rs.getString("password_hash"));
            user.setPhoneNumber(rs.getString("phone_number"));
            user.setRole(rs.getString("role"));
            user.setAccountStatus(rs.getString("account_status"));
            return user;
        }, id);

        return users.isEmpty() ? null : users.get(0);
    }

    // Register user
    public int addUser(User user) {

        String sql = "INSERT INTO users "
                + "(full_name, email, password_hash, phone_number, role) "
                + "VALUES (?, ?, ?, ?, ?)";

        return jdbcTemplate.update(sql,
                user.getFullName(),
                user.getEmail(),
                user.getPasswordHash(),
                user.getPhoneNumber(),
                user.getRole());
    }

    // Register user and return generated user_id
    public long addUserReturningId(User user) {

        String sql = "INSERT INTO users "
                + "(full_name, email, password_hash, phone_number, role) "
                + "VALUES (?, ?, ?, ?, ?)";

        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, user.getFullName());
            ps.setString(2, user.getEmail());
            ps.setString(3, user.getPasswordHash());
            ps.setString(4, user.getPhoneNumber());
            ps.setString(5, user.getRole());
            return ps;
        }, keyHolder);

        Number key = keyHolder.getKey();
        return key != null ? key.longValue() : -1L;
    }

    // Update user
    public int updateUser(User user) {

        String sql = "UPDATE users SET full_name = ?, "
                + "email = ?, phone_number = ?, role = ? "
                + "WHERE user_id = ?";

        return jdbcTemplate.update(sql,
                user.getFullName(),
                user.getEmail(),
                user.getPhoneNumber(),
                user.getRole(),
                user.getUserId());
    }

    // Update account status
    public int updateAccountStatus(long id, String status) {
        String sql = "UPDATE users SET account_status = ? WHERE user_id = ?";
        return jdbcTemplate.update(sql, status, id);
    }

    // Update password hash
    public int updatePasswordHash(long id, String newPasswordHash) {
        String sql = "UPDATE users SET password_hash = ? WHERE user_id = ?";
        return jdbcTemplate.update(sql, newPasswordHash, id);
    }

    // Delete user
    public int deleteUser(long id) {

        String sql = "DELETE FROM users WHERE user_id = ?";

        return jdbcTemplate.update(sql, id);
    }

    public boolean emailExists(String email) {

        String sql = "SELECT COUNT(*) FROM users WHERE LOWER(email) = LOWER(?)";

        Integer count = jdbcTemplate.queryForObject(
                sql, Integer.class, email);

        return count != null && count > 0;
    }
}
