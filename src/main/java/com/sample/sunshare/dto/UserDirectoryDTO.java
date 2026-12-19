package com.sample.sunshare.dto;

/**
 * Minimal community directory DTO exposing only non-sensitive display identity.
 */
public record UserDirectoryDTO(
        long userId,
        String displayName
) {}
