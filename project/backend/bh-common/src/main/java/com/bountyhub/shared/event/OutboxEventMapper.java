package com.bountyhub.shared.event;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import org.apache.ibatis.annotations.Mapper;

/**
 * outbox_events Mapper（简单 CRUD 用 BaseMapper；批量拉取用 Wrapper LIMIT）。
 */
@Mapper
public interface OutboxEventMapper extends BaseMapper<OutboxEventPO> {
}
