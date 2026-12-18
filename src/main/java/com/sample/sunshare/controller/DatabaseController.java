
package com.sample.sunshare.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class DatabaseController {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @GetMapping("/api/test/db")
    public String testDatabase() {

        String database = jdbcTemplate.queryForObject(
            "SELECT DATABASE()", String.class);

        return "SunShare Database Connected Successfully: "
                + database;
    }
}
