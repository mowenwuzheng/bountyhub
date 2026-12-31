package com.bountyhub.shared.web;

import java.util.List;

/**
 * 分页响应（api-contract §1）：{@code { items, page, size, total }}；分页参数默认 10、最大 50。
 */
public record PageResponse<T>(List<T> items, int page, int size, long total) {

    public static <T> PageResponse<T> of(List<T> items, int page, int size, long total) {
        return new PageResponse<>(List.copyOf(items), page, size, total);
    }
}
