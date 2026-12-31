package com.bountyhub.shared.web;

import com.bountyhub.shared.error.BizException;
import com.bountyhub.shared.error.CommonErrorCodes;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

/**
 * 全局异常处理：业务异常按契约错误码输出；参数校验映射 VALIDATION_FAILED；
 * 其余异常统一 INTERNAL_ERROR（500），不暴露堆栈与内部细节（NFR-03 / api-contract §3）。
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(BizException.class)
    public ResponseEntity<ErrorResponse> handleBiz(BizException ex) {
        return ResponseEntity.status(ex.getErrorCode().httpStatus())
                .body(ErrorResponse.of(ex.getErrorCode().code(), ex.getMessage(), ex.getFieldErrors()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(MethodArgumentNotValidException ex) {
        List<BizException.FieldErrorItem> fieldErrors = ex.getBindingResult().getFieldErrors().stream()
                .map(fe -> new BizException.FieldErrorItem(fe.getField(), fe.getDefaultMessage()))
                .toList();
        return ResponseEntity.badRequest()
                .body(ErrorResponse.of(CommonErrorCodes.VALIDATION_FAILED.code(), "请求参数校验失败", fieldErrors));
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class})
    public ResponseEntity<ErrorResponse> handleUnreadable(Exception ex) {
        log.warn("请求体或参数解析失败：{}", ex.getMessage());
        return ResponseEntity.badRequest()
                .body(ErrorResponse.of(CommonErrorCodes.VALIDATION_FAILED.code(), "请求参数格式不正确"));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleUnexpected(Exception ex) {
        log.error("未处理异常", ex);
        return ResponseEntity.internalServerError()
                .body(ErrorResponse.of(CommonErrorCodes.INTERNAL_ERROR.code(), "系统繁忙，请稍后重试"));
    }
}
