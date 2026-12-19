package com.sample.sunshare.ml;

/**
 * Thrown when the internal Python FastAPI ML service is unreachable,
 * times out, or returns an unexpected error.
 */
public class MlServiceUnavailableException extends RuntimeException {

    public MlServiceUnavailableException(String message) {
        super(message);
    }

    public MlServiceUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }
}
