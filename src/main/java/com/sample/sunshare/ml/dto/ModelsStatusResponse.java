package com.sample.sunshare.ml.dto;

import java.util.Map;

public record ModelsStatusResponse(
        Map<String, ModelStatusItem> models
) {}
