
package com.sample.sunshare.dao;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.sample.sunshare.model.CommunityPost;

@Repository
public class CommunityPostDAO {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    public List<CommunityPost> getAllPosts() {
        String sql = "SELECT * FROM community_posts ORDER BY created_at DESC";
        return jdbcTemplate.query(sql,
                new BeanPropertyRowMapper<>(CommunityPost.class));
    }

    public CommunityPost getPostById(long id) {
        String sql = "SELECT * FROM community_posts WHERE post_id = ?";
        List<CommunityPost> posts = jdbcTemplate.query(sql,
                new BeanPropertyRowMapper<>(CommunityPost.class), id);

        return posts.isEmpty() ? null : posts.get(0);
    }

    public List<CommunityPost> getPostsByCommunity(long communityId) {
        String sql = "SELECT * FROM community_posts WHERE community_id = ? ORDER BY created_at DESC";
        return jdbcTemplate.query(sql,
                new BeanPropertyRowMapper<>(CommunityPost.class), communityId);
    }

    public List<CommunityPost> getPostsByCreator(long userId) {
        String sql = "SELECT * FROM community_posts WHERE created_by = ? ORDER BY created_at DESC";
        return jdbcTemplate.query(sql,
                new BeanPropertyRowMapper<>(CommunityPost.class), userId);
    }

    public int addPost(CommunityPost post) {
        String sql = "INSERT INTO community_posts "
                + "(community_id, created_by, title, description, initiative_type) "
                + "VALUES (?, ?, ?, ?, ?)";

        return jdbcTemplate.update(sql,
                post.getCommunityId(),
                post.getCreatedBy(),
                post.getTitle(),
                post.getDescription(),
                post.getInitiativeType());
    }

    public int updatePost(CommunityPost post) {
        String sql = "UPDATE community_posts SET "
                + "community_id = ?, title = ?, description = ?, initiative_type = ? "
                + "WHERE post_id = ?";

        return jdbcTemplate.update(sql,
                post.getCommunityId(),
                post.getTitle(),
                post.getDescription(),
                post.getInitiativeType(),
                post.getPostId());
    }

    public int updatePostStatus(long id, String status) {
        String sql = "UPDATE community_posts SET post_status = ? WHERE post_id = ?";
        return jdbcTemplate.update(sql, status, id);
    }

    public int deletePost(long id) {
        String sql = "DELETE FROM community_posts WHERE post_id = ?";
        return jdbcTemplate.update(sql, id);
    }
}
